export function money(v: number, opts: { sign?: boolean } = {}): string {
  const s = opts.sign && v > 0 ? '+' : v < 0 ? '−' : ''
  const a = Math.abs(v)
  const body = a >= 1e9 ? `${(a / 1e9).toFixed(2)}B` : a >= 1e6 ? `${(a / 1e6).toFixed(2)}M` : a >= 1e4 ? `${(a / 1e3).toFixed(0)}k` : a >= 1e3 ? `${(a / 1e3).toFixed(1)}k` : a.toFixed(0)
  return `${s}$${body}`
}
export function pct(v: number, digits = 0): string {
  return `${(v * 100).toFixed(digits)}%`
}
export function pp(v: number): string {
  const x = v * 100
  return `${x > 0 ? '+' : x < 0 ? '−' : '±'}${Math.abs(x).toFixed(1)} pts`
}
export function signed(v: number, f: (x: number) => string): string {
  return v > 0 ? `+${f(v)}` : v < 0 ? `−${f(-v)}` : f(0)
}
