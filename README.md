# SecondOrder

**See what a business decision does after it ripples.** SecondOrder simulates a subscription business across hundreds of possible futures, then shows how much of the outcome comes from **first-order** arithmetic, **second-order** feedback inside the company, and **third-order** reactions from the market. It measures each order separately instead of guessing.

[![CI](https://github.com/vibhorrrrr/SecondOrder/actions/workflows/ci.yml/badge.svg)](https://github.com/vibhorrrrr/SecondOrder/actions/workflows/ci.yml)
[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/vibhorrrrr/SecondOrder)

![Landing page](docs/images/home.webp)

## Why

A spreadsheet says that doubling ad spend doubles new customers. Real companies don't work like that. Channels saturate and CAC climbs. Growth outruns the team, product quality slips, and churn rises. Competitors notice fast growth and respond. SecondOrder models those loops explicitly and lets you switch them on one layer at a time.

Take the seed-stage preset and double its ad spend (18 months, 800 simulated futures):

| Layer | Expected ARR vs doing nothing |
|---|---|
| 1st order: direct arithmetic | **+$480k** |
| 2nd order: internal feedback loops | **−$912k** |
| 3rd order: market response | **−$30k** |
| **Net effect** | **−$462k**, and survival falls from 62% to 9% |

The spreadsheet says yes. The system says no.

![Decision lab](docs/images/lab.webp)

## What's in the decision lab

- **Company presets** (seed-stage, Series A, bootstrapped), with every input editable.
- **Four levers:** ad spend, price, team size, and the share of the team building product.
- **A verdict in plain language**, plus deltas against the status quo for survival, expected ARR, ending cash and break-even.
- **Fan charts** for cash and MRR (10th–90th percentile) and a **survival curve**.
- **Order-of-effects waterfall:** the measured contribution of each layer.
- **Sensitivity tornado:** which uncertain assumption the outcome hinges on.
- **Optimizer:** searches 450 policies for the highest expected ARR that keeps survival ≥ 85%. You can apply the result to the levers in one click.
- **Causal loop diagram** of the model, filterable by order.

Everything runs in the browser in milliseconds. There's no backend, no API key, and nothing you type leaves the page.

## How it works

The engine lives in [`ui/src/engine`](ui/src/engine). It's plain TypeScript with no dependencies.

- **Model** (`model.ts`): a monthly stock-and-flow simulation. The stocks are cash, customers, team, product quality, morale and competitor pressure. Five loops can each be turned off:
  - **B1 saturation:** diminishing returns on ad spend and a shrinking market.
  - **R1 word of mouth:** referrals scale with customers and quality.
  - **B2 capacity:** quality tracks engineering capacity vs customer load, with a lag, and drives churn.
  - **B3 morale:** layoffs and low runway raise attrition and cut productivity.
  - **Market (3rd order):** competitors respond to fast growth or undercutting by raising CAC and churn and eroding price. Buyers and candidates also read a short runway as distress.
- **Common random numbers:** every random draw (seven uncertain parameters per future, plus monthly noise) is made up front. The decision, the status quo and every loop setting therefore face *identical* futures, and differences come from the decision, not from luck.
- **Order attribution** (`analysis.ts`): the decision and the status quo are simulated with no loops, then with internal loops, then with everything. Each order's contribution is the change in (decision − status quo) that its layer adds, so the rows sum exactly to the net effect. A test checks this.
- **Sensitivity:** Spearman rank correlation between each sampled parameter and ending cash.
- **Optimizer:** successive halving over a 6×5×5×3 policy grid. It evaluates every policy on 60 futures, keeps the best third, doubles the futures, and repeats. The objective is expected ARR with a penalty for falling below the survival floor.

See [docs/model.md](docs/model.md) for the equations and the calibration notes.

## Run it

```bash
git clone https://github.com/vibhorrrrr/SecondOrder.git
cd SecondOrder/ui
npm install
npm run dev        # http://localhost:5173
npm test           # engine test suite (Vitest)
npm run build      # static bundle in ui/dist
```

## Deploy

`render.yaml` deploys a free Render **static site**, so there's no server to wake up. Use the button above, or any static host: build with `npm run build` in `ui/` and serve `ui/dist` with an SPA fallback to `index.html`.

## Limits

- The parameter priors are hand-calibrated to plausible SaaS ranges, not fitted to real company data.
- Fundraising isn't modelled. A future that runs out of cash counts as failed.
- One market and one product. Segments, sales cycles and annual contracts are natural next steps.

---

## 👤 Author

**Vibhor Joshi**: [GitHub @vibhorrrrr](https://github.com/vibhorrrrr)

MIT licensed.
