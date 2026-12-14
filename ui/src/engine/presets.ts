import type { Company } from './types'

export const PRESETS: Company[] = [
  { name: 'Seed-stage SaaS', cash: 3_200_000, customers: 420, price: 89, cac: 640, churn: 0.032, team: 14,
    salary: 12_000, adSpend: 35_000, otherCosts: 25_000, market: 25_000, engShare: 0.55 },
  { name: 'Series A, burning', cash: 12_000_000, customers: 2_600, price: 240, cac: 2_100, churn: 0.018, team: 58,
    salary: 14_000, adSpend: 220_000, otherCosts: 120_000, market: 40_000, engShare: 0.5 },
  { name: 'Bootstrapped, profitable', cash: 260_000, customers: 1_300, price: 39, cac: 180, churn: 0.026, team: 4,
    salary: 8_000, adSpend: 6_000, otherCosts: 4_000, market: 60_000, engShare: 0.6 },
]
