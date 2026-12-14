import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import {
  ALL_LOOPS, PRESETS, attributeOrders, drawScenario, optimize, sensitivity, simulate, statusQuo, summarise,
  type Company, type Decision, type OptimizeResult,
} from '../engine'
import { FanChart, SurvivalChart } from '../components/Charts'
import { LoopMap, OrderWaterfall, Tornado } from '../components/Explain'
import { NumberInput, Slider } from '../components/Controls'
import { money, pct, pp } from '../lib/format'

const PATHS = 800
const SEED = 2024

function verdict(dSurv: number, dArr: number, naiveArr: number, same: boolean) {
  if (same) return { tone: '', title: 'Move a lever to test a decision.', body: 'Every chart compares your decision against carrying on as you are, across the same 800 simulated futures.' }
  if (naiveArr > 0 && dArr < 0)
    return { tone: '', title: 'The spreadsheet says yes. The system says no.',
      body: `Straight-line maths adds ${money(naiveArr, { sign: true })} of ARR, but once feedback loops and the market react the expected result is ${money(dArr, { sign: true })}.` }
  if (dArr >= 0 && dSurv >= -0.03)
    return { tone: 'good', title: 'Worth doing: more growth without buying it with risk.',
      body: `Expected ARR ${money(dArr, { sign: true })}, survival ${pp(dSurv)}. Check the sensitivity panel for the assumption that could flip this.` }
  if (dArr > 0)
    return { tone: '', title: 'Growth, paid for with survival.', body: `Expected ARR ${money(dArr, { sign: true })}, but survival moves ${pp(dSurv)}. Only take this if you can raise before the downside months.` }
  if (dSurv > 0.03)
    return { tone: 'good', title: 'Safer, slower.', body: `Survival ${pp(dSurv)} at the cost of ${money(dArr, { sign: true })} expected ARR. A defensible move when runway is the constraint.` }
  return { tone: '', title: 'Worse on both counts.', body: `Expected ARR ${money(dArr, { sign: true })} and survival ${pp(dSurv)} versus doing nothing.` }
}

export default function Lab() {
  const [presetIdx, setPresetIdx] = useState(0)
  const [company, setCompany] = useState<Company>(PRESETS[0])
  const [decision, setDecision] = useState<Decision>(() => ({ ...statusQuo(PRESETS[0]), adSpend: PRESETS[0].adSpend * 2 }))
  const [months, setMonths] = useState(18)
  const [metric, setMetric] = useState<'arr' | 'survival'>('arr')
  const [opt, setOpt] = useState<OptimizeResult | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => { document.title = 'Decision lab — SecondOrder' }, [])

  const pickPreset = (i: number) => {
    setPresetIdx(i); setCompany(PRESETS[i]); setDecision(statusQuo(PRESETS[i])); setOpt(null)
  }
  const setC = (k: keyof Company) => (v: number) => { setCompany((c) => ({ ...c, [k]: v })); setOpt(null) }
  const setD = (k: keyof Decision) => (v: number) => setDecision((d) => ({ ...d, [k]: v }))

  const input = useDeferredValue({ company, decision, months })
  const out = useMemo(() => {
    const { company: c, decision: d, months: m } = input
    const sc = drawScenario(PATHS, m, SEED)
    const base = simulate(c, statusQuo(c), sc, ALL_LOOPS)
    const dec = simulate(c, d, sc, ALL_LOOPS)
    const attr = attributeOrders(c, d, sc)
    return { base, dec, attr, sb: summarise(base), sd: summarise(dec), sens: sensitivity(dec, 'cash') }
  }, [input])

  const { base, dec, attr, sb, sd, sens } = out
  const same = JSON.stringify(decision) === JSON.stringify(statusQuo(company))
  const v = verdict(sd.survival - sb.survival, sd.arrMean - sb.arrMean, attr.steps[0].arr, same)
  const runOpt = () => {
    setBusy(true)
    setTimeout(() => { setOpt(optimize(company, { months, seed: SEED, minSurvival: 0.85 })); setBusy(false) }, 30)
  }
  const sq = statusQuo(company)

  return (
    <div className="wrap" id="main">
      <header className="lab-head reveal">
        <div>
          <h1>Decision lab</h1>
          <p>Describe the company, move the levers, and see what the decision does once feedback loops and the market respond. Everything runs in your browser.</p>
        </div>
        <div className="seg" role="group" aria-label="Horizon" style={{ minWidth: 260 }}>
          {[12, 18, 24, 36].map((m) => <button key={m} className={months === m ? 'on' : ''} onClick={() => { setMonths(m); setOpt(null) }}>{m} months</button>)}
        </div>
      </header>

      <div className="lab">
        <aside className="side" aria-label="Inputs">
          <section className="card">
            <div className="card-t"><h3>Company</h3><span>today</span></div>
            <select value={presetIdx} onChange={(e) => pickPreset(Number(e.target.value))} aria-label="Preset company">
              {PRESETS.map((p, i) => <option key={p.name} value={i}>{p.name}</option>)}
            </select>
            <details>
              <summary>Edit the numbers</summary>
              <div className="inputs">
                <NumberInput label="Cash ($)" value={company.cash} step={10000} onChange={setC('cash')} />
                <NumberInput label="Customers" value={company.customers} onChange={setC('customers')} />
                <NumberInput label="Price / month ($)" value={company.price} onChange={setC('price')} />
                <NumberInput label="CAC ($)" value={company.cac} onChange={setC('cac')} />
                <NumberInput label="Churn / month (%)" value={+(company.churn * 100).toFixed(2)} step={0.1} onChange={(x) => setC('churn')(x / 100)} />
                <NumberInput label="Team" value={company.team} onChange={setC('team')} />
                <NumberInput label="Cost per head ($)" value={company.salary} step={500} onChange={setC('salary')} />
                <NumberInput label="Ad spend ($)" value={company.adSpend} step={1000} onChange={setC('adSpend')} />
                <NumberInput label="Other costs ($)" value={company.otherCosts} step={1000} onChange={setC('otherCosts')} />
                <NumberInput label="Reachable market" value={company.market} step={1000} onChange={setC('market')} />
              </div>
            </details>
          </section>

          <section className="card">
            <div className="card-t"><h3>Your decision</h3>
              <button className="btn btn-line btn-sm" onClick={() => setDecision(sq)} disabled={same}>Reset</button></div>
            <Slider label="Monthly ad spend" value={decision.adSpend} min={0} max={Math.max(company.adSpend * 4, 1000)} step={Math.max(500, Math.round(company.adSpend / 40 / 500) * 500)}
              format={money} baseline={sq.adSpend} onChange={setD('adSpend')} />
            <Slider label="Price per month" value={decision.price} min={Math.round(company.price * 0.5)} max={Math.round(company.price * 2)} step={1}
              format={(x) => `$${x}`} baseline={sq.price} onChange={setD('price')} />
            <Slider label="Team size" value={decision.team} min={Math.max(1, Math.round(company.team * 0.4))} max={Math.round(company.team * 2)} step={1}
              format={(x) => `${x}`} baseline={sq.team} onChange={setD('team')} />
            <Slider label="Share building product" value={decision.engShare} min={0.2} max={0.85} step={0.05}
              format={(x) => pct(x)} baseline={sq.engShare} onChange={setD('engShare')} />
          </section>

          <section className="card">
            <div className="card-t"><h3>Find a better plan</h3><span>450 policies</span></div>
            <p className="note" style={{ marginTop: 0 }}>Searches spend, price, team and mix for the highest expected ARR that keeps survival at or above 85%, using successive halving on shared futures.</p>
            <button className="btn btn-ink btn-sm" style={{ marginTop: 14, width: '100%', justifyContent: 'center' }} onClick={runOpt} disabled={busy}>
              {busy ? 'Searching…' : 'Run optimizer'}
            </button>
          </section>
        </aside>

        <main className="main">
          <div className={`verdict ${v.tone}`} role="status" aria-live="polite">
            <span className="dot" />
            <div><h2>{v.title}</h2><p>{v.body}</p></div>
          </div>

          <div className="kpis">
            <Kpi label="Survives the horizon" value={pct(sd.survival)} delta={sd.survival - sb.survival} fmt={pp} />
            <Kpi label="Expected ARR at end" value={money(sd.arrMean)} delta={sd.arrMean - sb.arrMean} fmt={(x) => money(x, { sign: true })} />
            <Kpi label="Median ending cash" value={money(sd.cashP50)} delta={sd.cashP50 - sb.cashP50} fmt={(x) => money(x, { sign: true })} />
            <Kpi label="Reaches break-even" value={pct(sd.breakEvenShare)} sub={sd.breakEvenMedian ? `median month ${sd.breakEvenMedian}` : 'in no simulated future'} />
          </div>

          {opt && <OptimizerCard opt={opt} sq={sq} onApply={() => setDecision(opt.best.decision)} />}

          <section className="card">
            <div className="card-t"><h3>Cash, month by month</h3>
              <div className="legend"><span><i style={{ background: 'var(--accent)' }} />your decision</span><span><i style={{ background: 'var(--base)' }} />status quo</span><span>bands = 10th–90th percentile</span></div></div>
            <FanChart base={base.cash} dec={dec.cash} height={320} />
          </section>

          <section className="card">
            <div className="card-t"><h3>Where the effect comes from</h3>
              <div className="seg" role="group" aria-label="Metric">
                <button className={metric === 'arr' ? 'on' : ''} onClick={() => setMetric('arr')}>Expected ARR</button>
                <button className={metric === 'survival' ? 'on' : ''} onClick={() => setMetric('survival')}>Survival</button>
              </div></div>
            <OrderWaterfall attr={attr} metric={metric} />
            <p className="note">Measured, not guessed: the decision and the status quo are re-simulated with no feedback loops, then with internal loops, then with the market reacting. Each row is the change that layer adds.</p>
          </section>

          <div className="g2">
            <section className="card">
              <div className="card-t"><h3>Monthly recurring revenue</h3><span>P10–P90</span></div>
              <FanChart base={base.mrr} dec={dec.mrr} height={240} zeroLine={false} />
            </section>
            <section className="card">
              <div className="card-t"><h3>Still solvent</h3><span>share of futures</span></div>
              <SurvivalChart base={base.alive} dec={dec.alive} />
            </section>
          </div>

          <div className="g2">
            <section className="card">
              <div className="card-t"><h3>What could flip it</h3><span>sensitivity</span></div>
              <Tornado items={sens} />
            </section>
            <section className="card">
              <div className="card-t"><h3>Your decision, under the hood</h3><span>median</span></div>
              <UnderHood q={dec.quality} r={dec.rivalry} qb={base.quality} rb={base.rivalry} />
            </section>
          </div>

          <section className="card">
            <div className="card-t"><h3>The causal model</h3><span>signs show direction of influence</span></div>
            <LoopMap />
          </section>
        </main>
      </div>
    </div>
  )
}

function Kpi({ label, value, delta, fmt, sub }: { label: string; value: string; delta?: number; fmt?: (x: number) => string; sub?: string }) {
  return (
    <div className="kpi">
      <div className="kpi-l">{label}</div>
      <div className="kpi-v">{value}</div>
      <div className={`kpi-s ${delta === undefined ? '' : delta > 0 ? 'up' : delta < 0 ? 'down' : ''}`}>
        {delta !== undefined && fmt ? `${fmt(delta)} vs status quo` : sub}
      </div>
    </div>
  )
}

function UnderHood({ q, r, qb, rb }: { q: number[]; r: number[]; qb: number[]; rb: number[] }) {
  const last = q.length - 1
  const rows = [
    ['Product quality index', qb[last], q[last]],
    ['Competitor pressure', rb[last], r[last]],
  ] as const
  return (
    <div>
      {rows.map(([name, b, d]) => (
        <div key={name} style={{ padding: '12px 0', borderBottom: '1px solid var(--line)' }}>
          <div className="field-l"><span>{name}</span><span className="num">{b.toFixed(2)} → <b style={{ color: 'var(--accent-ink)' }}>{d.toFixed(2)}</b></span></div>
          <div style={{ position: 'relative', height: 8, background: 'var(--paper-2)', borderRadius: 4, marginTop: 8 }}>
            <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.min(100, b * 100)}%`, background: 'var(--base-soft)', borderRadius: 4 }} />
            <span style={{ position: 'absolute', left: `${Math.min(100, d * 100)}%`, top: -3, width: 3, height: 14, background: 'var(--accent)', borderRadius: 2 }} />
          </div>
        </div>
      ))}
      <p className="note">Quality falls when customers outgrow the team building the product; competitor pressure builds when you grow fast or undercut on price. Both feed back into churn.</p>
    </div>
  )
}

function OptimizerCard({ opt, sq, onApply }: { opt: OptimizeResult; sq: Decision; onApply: () => void }) {
  const d = opt.best.decision, s = opt.best.summary
  const rel = (a: number, b: number) => (b ? `${a >= b ? '+' : '−'}${Math.abs((a / b - 1) * 100).toFixed(0)}%` : '')
  return (
    <section className="card reveal" style={{ boxShadow: 'inset 0 0 0 1.5px var(--ink)' }}>
      <div className="card-t"><h3>Best plan found</h3><span>{opt.evaluated} policies · {opt.simulatedFutures.toLocaleString()} futures</span></div>
      <div className="opt-grid">
        <div className="opt-cell"><small>Ad spend {rel(d.adSpend, sq.adSpend)}</small><div>{money(d.adSpend)}</div></div>
        <div className="opt-cell"><small>Price {rel(d.price, sq.price)}</small><div>${d.price}</div></div>
        <div className="opt-cell"><small>Team {rel(d.team, sq.team)}</small><div>{d.team}</div></div>
        <div className="opt-cell"><small>Building product</small><div>{pct(d.engShare)}</div></div>
      </div>
      <div className="opt-foot">
        <span className="num" style={{ fontSize: 13 }}>Expected ARR {money(s.arrMean)} · survival {pct(s.survival)}</span>
        <button className="btn btn-accent btn-sm" onClick={onApply}>Apply to levers</button>
      </div>
    </section>
  )
}
