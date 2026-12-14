/** Small, fast, seedable PRNG (mulberry32) plus the distributions the model needs. */
export class Rng {
  private s: number
  constructor(seed: number) {
    this.s = seed >>> 0 || 0x9e3779b9
  }
  next(): number {
    let t = (this.s = (this.s + 0x6d2b79f5) >>> 0)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  uniform(a = 0, b = 1): number {
    return a + (b - a) * this.next()
  }
  normal(mu = 0, sigma = 1): number {
    const u = 1 - this.next()
    const v = this.next()
    return mu + sigma * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v)
  }
  /** Log-normal with the given *mean* (not median). */
  lognormal(mean: number, sigma: number): number {
    return mean * Math.exp(this.normal(-0.5 * sigma * sigma, sigma))
  }
}
