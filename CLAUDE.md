# SecondOrder

Client-side decision simulator for SaaS businesses. React + Vite + TypeScript, no backend.

## Commands (run in `ui/`)

```bash
npm run dev        # dev server
npm test           # Vitest engine tests
npm run typecheck  # tsc --noEmit
npm run build      # static bundle -> ui/dist
```

## Layout

- `ui/src/engine/` — dependency-free simulation engine: `model.ts` (stock-and-flow model, switchable loops, scenarios with common random numbers), `analysis.ts` (summaries, order attribution, sensitivity, optimizer), `presets.ts`, tests in `engine.test.ts`.
- `ui/src/pages/` — `Landing.tsx`, `Lab.tsx`.
- `ui/src/components/` — charts (Recharts), waterfall/tornado/loop map, controls, nav/footer.
- `ui/src/styles.css` — design tokens and all styling (no CSS framework).
- `docs/model.md` — equations and calibration; keep in sync with `model.ts`.
- `render.yaml` — Render static site.
