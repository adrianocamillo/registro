/* Grafici in SVG: barre con fascia ottimale e lettura a scrubbing,
   piu' una sparkline minima. Niente librerie. */

import { useMemo, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

const WIDTH = 320
const HEIGHT = 132
const PAD_TOP = 8
const PAD_BOTTOM = 18

export interface Bar {
  label: string
  value: number
  empty?: boolean
  /** Testo mostrato quando la barra e' selezionata. */
  caption?: string
}

interface BarChartProps {
  bars: Bar[]
  band?: { min: number; max: number } | null
  /** Riepilogo testuale per VoiceOver. */
  summary: string
  unit: string
  format?: (value: number) => string
  /** Indici davanti ai quali disegnare una riga verticale (cambio variante). */
  markers?: number[]
}

export function BarChart({ bars, band, summary, unit, format, markers }: BarChartProps) {
  const [selected, setSelected] = useState<number | null>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const show = format ?? ((value: number) => String(Math.round(value)))

  const scale = useMemo(() => {
    const highest = Math.max(
      1,
      ...bars.map((b) => b.value),
      band ? band.max : 0,
    )
    return highest * 1.15
  }, [bars, band])

  const plotHeight = HEIGHT - PAD_TOP - PAD_BOTTOM
  const slot = bars.length > 0 ? WIDTH / bars.length : WIDTH
  const barWidth = Math.min(26, Math.max(6, slot * 0.56))
  const y = (value: number) => PAD_TOP + plotHeight - (value / scale) * plotHeight

  const pick = (event: ReactPointerEvent<SVGSVGElement>) => {
    const svg = svgRef.current
    if (!svg || bars.length === 0) return
    const rect = svg.getBoundingClientRect()
    const x = ((event.clientX - rect.left) / rect.width) * WIDTH
    setSelected(Math.min(bars.length - 1, Math.max(0, Math.floor(x / slot))))
  }

  const active = selected !== null ? bars[selected] : null

  return (
    <div className="chart-wrap">
      <div className="chart-readout" aria-hidden="true">
        {active ? (
          <>
            <span className="chart-readout__value num">{show(active.value)}</span>
            <span>{unit}</span>
            <span>· {active.caption ?? active.label}</span>
          </>
        ) : (
          <span>{unit}</span>
        )}
      </div>

      <svg
        ref={svgRef}
        className="chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={summary}
        onPointerDown={pick}
        onPointerMove={(event) => {
          if (event.buttons > 0 || event.pointerType === 'mouse') pick(event)
        }}
        onPointerLeave={() => setSelected(null)}
        onPointerUp={() => setSelected(null)}
      >
        {band ? (
          <rect
            className="chart__band"
            x={0}
            y={y(band.max)}
            width={WIDTH}
            height={Math.max(1, y(band.min) - y(band.max))}
          />
        ) : null}

        <line className="chart__grid" x1={0} y1={y(0)} x2={WIDTH} y2={y(0)} />

        {(markers ?? []).map((index) => (
          <line
            key={`marker-${index}`}
            className="chart__marker"
            x1={index * slot}
            y1={PAD_TOP}
            x2={index * slot}
            y2={y(0)}
          />
        ))}

        {bars.map((bar, index) => {
          const height = Math.max(bar.value > 0 ? 2 : 0, plotHeight * (bar.value / scale))
          const x = index * slot + (slot - barWidth) / 2
          const isSelected = selected === index
          return (
            <rect
              key={`${bar.label}-${index}`}
              className={`chart__bar${isSelected ? ' chart__bar--selected' : bar.empty ? ' chart__bar--muted' : ''}`}
              x={x}
              y={y(bar.value)}
              width={barWidth}
              height={height}
              rx={Math.min(4, barWidth / 2)}
            />
          )
        })}

        {bars.map((bar, index) =>
          index % Math.ceil(bars.length / 6) === 0 ? (
            <text
              key={`label-${bar.label}-${index}`}
              className="chart__label"
              x={index * slot + slot / 2}
              y={HEIGHT - 5}
              textAnchor="middle"
            >
              {bar.label}
            </text>
          ) : null,
        )}
      </svg>
    </div>
  )
}

interface SparklineProps {
  values: number[]
  label: string
}

export function Sparkline({ values, label }: SparklineProps) {
  if (values.length < 2) {
    return <svg className="spark" viewBox="0 0 64 24" role="img" aria-label={label} />
  }

  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const step = 64 / (values.length - 1)
  const points = values.map((value, index) => {
    const x = index * step
    const y = 22 - ((value - min) / span) * 20
    return `${x.toFixed(1)},${y.toFixed(1)}`
  })
  const last = points[points.length - 1]!.split(',')

  return (
    <svg className="spark" viewBox="0 0 64 24" role="img" aria-label={label}>
      <polyline className="spark__line" points={points.join(' ')} />
      <circle className="spark__dot" cx={last[0]} cy={last[1]} r={2} />
    </svg>
  )
}
