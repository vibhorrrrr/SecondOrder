# Model notes

Monthly time step `t`. Per simulated future `i`, seven parameters are sampled once:

| Parameter | Distribution | Meaning |
|---|---|---|
| `cac` | lognormal(mean 1, σ 0.25) × company CAC | cost to acquire a customer at today's spend |
| `churn` | lognormal(1, 0.25) × company churn | baseline monthly churn |
| `ε` | normal(1.2, 0.35), clipped to [0.3, 2.5] | price elasticity |
| `referral` | lognormal(0.012, 0.45) | referred customers per customer per month |
| `saturation` | lognormal(1, 0.3) | depth of ad channels (half-efficiency spend = 3 × today's spend × this) |
| `capacity` | lognormal(1, 0.3) × 90 | customers one engineer supports at good quality |
| `rivalry` | uniform(0, 1) | competitor aggressiveness |

Monthly multiplicative noise: acquisition lognormal(1, 0.12), churn lognormal(1, 0.15).

## One month

1. **Team.** Cuts are immediate. Hiring is capped at 15% of the team per month (halved when distressed, a 3rd-order effect). With B3 on: morale drops by 1.2 × the cut fraction, attrition is `1% × (1 + 4(1 − morale))`, morale recovers 8% a month, and productivity is `0.6 + 0.4 × morale`.
2. **Quality (B2).** `capacity = team × engShare × productivity × capPerEng`, `r = capacity / customers`, target `r / (r + 0.5)`, with a first-order lag τ = 4 months.
3. **Acquisition.**
   `paid = spend / CAC × gtm × sat × headroom × (p/p₀)^−ε × rivalry × distress`
   - `sat = (1 + s₀/h) / (1 + s/h)`: diminishing returns (B1)
   - `headroom = 1 − customers / market` (B1)
   - `gtm = ((1 − engShare) / (1 − engShare₀))^0.3`: go-to-market staff convert leads
   - `rivalry = 1 / (1 + 0.6 × pressure)` and `distress = 0.88` when runway < 6 months (3rd order)
   - **R1:** plus `customers × referral × quality/q₀ × headroom × (p/p₀)^−ε/2`
4. **Churn.** `churn × (p/p₀)^0.6ε`, × `max(0.4, 1 + 2(q₀ − q))` (B2), × `(1 + 0.5 × pressure) × (1.15 if distressed)` (3rd order).
5. **Competitor pressure (3rd order).** Target `rivalry × min(1, max(0, growth − 3%)/7% + 2.5 × undercut)`, with a lag of 5 months. Realised price is `p × (1 − 0.12 × pressure)`.
6. **Cash.** `cash += customers × realised price − team × salary − spend − other costs − 15% COGS`. Below zero, the future has failed and stays failed.

## Attribution

For a scenario `S` (all random draws), a loop set `L` and a policy `π`, let `f(π, L, S)` be expected ARR. Then:

```
order1 = f(d, ∅, S)         − f(q, ∅, S)
order2 = [f(d, I, S) − f(q, I, S)] − order1          I = internal loops
order3 = [f(d, A, S) − f(q, A, S)] − order1 − order2  A = all loops
```

Here `d` is the decision and `q` is the status quo. The three orders sum exactly to the net effect.
