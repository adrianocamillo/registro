/* ==========================================================================
   Il componente "Volume": una riga per muscolo.
   Lo stesso aspetto e le stesse parole in Piano, Calcolatore e Statistiche.
   Cambia solo da dove arriva il numero.
   ========================================================================== */

import { barScaleMax, roundVolume, volumeStatus } from '@/domain/status'
import type { StatusTone, VolumeStatus } from '@/domain/status'
import type { Muscle } from '@/domain/types'
import { S, statusText } from '@/strings.it'
import { Icon } from './Icon'
import type { IconName } from './Icon'

export type VolumeMetric = 'sets' | 'reps'

export interface VolumeCompare {
  value: number
  label: string
}

const TONE_ICON: Record<StatusTone, IconName> = {
  under: 'arrowDown',
  in: 'check',
  over: 'arrowUp',
  limit: 'warning',
}

export function StatusLabel({ status, missing, excess, tone }: {
  status: VolumeStatus
  missing: number
  excess: number
  tone: StatusTone
}) {
  return (
    <span className={`status status--${tone}`}>
      <Icon name={TONE_ICON[tone]} size={13} strokeWidth={2.4} />
      {statusText(status, missing, excess)}
    </span>
  )
}

function percent(value: number, scale: number): string {
  return `${Math.min(100, Math.max(0, (value / scale) * 100))}%`
}

interface VolumeBarProps {
  muscle: Muscle
  shown: number
  compare?: VolumeCompare | null
  tone: StatusTone
}

function VolumeBar({ muscle, shown, compare, tone }: VolumeBarProps) {
  const scale = barScaleMax(muscle, shown, compare?.value ?? 0)
  const bandLeft = percent(muscle.mavMin, scale)
  const bandWidth = percent(Math.max(0, muscle.mavMax - muscle.mavMin), scale)

  return (
    <div className="vbar">
      <div className="vbar__clip">
        <div className="vbar__band" style={{ left: bandLeft, width: bandWidth }} />
        <div className={`vbar__fill vbar__fill--${tone}`} style={{ width: percent(shown, scale) }} />
      </div>
      {muscle.mev > 0 ? <div className="vbar__edge" style={{ left: percent(muscle.mev, scale) }} /> : null}
      <div className="vbar__edge" style={{ left: percent(muscle.mrv, scale) }} />
      {compare ? (
        <div
          className="vbar__compare"
          style={{ left: percent(compare.value, scale) }}
          title={compare.label}
        />
      ) : null}
    </div>
  )
}

interface VolumeRowProps {
  muscle: Muscle
  /** Valore grezzo: l'arrotondamento avviene qui, una volta sola. */
  value: number
  metric?: VolumeMetric
  compare?: VolumeCompare | null
  onClick?: () => void
}

export function VolumeRow({ muscle, value, metric = 'sets', compare, onClick }: VolumeRowProps) {
  const shown = roundVolume(value)
  const info = volumeStatus(shown, muscle)
  const isSets = metric === 'sets'
  const compareShown = compare ? roundVolume(compare.value) : null

  const describedBy = isSets
    ? `${muscle.name}: ${shown} serie a settimana. ${statusText(info.status, info.missing, info.excess)}. ${S.common.range(muscle.mavMin, muscle.mavMax)}.`
    : `${muscle.name}: ${shown} ripetizioni a settimana.`

  const body = (
    <>
      <span className="volume-row__head">
        <span className="volume-row__name">{muscle.name}</span>
        <span className="volume-row__value num">{shown}</span>
        {onClick ? (
          <span className="volume-row__chevron">
            <Icon name="chevronRight" size={14} strokeWidth={2.4} />
          </span>
        ) : null}
      </span>

      {isSets ? (
        <VolumeBar muscle={muscle} shown={shown} compare={compare} tone={info.tone} />
      ) : (
        <div className="vbar">
          <div className="vbar__clip">
            <div
              className="vbar__fill vbar__fill--in"
              style={{ width: percent(shown, Math.max(1, shown)) }}
            />
          </div>
        </div>
      )}

      <span className="volume-row__foot">
        {isSets ? (
          <StatusLabel
            status={info.status}
            missing={info.missing}
            excess={info.excess}
            tone={info.tone}
          />
        ) : (
          <span className="status status--muted">{S.stats.volume.unitReps}</span>
        )}
        {isSets && compareShown !== null ? (
          <span className="status__range num">
            {compare?.label} {compareShown}
          </span>
        ) : isSets ? (
          <span className="status__range num">{S.common.range(muscle.mavMin, muscle.mavMax)}</span>
        ) : null}
      </span>
    </>
  )

  if (!onClick) {
    return (
      <div className="volume-row">
        <span className="sr-only">{describedBy}</span>
        <span aria-hidden="true" style={{ display: 'contents' }}>
          {body}
        </span>
      </div>
    )
  }

  return (
    <button type="button" className="volume-row pressable" onClick={onClick}>
      <span className="sr-only">{describedBy}</span>
      <span aria-hidden="true" style={{ display: 'contents' }}>
        {body}
      </span>
    </button>
  )
}

/** Legenda del confronto: una riga sola, sotto la lista. */
export function CompareLegend({ label }: { label: string }) {
  return (
    <span className="compare-legend">
      <span className="compare-legend__mark" />
      {label}
    </span>
  )
}
