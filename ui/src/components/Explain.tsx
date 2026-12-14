import { useState } from 'react'
import type { Attribution, ParamKey } from '../engine'
import { PARAM_LABELS } from '../engine'
import { money, pp } from '../lib/format'

/* --------------------------------------------------------------- waterfall */
export function OrderWaterfall({ attr, metric }: { attr: Attribution; metric: 'arr' | 'survival' }) {
  const fmt = metric === 'arr' ? (v: number) => money(v, { sign: true }) : pp
  // running total per step
  let run = 0
  const rows = attr.steps.map((s) => {
    const v = s[metric]
    const from = run
    run += v
    return { ...s, v, from, to: run }
  })
  const total = attr.total[metric]
  const ext = Math.max(1e-9, ...rows.flatMap((r) => [Math.abs(r.from), Math.abs(r.to)]), Math.abs(total)) * 1.1
  const x = (v: number) => 50 + (v / ext) * 50 // percent, zero in the middle
  const names = { 1: 'First order', 2: 'Second order', 3: 'Third order' } as const
  return (
    <div className="wf">
      {rows.map((r) => (
        <div className="wf-row" key={r.order}>
          <div className="lbl"><b>{names[r.order]}</b><small>{r.label}</small></div>
          <div className="wf-track">
            <span className="wf-zero" style={{ left: '50%' }} />
            <span className={`wf-bar ${r.v >= 0 ? 'pos' : 'neg'}`}
              style={{ left: `${Math.min(x(r.from), x(r.to))}%`, width: `${Math.max(0.6, Math.abs(x(r.to) - x(r.from)))}%` }} />
          </div>
          <div className={`wf-v ${r.v > 0 ? 'up' : r.v < 0 ? 'down' : ''}`}>{fmt(r.v)}</div>
        </div>
      ))}
      <div className="wf-row total">
        <div className="lbl"><b>Net effect</b><small>what actually happens</small></div>
        <div className="wf-track">
          <span className="wf-zero" style={{ left: '50%' }} />
          <span className="wf-bar tot" style={{ left: `${Math.min(50, x(total))}%`, width: `${Math.max(0.6, Math.abs(x(total) - 50))}%` }} />
        </div>
        <div className="wf-v" style={{ fontWeight: 600 }}>{fmt(total)}</div>
      </div>
    </div>
  )
}

/* ----------------------------------------------------------------- tornado */
export function Tornado({ items }: { items: { key: ParamKey; rho: number }[] }) {
  return (
    <div>
      {items.map(({ key, rho }) => (
        <div className="tor-row" key={key}>
          <span>{PARAM_LABELS[key]}</span>
          <div className="tor-track">
            <span className="tor-bar" style={{
              left: rho >= 0 ? '50%' : `${50 + rho * 50}%`, width: `${Math.abs(rho) * 50}%`,
              background: rho >= 0 ? 'var(--good)' : 'var(--bad)', opacity: 0.35 + 0.65 * Math.abs(rho),
            }} />
          </div>
          <span className="num" style={{ textAlign: 'right', fontSize: 12 }}>{rho >= 0 ? '+' : '−'}{Math.abs(rho).toFixed(2)}</span>
        </div>
      ))}
      <p className="note">Spearman rank correlation between each uncertain assumption and ending cash across all simulated futures. Bars to the right help; bars to the left hurt.</p>
    </div>
  )
}

/* ---------------------------------------------------------------- loop map */
type NodeId = 'ads' | 'price' | 'team' | 'new' | 'churn' | 'quality' | 'rivals' | 'cust' | 'morale' | 'rev' | 'cash'
const NODES: Record<NodeId, [number, number, string]> = {
  ads: [90, 60, 'Ad spend'], price: [90, 200, 'Price'], team: [90, 340, 'Team size'],
  new: [310, 60, 'New customers'], churn: [310, 200, 'Churn'], quality: [310, 340, 'Product quality'],
  cust: [530, 130, 'Customers'], rivals: [530, 270, 'Competitors'], morale: [310, 450, 'Morale'],
  rev: [740, 130, 'Revenue'], cash: [740, 340, 'Cash'],
}
type Edge = [NodeId, NodeId, '+' | '−', 1 | 2 | 3, number?]
const EDGES: Edge[] = [
  ['ads', 'new', '+', 1], ['price', 'new', '−', 1], ['new', 'cust', '+', 1], ['churn', 'cust', '−', 1],
  ['cust', 'rev', '+', 1], ['rev', 'cash', '+', 1],
  ['cust', 'new', '+', 2, 30], ['cust', 'quality', '−', 2], ['team', 'quality', '+', 2], ['quality', 'churn', '−', 2],
  ['team', 'morale', '−', 2], ['morale', 'quality', '+', 2], ['cash', 'morale', '+', 2, -30],
  ['new', 'rivals', '+', 3, -40], ['price', 'rivals', '−', 3, 30], ['rivals', 'churn', '+', 3], ['rivals', 'rev', '−', 3],
]
const ORDER_COLOR = { 1: '#17160f', 2: '#e4572e', 3: '#2f5d8a' }
const ORDER_NAME = { 1: 'Direct', 2: 'Feedback loops', 3: 'Market response' }

export function LoopMap() {
  const [focus, setFocus] = useState<0 | 1 | 2 | 3>(0)
  const W = 56, H = 17
  return (
    <div>
      <div className="seg" style={{ marginBottom: 14 }} role="group" aria-label="Highlight an order">
        {([0, 1, 2, 3] as const).map((o) => (
          <button key={o} className={focus === o ? 'on' : ''} onClick={() => setFocus(o)}>
            {o === 0 ? 'All' : `${o}${['st', 'nd', 'rd'][o - 1]} · ${ORDER_NAME[o]}`}
          </button>
        ))}
      </div>
      <svg className="loopmap" viewBox="20 10 790 470" width="100%" role="img" aria-label="Causal loop diagram of the business model">
        <defs>
          {[1, 2, 3].map((o) => (
            <marker key={o} id={`ah${o}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill={ORDER_COLOR[o as 1 | 2 | 3]} />
            </marker>
          ))}
        </defs>
        {EDGES.map(([a, b, sign, order, bend = 0], i) => {
          const [x1, y1] = NODES[a], [x2, y2] = NODES[b]
          const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1
          // trim to box edges
          const t1 = Math.min(Math.abs(W / (dx || 1e-9)), Math.abs(H / (dy || 1e-9))) * 1.08
          const sx = x1 + dx * t1, sy = y1 + dy * t1, ex = x2 - dx * t1, ey = y2 - dy * t1
          const mx = (sx + ex) / 2 - (dy / len) * bend, my = (sy + ey) / 2 + (dx / len) * bend
          const on = focus === 0 || focus === order
          return (
            <g key={i} style={{ opacity: on ? 1 : 0.1 }}>
              <path className="lm-edge" d={`M${sx} ${sy} Q${mx} ${my} ${ex} ${ey}`} stroke={ORDER_COLOR[order]}
                markerEnd={`url(#ah${order})`} strokeDasharray={order === 3 ? '5 4' : undefined} />
              <text className="lm-sign" x={0.25 * sx + 0.5 * mx + 0.25 * ex + 6} y={0.25 * sy + 0.5 * my + 0.25 * ey - 6} fill={ORDER_COLOR[order]}>{sign}</text>
            </g>
          )
        })}
        {(Object.keys(NODES) as NodeId[]).map((id) => {
          const [x, y, label] = NODES[id]
          return (
            <g key={id} className="lm-node">
              <rect x={x - W} y={y - H} width={2 * W} height={2 * H} rx={9} />
              <text x={x} y={y + 4} textAnchor="middle">{label}</text>
            </g>
          )
        })}
        <text className="lm-loop" x="400" y="40">R1 word of mouth</text>
        <text className="lm-loop" x="322" y="284">B2 capacity</text>
        <text className="lm-loop" x="140" y="420">B3 morale</text>
      </svg>
    </div>
  )
}
