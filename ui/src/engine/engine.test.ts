import { describe, expect, it } from 'vitest'
import { Rng } from './rng'
import { drawScenario, run, simulate, statusQuo } from './model'
import { attributeOrders, optimize, score, sensitivity, summarise } from './analysis'
import { PRESETS } from './presets'
import { ALL_LOOPS, NO_LOOPS } from './types'

const seed = PRESETS[0]
const opts = { paths: 400, months: 24, seed: 7, loops: ALL_LOOPS }

describe('rng', () => {
  it('is reproducible and lognormal keeps its mean', () => {
    const a = new Rng(1), b = new Rng(1)
    expect(a.next()).toBe(b.next())
    const r = new Rng(3)
    let s = 0
    for (let i = 0; i < 40000; i++) s += r.lognormal(2, 0.4)
    expect(s / 40000).toBeCloseTo(2, 1)
  })
})

describe('model', () => {
  it('is deterministic for a seed', () => {
    const a = run(seed, statusQuo(seed), opts), b = run(seed, statusQuo(seed), opts)
    expect(Array.from(a.finalCash)).toEqual(Array.from(b.finalCash))
  })

  it('first-order cash identity holds with all loops off and no growth', () => {
    const flat = { ...seed, churn: 0, adSpend: 0 }
    const sc = drawScenario(5, 3, 1)
    const r = simulate(flat, statusQuo(flat), sc, NO_LOOPS)
    const monthly = flat.customers * flat.price * (1 - 0.15) - flat.team * flat.salary - flat.otherCosts
    expect(r.cash[2].p50).toBeCloseTo(flat.cash + 3 * monthly, 0)
  })

  it('ad spend has diminishing returns once saturation is on', () => {
    const sc = drawScenario(300, 6, 2)
    const custAt = (spend: number) => simulate(seed, { ...statusQuo(seed), adSpend: spend }, sc, { ...NO_LOOPS, saturation: true }).customers[5].p50
    const base = custAt(seed.adSpend)
    const gain1 = custAt(seed.adSpend * 2) - base
    const gain2 = custAt(seed.adSpend * 3) - custAt(seed.adSpend * 2)
    expect(gain1).toBeGreaterThan(0)
    expect(gain2).toBeLessThan(gain1)
  })

  it('raising price reduces acquisition (elasticity)', () => {
    const sc = drawScenario(300, 6, 3)
    const at = (p: number) => simulate(seed, { ...statusQuo(seed), price: p }, sc, NO_LOOPS).customers[5].p50
    expect(at(seed.price * 1.3)).toBeLessThan(at(seed.price))
  })

  it('cutting the team hurts quality when the capacity loop is on', () => {
    const r = run(seed, { ...statusQuo(seed), team: Math.round(seed.team * 0.5) }, opts)
    const b = run(seed, statusQuo(seed), opts)
    expect(r.quality[23]).toBeLessThan(b.quality[23])
  })
})

describe('analysis', () => {
  it('orders add up to the total effect', () => {
    const sc = drawScenario(400, 24, 11)
    const a = attributeOrders(seed, { ...statusQuo(seed), adSpend: seed.adSpend * 2.5 }, sc)
    const sum = a.steps.reduce((s, x) => s + x.arr, 0)
    expect(sum).toBeCloseTo(a.total.arr, 6)
    expect(a.steps).toHaveLength(3)
  })

  it('status quo vs itself has zero effect in every order', () => {
    const a = attributeOrders(seed, statusQuo(seed), drawScenario(100, 12, 1))
    for (const s of a.steps) { expect(s.arr).toBe(0); expect(s.survival).toBe(0) }
  })

  it('sensitivity covers every parameter with |rho| <= 1', () => {
    const s = sensitivity(run(seed, statusQuo(seed), opts))
    expect(s).toHaveLength(7)
    for (const x of s) expect(Math.abs(x.rho)).toBeLessThanOrEqual(1)
  })

  it('optimizer beats or matches the status quo on its own objective', () => {
    const o = optimize(seed, { months: 18, seed: 5, minSurvival: 0.8 })
    const sq = summarise(run(seed, statusQuo(seed), { paths: 480, months: 18, seed: 5, loops: ALL_LOOPS }))
    expect(o.best.score).toBeGreaterThanOrEqual(score(sq, 0.8) - 1e-6)
    expect(o.evaluated).toBe(450)
  })
})
