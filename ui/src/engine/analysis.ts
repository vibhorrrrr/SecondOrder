import { drawScenario, simulate, statusQuo, type Scenario } from './model'
import type { Company, Decision, Loops, ParamKey, SimResult } from './types'
import { ALL_LOOPS, INTERNAL_LOOPS, NO_LOOPS, PARAM_KEYS } from './types'

export interface Summary {
  survival: number
  arrP10: number
  arrP50: number
  arrP90: number
  arrMean: number // expected ARR, failed futures count as 0
  cashP50: number
  breakEvenShare: number // share of futures that reach monthly break-even
  breakEvenMedian: number | null // median month among those that do
}

function quantile(a: ArrayLike<number>, p: number): number {
  const s = Float64Array.from(a).sort()
  return s[Math.min(s.length - 1, Math.max(0, Math.round(p * (s.length - 1))))]
}

export function summarise(r: SimResult): Summary {
  const arr = r.finalMrr.map((x) => x * 12)
  const be = Array.from(r.breakEvenMonth).filter((m) => m > 0)
  return {
    survival: r.survived.reduce((a, b) => a + b, 0) / r.paths,
    arrP10: quantile(arr, 0.1),
    arrP50: quantile(arr, 0.5),
    arrP90: quantile(arr, 0.9),
    arrMean: arr.reduce((a, b) => a + b, 0) / arr.length,
    cashP50: quantile(r.finalCash, 0.5),
    breakEvenShare: be.length / r.paths,
    breakEvenMedian: be.length ? quantile(be, 0.5) : null,
  }
}

/* ------------------------------------------------------------------ orders */

export interface OrderStep {
  order: 1 | 2 | 3
  label: string
  survival: number // change in survival probability attributable to this order
  arr: number // change in expected ARR attributable to this order
}

export interface Attribution {
  steps: OrderStep[]
  total: { survival: number; arr: number }
  naive: Summary // decision evaluated with first-order arithmetic only
}

const LEVELS: [1 | 2 | 3, string, Loops][] = [
  [1, 'Direct arithmetic', NO_LOOPS],
  [2, 'Internal feedback loops', INTERNAL_LOOPS],
  [3, 'Market response', ALL_LOOPS],
]

/**
 * Decompose (decision − status quo) into orders by switching loops on in
 * sequence. All runs share one Scenario, so the differences are not noise.
 */
export function attributeOrders(company: Company, decision: Decision, sc: Scenario): Attribution {
  const base = statusQuo(company)
  let prev = { survival: 0, arr: 0 }
  const steps: OrderStep[] = []
  let naive: Summary | null = null
  for (const [order, label, loops] of LEVELS) {
    const d = summarise(simulate(company, decision, sc, loops))
    const b = summarise(simulate(company, base, sc, loops))
    if (order === 1) naive = d
    const delta = { survival: d.survival - b.survival, arr: d.arrMean - b.arrMean }
    steps.push({ order, label, survival: delta.survival - prev.survival, arr: delta.arr - prev.arr })
    prev = delta
  }
  return { steps, total: prev, naive: naive! }
}

/* ------------------------------------------------------------- sensitivity */

function ranks(a: ArrayLike<number>): Float64Array {
  const idx = Array.from({ length: a.length }, (_, i) => i).sort((x, y) => a[x] - a[y])
  const r = new Float64Array(a.length)
  for (let k = 0; k < idx.length; ) {
    let j = k
    while (j + 1 < idx.length && a[idx[j + 1]] === a[idx[k]]) j++
    const avg = (k + j) / 2
    for (let t = k; t <= j; t++) r[idx[t]] = avg
    k = j + 1
  }
  return r
}

function pearson(x: Float64Array, y: Float64Array): number {
  const n = x.length
  let mx = 0, my = 0
  for (let i = 0; i < n; i++) { mx += x[i]; my += y[i] }
  mx /= n; my /= n
  let sxy = 0, sxx = 0, syy = 0
  for (let i = 0; i < n; i++) {
    const dx = x[i] - mx, dy = y[i] - my
    sxy += dx * dy; sxx += dx * dx; syy += dy * dy
  }
  return sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0
}

/** Spearman rank correlation of each uncertain parameter with the outcome. */
export function sensitivity(r: SimResult, outcome: 'arr' | 'cash' = 'cash'): { key: ParamKey; rho: number }[] {
  const y = ranks(outcome === 'arr' ? r.finalMrr : r.finalCash)
  return PARAM_KEYS.map((key) => ({ key, rho: pearson(ranks(r.params[key]), y) }))
    .sort((a, b) => Math.abs(b.rho) - Math.abs(a.rho))
}

/* --------------------------------------------------------------- optimizer */

export interface Candidate {
  decision: Decision
  summary: Summary
  score: number
}

export interface OptimizeResult {
  best: Candidate
  leaderboard: Candidate[]
  evaluated: number
  simulatedFutures: number
}

/** Risk-constrained objective: grow ARR, but only among plans that keep you alive. */
export function score(s: Summary, minSurvival: number): number {
  const shortfall = Math.max(0, minSurvival - s.survival)
  return s.arrMean * (1 - 4 * shortfall) - 1e6 * shortfall * shortfall
}

export function candidateGrid(c: Company): Decision[] {
  const spend = [0, 0.5, 1, 1.5, 2, 3].map((k) => Math.round(c.adSpend * k))
  const price = [0.8, 0.9, 1, 1.1, 1.25].map((k) => Math.round(c.price * k))
  const team = [0.7, 0.85, 1, 1.15, 1.3].map((k) => Math.max(1, Math.round(c.team * k)))
  const eng = [0.4, 0.55, 0.7]
  const out: Decision[] = []
  for (const a of spend) for (const p of price) for (const t of team) for (const e of eng) out.push({ adSpend: a, price: p, team: t, engShare: e })
  return out
}

/**
 * Successive halving with common random numbers: evaluate every candidate on a
 * few futures, keep the best third, double the futures, repeat. Most compute
 * goes to the plans that are still in contention.
 */
export function optimize(company: Company, opts: { months: number; seed: number; minSurvival: number }): OptimizeResult {
  let pool = candidateGrid(company).map((decision) => ({ decision, summary: null as unknown as Summary, score: 0 }))
  const evaluated = pool.length
  let futures = 0
  let paths = 60
  while (true) {
    const sc = drawScenario(paths, opts.months, opts.seed)
    for (const c of pool) {
      c.summary = summarise(simulate(company, c.decision, sc, ALL_LOOPS))
      c.score = score(c.summary, opts.minSurvival)
    }
    futures += pool.length * paths
    pool.sort((a, b) => b.score - a.score)
    if (pool.length <= 6) break
    pool = pool.slice(0, Math.max(6, Math.ceil(pool.length / 3)))
    paths *= 2
  }
  return { best: pool[0], leaderboard: pool, evaluated, simulatedFutures: futures }
}
