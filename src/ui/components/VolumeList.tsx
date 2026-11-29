/* La lista del volume: stessa riga ovunque, con il filtro "solo fuori range". */

import { roundVolume, summarizeVolume, volumeStatus } from '@/domain/status'
import type { Muscle, MuscleId } from '@/domain/types'
import { S } from '@/strings.it'
import { VolumeRow, type VolumeMetric } from './Volume'
import { Empty } from './Controls'

export interface VolumeValues {
  get: (muscle: Muscle) => number
}

interface VolumeListProps {
  muscles: Muscle[]
  value: (muscle: Muscle) => number
  compare?: { label: string; value: (muscle: Muscle) => number } | null
  metric?: VolumeMetric
  onlyOutOfRange?: boolean
  onSelect?: (muscleId: MuscleId) => void
}

export function VolumeList({
  muscles,
  value,
  compare,
  metric = 'sets',
  onlyOutOfRange = false,
  onSelect,
}: VolumeListProps) {
  const visible =
    onlyOutOfRange && metric === 'sets'
      ? muscles.filter((m) => volumeStatus(roundVolume(value(m)), m).status !== 'in')
      : muscles

  if (visible.length === 0) {
    return <Empty title={S.stats.volume.noneOutOfRange} />
  }

  return (
    <div className="volume-list">
      {visible.map((muscle) => (
        <VolumeRow
          key={muscle.id}
          muscle={muscle}
          value={value(muscle)}
          metric={metric}
          compare={compare ? { label: compare.label, value: compare.value(muscle) } : null}
          onClick={onSelect ? () => onSelect(muscle.id) : undefined}
        />
      ))}
    </div>
  )
}

const MAX_NAMES = 4

function namesOf(muscles: Muscle[]): string {
  if (muscles.length <= MAX_NAMES) return muscles.map((m) => m.name).join(', ')
  const shown = muscles.slice(0, MAX_NAMES).map((m) => m.name).join(', ')
  return S.stats.volume.andOthers(shown, muscles.length - MAX_NAMES)
}

/** La riga di sintesi: "9 muscoli su 11 nel range" piu' quelli fuori. */
export function VolumeSummaryLines({
  muscles,
  value,
}: {
  muscles: Muscle[]
  value: (muscle: Muscle) => number
}) {
  const summary = summarizeVolume(muscles, value)
  return (
    <>
      <p className="card__line card__line--strong">
        {summary.outOfRange.length === 0
          ? S.stats.volume.allInRange(summary.total)
          : S.stats.volume.inRange(summary.inRange.length, summary.total)}
      </p>
      {summary.outOfRange.length > 0 ? (
        <p className="card__line">
          {S.stats.volume.outOfRange}: {namesOf(summary.outOfRange)}
        </p>
      ) : null}
    </>
  )
}
