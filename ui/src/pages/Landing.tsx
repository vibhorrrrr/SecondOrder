import { useEffect, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ALL_LOOPS, NO_LOOPS, PRESETS, attributeOrders, drawScenario, simulate, statusQuo } from '../engine'
import { FanChart } from '../components/Charts'
import { money } from '../lib/format'

export default function Landing() {
  useEffect(() => { document.title = 'SecondOrder — see what a decision does after it ripples' }, [])
  const demo = useMemo(() => {
    const c = PRESETS[0]
    const d = { ...statusQuo(c), adSpend: c.adSpend * 2 }
    const sc = drawScenario(600, 18, 2024)
    const t = performance.now()
    const base = simulate(c, statusQuo(c), sc, ALL_LOOPS)
    const dec = simulate(c, d, sc, ALL_LOOPS)
    const naive = simulate(c, d, sc, NO_LOOPS)
    const attr = attributeOrders(c, d, sc)
    return { base, dec, naive, attr, ms: performance.now() - t, c }
  }, [])
  const [first, second, third] = demo.attr.steps

  return (
    <div id="main">
      <section className="hero">
        <div className="wrap">
          <span className="kicker reveal">Decision simulator for software companies</span>
          <h1 className="reveal d1">Every decision has a <em className="it">second act.</em></h1>
          <div className="hero-row">
            <div className="reveal d2">
              <p className="lede">Spreadsheets show what a decision does on day one. SecondOrder simulates what happens after it ripples
                through your team, your customers and your competitors, across hundreds of possible futures, and tells you which part of the outcome came from where.</p>
              <div className="cta-row">
                <Link to="/lab" className="btn btn-ink">Open the decision lab <span className="arr">→</span></Link>
                <a className="link" href="#how">How it works</a>
              </div>
            </div>
            <figure className="demo reveal d3" style={{ margin: 0 }}>
              <div className="demo-head">
                <h3>A seed-stage company doubles its ad spend</h3>
                <span className="num" style={{ fontSize: 11, color: 'var(--ink-3)' }}>{demo.ms.toFixed(0)} ms · live</span>
              </div>
              <div className="legend" style={{ marginBottom: 8 }}>
                <span><i style={{ background: 'var(--ink)' }} />spreadsheet</span>
                <span><i style={{ background: 'var(--accent)' }} />what the system does</span>
                <span><i style={{ background: 'var(--base)' }} />status quo</span>
              </div>
              <FanChart base={demo.base.mrr} dec={demo.dec.mrr} naive={demo.naive.mrr} height={250} zeroLine={false} />
              <figcaption className="note" style={{ margin: '6px 0 10px' }}>
                Monthly revenue, median and 10th–90th percentile. Direct maths adds <b className="num">{money(first.arr, { sign: true })}</b> of expected ARR;
                feedback loops change that by <b className="num">{money(second.arr, { sign: true })}</b> and the market by <b className="num">{money(third.arr, { sign: true })}</b>.
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="section" id="how">
        <div className="wrap">
          <div className="sec-head">
            <span className="kicker">01 · Method</span>
            <div>
              <h2>Three orders of effect, measured separately.</h2>
              <p>The model is a monthly simulation of a subscription business whose causal loops can be switched off. Running the same futures with each layer
                turned on in turn shows exactly how much of the outcome each order is responsible for.</p>
            </div>
          </div>
          <div className="orders">
            <article className="order">
              <div className="order-n serif">1st</div>
              <h3>Direct arithmetic</h3>
              <p>What a spreadsheet would say.</p>
              <ul><li>spend ÷ CAC = new customers</li><li>price × customers = revenue</li><li>headcount × salary = cost</li></ul>
            </article>
            <article className="order">
              <div className="order-n serif">2nd</div>
              <h3>Feedback inside the company</h3>
              <p>The business pushes back on itself.</p>
              <ul><li>ad channels saturate and CAC climbs</li><li>growth outruns the team, quality slips, churn rises</li><li>layoffs dent morale and trigger attrition</li><li>happy customers refer more customers</li></ul>
            </article>
            <article className="order">
              <div className="order-n serif">3rd</div>
              <h3>The market reacts</h3>
              <p>Other people respond to what you did.</p>
              <ul><li>competitors answer fast growth and price cuts</li><li>price pressure erodes what you can charge</li><li>buyers and candidates read a short runway as distress</li></ul>
            </article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap facts">
          <div>
            <span className="kicker">02 · Under the hood</span>
            <h2 className="serif" style={{ fontSize: 'clamp(34px, 4vw, 54px)', lineHeight: 1, letterSpacing: '-0.03em', marginTop: 16, maxWidth: '14ch' }}>Built to be checked, not trusted.</h2>
          </div>
          <div>
            {[
              ['Monte Carlo', 'Hundreds of futures with uncertain CAC, churn, price sensitivity, referral strength, channel depth, team capacity and rival aggressiveness.'],
              ['Fair comparisons', 'All randomness is drawn up front, so the decision and the status quo face identical futures. Differences are the decision, not luck.'],
              ['Sensitivity', 'Rank correlations show which assumption your outcome hinges on, so you know what to go and measure.'],
              ['Optimizer', 'Successive halving over 450 policies finds the highest expected ARR that keeps survival above a floor you can defend.'],
              ['Private', 'The whole engine runs in your browser in milliseconds. No server, no API key, nothing you type leaves the page.'],
            ].map(([k, v]) => <div className="fact" key={k}><b>{k}</b><span>{v}</span></div>)}
          </div>
        </div>
      </section>

      <section className="section" style={{ borderTop: 0, paddingTop: 0 }}>
        <div className="wrap">
          <div className="closing">
            <h2>Try the decision you're already arguing about.</h2>
            <Link to="/lab" className="btn btn-ink">Open the decision lab <span className="arr">→</span></Link>
          </div>
        </div>
      </section>
    </div>
  )
}
