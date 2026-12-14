import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from 'recharts'
import type { MonthBand } from '../engine'
import { money, pct } from '../lib/format'

const AX = { fontSize: 11, fontFamily: 'Geist Mono, monospace', fill: '#8a867a' }
const C = { accent: '#e4572e', base: '#7d7a70', ink: '#17160f', grid: '#e2ded3' }

interface FanProps {
  base: MonthBand[]
  dec: MonthBand[]
  naive?: MonthBand[]
  height?: number
  format?: (v: number) => string
  zeroLine?: boolean
}

/** P10–P90 bands with medians: status quo (slate) vs decision (vermilion). */
export function FanChart({ base, dec, naive, height = 300, format = money, zeroLine = true }: FanProps) {
  const data = dec.map((d, i) => ({
    month: d.month,
    decBand: [d.p10, d.p90], decMid: d.p50,
    baseBand: [base[i].p10, base[i].p90], baseMid: base[i].p50,
    naive: naive?.[i]?.p50,
  }))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="month" tick={AX} tickLine={false} axisLine={{ stroke: C.grid }} tickFormatter={(m) => `M${m}`} />
        <YAxis tick={AX} tickLine={false} axisLine={false} width={64} tickFormatter={(v) => format(v)} />
        {zeroLine && <ReferenceLine y={0} stroke={C.ink} strokeWidth={1} />}
        <Tooltip content={<FanTip format={format} />} />
        <Area dataKey="baseBand" stroke="none" fill={C.base} fillOpacity={0.16} isAnimationActive={false} />
        <Area dataKey="decBand" stroke="none" fill={C.accent} fillOpacity={0.16} isAnimationActive={false} />
        <Line dataKey="baseMid" stroke={C.base} strokeWidth={2} dot={false} isAnimationActive={false} />
        <Line dataKey="decMid" stroke={C.accent} strokeWidth={2.4} dot={false} isAnimationActive={false} />
        {naive && <Line dataKey="naive" stroke={C.ink} strokeWidth={1.5} strokeDasharray="4 4" dot={false} isAnimationActive={false} />}
      </ComposedChart>
    </ResponsiveContainer>
  )
}

function FanTip({ active, payload, label, format }: any) {
  if (!active || !payload?.length) return null
  const p = payload[0].payload
  return (
    <div style={{ background: '#17160f', color: '#f5f3ee', padding: '10px 12px', borderRadius: 8, fontSize: 12, fontFamily: 'Geist Mono, monospace', boxShadow: '0 10px 30px -12px rgba(0,0,0,.4)' }}>
      <div style={{ color: '#8a867a', marginBottom: 6 }}>Month {label}</div>
      <div><span style={{ color: C.accent }}>■</span> decision {format(p.decMid)} <span style={{ color: '#8a867a' }}>({format(p.decBand[0])}…{format(p.decBand[1])})</span></div>
      <div><span style={{ color: '#b9b5a9' }}>■</span> status quo {format(p.baseMid)}</div>
      {p.naive !== undefined && <div><span>┅</span> spreadsheet {format(p.naive)}</div>}
    </div>
  )
}

export function SurvivalChart({ base, dec, height = 240 }: { base: number[]; dec: number[]; height?: number }) {
  const data = dec.map((d, i) => ({ month: i + 1, dec: d, base: base[i] }))
  return (
    <ResponsiveContainer width="100%" height={height}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: 4, bottom: 0 }}>
        <CartesianGrid stroke={C.grid} vertical={false} />
        <XAxis dataKey="month" tick={AX} tickLine={false} axisLine={{ stroke: C.grid }} tickFormatter={(m) => `M${m}`} />
        <YAxis tick={AX} tickLine={false} axisLine={false} width={44} domain={[0, 1]} tickFormatter={(v) => pct(v)} />
        <Tooltip formatter={(v: number, n: string) => [pct(v, 1), n === 'dec' ? 'decision' : 'status quo']}
          labelFormatter={(m) => `Month ${m}`} contentStyle={{ fontFamily: 'Geist Mono, monospace', fontSize: 12, borderRadius: 8, border: '1px solid #e2ded3' }} />
        <Line type="stepAfter" dataKey="base" stroke={C.base} strokeWidth={2} dot={false} isAnimationActive={false} />
        <Line type="stepAfter" dataKey="dec" stroke={C.accent} strokeWidth={2.4} dot={false} isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  )
}
