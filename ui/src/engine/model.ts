/**
 * SaaS business dynamics model.
 *
 * Monthly stock-and-flow simulation. Stocks: cash, customers, team, product
 * quality, morale and competitor pressure. Each causal loop can be switched
 * off, which is how the engine *measures* first, second and third-order
 * effects instead of asking a language model to guess them.
 *
 *   1st order  direct arithmetic: spend / CAC = customers, price x customers = revenue
 *   2nd order  internal feedback loops (saturation, word of mouth, capacity, morale)
 *   3rd order  the market reacts: competitors respond to fast growth or price cuts,
 *              and buyers and candidates read a short runway as distress
 *
 * Randomness is drawn up front into a Scenario so every decision and every loop
 * setting is evaluated on the *same* simulated futures (common random numbers).
 */
import { Rng } from './rng'
import type { Company, Decision, Loops, MonthBand, ParamKey, SimOptions, SimResult } from './types'
import { PARAM_KEYS } from './types'

export interface Scenario {
  paths: number
  months: number
  params: Record<ParamKey, Float64Array>
  acqNoise: Float64Array // paths * months
  churnNoise: Float64Array // paths * months
}

/** Draw every random number a run will need. Same seed => same futures. */
export function drawScenario(paths: number, months: number, seed: number): Scenario {
  const rng = new Rng(seed)
  const params = Object.fromEntries(PARAM_KEYS.map((k) => [k, new Float64Array(paths)])) as Record<ParamKey, Float64Array>
  for (let i = 0; i < paths; i++) {
    params.cac[i] = rng.lognormal(1, 0.25)
    params.churn[i] = rng.lognormal(1, 0.25)
    params.elasticity[i] = Math.min(2.5, Math.max(0.3, rng.normal(1.2, 0.35)))
    params.referral[i] = rng.lognormal(0.012, 0.45)
    params.saturation[i] = rng.lognormal(1, 0.3)
    params.capacity[i] = rng.lognormal(1, 0.3)
    params.rivalry[i] = rng.uniform(0, 1)
  }
  const n = paths * months
  const acqNoise = new Float64Array(n)
  const churnNoise = new Float64Array(n)
  for (let j = 0; j < n; j++) {
    acqNoise[j] = rng.lognormal(1, 0.12)
    churnNoise[j] = rng.lognormal(1, 0.15)
  }
  return { paths, months, params, acqNoise, churnNoise }
}

/** Customers one engineer can support at "good" quality, at reference conditions. */
const CUSTOMERS_PER_ENGINEER = 90
const MAX_HIRE_RATE = 0.15 // of current team per month
const COGS_SHARE = 0.15 // infra/support cost as a share of list price

function percentileBands(rows: Float64Array[], months: number): MonthBand[] {
  return rows.map((col, m) => {
    const s = Float64Array.from(col).sort()
    const q = (p: number) => s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]
    return { month: m + 1, p10: q(0.1), p50: q(0.5), p90: q(0.9) }
  }).slice(0, months)
}

function median(a: Float64Array): number {
  const s = Float64Array.from(a).sort()
  return s[Math.floor(s.length / 2)]
}

export function simulate(company: Company, decision: Decision, sc: Scenario, loops: Loops): SimResult {
  const { paths: N, months: M } = sc
  const P = sc.params
  const cashCols = Array.from({ length: M }, () => new Float64Array(N))
  const mrrCols = Array.from({ length: M }, () => new Float64Array(N))
  const custCols = Array.from({ length: M }, () => new Float64Array(N))
  const qualCols = Array.from({ length: M }, () => new Float64Array(N))
  const rivCols = Array.from({ length: M }, () => new Float64Array(N))
  const aliveCount = new Array(M).fill(0)
  const finalCash = new Float64Array(N)
  const finalMrr = new Float64Array(N)
  const survived = new Uint8Array(N)
  const breakEven = new Int16Array(N).fill(-1)

  const basePrice = company.price
  const refSpend = Math.max(company.adSpend, 1)
  const startEngineers = company.team * company.engShare
  // Quality index at t0, implied by today's engineering capacity vs load
  const startRatio = (startEngineers * CUSTOMERS_PER_ENGINEER) / Math.max(company.customers, 1)
  const q0 = startRatio / (startRatio + 0.5)

  for (let i = 0; i < N; i++) {
    let cash = company.cash
    let cust = company.customers
    let team = company.team
    let quality = q0
    let morale = 1
    let rivalry = 0
    let alive = true
    let mrr = cust * basePrice

    const cac = company.cac * P.cac[i]
    const eps = P.elasticity[i]
    const satHalf = refSpend * 3 * P.saturation[i]
    const capPerEng = CUSTOMERS_PER_ENGINEER * P.capacity[i]
    const aggr = P.rivalry[i]
    const priceRatio = decision.price / basePrice

    for (let m = 0; m < M; m++) {
      if (alive) {
        const k = i * M + m
        const runway = cash / Math.max(1, team * company.salary + decision.adSpend + company.otherCosts - mrr)
        const distressed = runway >= 0 && runway < 6 && mrr < team * company.salary + decision.adSpend + company.otherCosts

        // --- Team: layoffs are immediate, hiring is rate-limited
        if (decision.team < team) {
          const cut = (team - decision.team) / team
          team = decision.team
          if (loops.morale) morale = Math.max(0.2, morale - 1.2 * cut)
        } else if (decision.team > team) {
          const hireCap = Math.max(1, MAX_HIRE_RATE * team) * (loops.market && distressed ? 0.5 : 1)
          team = Math.min(decision.team, team + hireCap)
        }
        let productivity = 1
        if (loops.morale) {
          const attrition = team * 0.01 * (1 + 4 * (1 - morale))
          team = Math.max(1, team - attrition)
          morale += (1 - morale) * 0.08
          if (distressed) morale = Math.max(0.2, morale - 0.03)
          productivity = 0.6 + 0.4 * morale
        }

        // --- Quality: capacity vs load, first-order lag of ~4 months
        if (loops.capacity) {
          const capacity = team * decision.engShare * productivity * capPerEng
          const ratio = capacity / Math.max(cust, 1)
          quality += (ratio / (ratio + 0.5) - quality) / 4
        }

        // --- Acquisition
        const headroom = loops.saturation ? Math.max(0, 1 - cust / company.market) : 1
        const sat = loops.saturation ? (1 + refSpend / satHalf) / (1 + decision.adSpend / satHalf) : 1
        const rivalAcq = loops.market ? 1 / (1 + 0.6 * rivalry) : 1
        const distressAcq = loops.market && distressed ? 0.88 : 1
        const priceAcq = Math.pow(priceRatio, -eps)
        // Sales & success headcount converts the leads that ad spend buys
        const gtm = Math.pow(Math.max(0.05, 1 - decision.engShare) / Math.max(0.05, 1 - company.engShare), 0.3)
        let added = (decision.adSpend / cac) * gtm * sat * headroom * priceAcq * rivalAcq * distressAcq
        if (loops.wordOfMouth) added += cust * P.referral[i] * (quality / q0) * headroom * Math.pow(priceRatio, -0.5 * eps)
        added *= sc.acqNoise[k]

        // --- Churn
        let churnRate = company.churn * P.churn[i] * Math.pow(priceRatio, 0.6 * eps)
        if (loops.capacity) churnRate *= Math.max(0.4, 1 + 2 * (q0 - quality))
        if (loops.market) churnRate *= (1 + 0.5 * rivalry) * (distressed ? 1.15 : 1)
        churnRate = Math.min(0.5, churnRate * sc.churnNoise[k])

        const growth = added / Math.max(cust, 1)
        cust = Math.max(0, cust + added - cust * churnRate)

        // --- 3rd order: competitors respond to fast growth or undercutting, with a lag
        if (loops.market) {
          const undercut = Math.max(0, 1 - priceRatio)
          const target = aggr * Math.min(1, Math.max(0, growth - 0.03) / 0.07 + 2.5 * undercut)
          rivalry += (target - rivalry) / 5
        }

        // --- Money
        const realisedPrice = decision.price * (loops.market ? 1 - 0.12 * rivalry : 1)
        mrr = cust * realisedPrice
        const costs = team * company.salary + decision.adSpend + company.otherCosts + cust * basePrice * COGS_SHARE
        cash += mrr - costs
        if (breakEven[i] < 0 && mrr >= costs) breakEven[i] = m + 1
        if (cash < 0) {
          alive = false
          mrr = 0
        } else aliveCount[m]++
      }
      cashCols[m][i] = cash
      mrrCols[m][i] = mrr
      custCols[m][i] = alive ? cust : 0
      qualCols[m][i] = quality
      rivCols[m][i] = rivalry
    }
    finalCash[i] = cash
    finalMrr[i] = mrr
    survived[i] = alive ? 1 : 0
  }

  return {
    months: M,
    paths: N,
    finalCash,
    finalMrr,
    survived,
    breakEvenMonth: breakEven,
    cash: percentileBands(cashCols, M),
    mrr: percentileBands(mrrCols, M),
    customers: percentileBands(custCols, M),
    alive: aliveCount.map((c) => c / N),
    quality: qualCols.map(median),
    rivalry: rivCols.map(median),
    params: P,
  }
}

export function run(company: Company, decision: Decision, opts: SimOptions): SimResult {
  return simulate(company, decision, drawScenario(opts.paths, opts.months, opts.seed), opts.loops)
}

export function statusQuo(c: Company): Decision {
  return { adSpend: c.adSpend, price: c.price, team: c.team, engShare: c.engShare }
}
