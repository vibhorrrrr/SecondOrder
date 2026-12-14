/** Company snapshot entered by the user (all money values are monthly unless noted). */
export interface Company {
  name: string
  cash: number
  customers: number
  price: number // monthly revenue per customer
  cac: number // cost to acquire one customer at today's ad spend
  churn: number // monthly logo churn, 0..1
  team: number // headcount
  salary: number // fully loaded monthly cost per head
  adSpend: number
  otherCosts: number // rent, tools, etc.
  market: number // reachable customers in total
  engShare: number // share of the team building product, 0..1
}

/** The levers a decision can move. */
export interface Decision {
  adSpend: number
  price: number
  team: number
  engShare: number
}

/** Causal loops that can be switched off to measure each order of effect. */
export interface Loops {
  saturation: boolean // B1: ad channels saturate, market headroom shrinks
  wordOfMouth: boolean // R1: happy customers bring customers
  capacity: boolean // B2: growth outruns the team, quality drops, churn rises
  morale: boolean // B3: layoffs and low runway drive attrition
  market: boolean // 3rd order: competitors respond, buyers read distress
}

export const ALL_LOOPS: Loops = { saturation: true, wordOfMouth: true, capacity: true, morale: true, market: true }
export const NO_LOOPS: Loops = { saturation: false, wordOfMouth: false, capacity: false, morale: false, market: false }
export const INTERNAL_LOOPS: Loops = { ...ALL_LOOPS, market: false }

/** Uncertain parameters, sampled once per simulated future. */
export const PARAM_KEYS = ['cac', 'churn', 'elasticity', 'referral', 'saturation', 'capacity', 'rivalry'] as const
export type ParamKey = (typeof PARAM_KEYS)[number]

export const PARAM_LABELS: Record<ParamKey, string> = {
  cac: 'Acquisition cost',
  churn: 'Baseline churn',
  elasticity: 'Price sensitivity',
  referral: 'Word-of-mouth strength',
  saturation: 'Ad channel depth',
  capacity: 'Team capacity per head',
  rivalry: 'Competitor aggressiveness',
}

export interface SimOptions {
  paths: number
  months: number
  seed: number
  loops: Loops
}

export interface MonthBand {
  month: number
  p10: number
  p50: number
  p90: number
}

export interface SimResult {
  months: number
  paths: number
  /** per path, final values */
  finalCash: Float64Array
  finalMrr: Float64Array
  survived: Uint8Array
  breakEvenMonth: Int16Array // -1 if never
  /** per month percentile bands */
  cash: MonthBand[]
  mrr: MonthBand[]
  customers: MonthBand[]
  alive: number[] // share of futures still solvent at month m
  quality: number[] // median quality index
  rivalry: number[] // median competitor pressure
  /** sampled parameters per path (for sensitivity) */
  params: Record<ParamKey, Float64Array>
}
