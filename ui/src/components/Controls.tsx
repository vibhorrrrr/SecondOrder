import type { ChangeEvent } from 'react'

interface SliderProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  format: (v: number) => string
  baseline?: number
  onChange: (v: number) => void
}

export function Slider({ label, value, min, max, step, format, baseline, onChange }: SliderProps) {
  const pctPos = ((value - min) / (max - min)) * 100
  const changed = baseline !== undefined && Math.abs(value - baseline) > step / 2
  const rel = baseline ? (value - baseline) / baseline : 0
  return (
    <div className="field">
      <div className="field-l">
        <span>{label}</span>
        <span>
          <span className="num">{format(value)}</span>
          {baseline !== undefined && (
            <span className={`delta${changed ? ' on' : ''}`}>{changed ? `${rel > 0 ? '+' : ''}${(rel * 100).toFixed(0)}%` : 'today'}</span>
          )}
        </span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} aria-label={label}
        style={{ ['--pct' as string]: `${pctPos}%` }}
        onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(Number(e.target.value))} />
    </div>
  )
}

export function NumberInput({ label, value, onChange, step = 1 }: { label: string; value: number; step?: number; onChange: (v: number) => void }) {
  return (
    <label>
      {label}
      <input className="input" type="number" value={value} step={step} min={0}
        onChange={(e) => { const v = Number(e.target.value); if (Number.isFinite(v) && v >= 0) onChange(v) }} />
    </label>
  )
}
