/* Dettaglio di un muscolo: numero grande, andamento, confronto, esercizi. */

import { useMemo } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { useStatsState } from '@/ui/statsState'
import { useStatsData } from '@/ui/useStatsData'
import { useToday } from '@/ui/hooks'
import { bucketKindFor, volumeTrend } from '@/domain/stats'
import { inclusiveDayCount } from '@/domain/date'
import { firstSessionDate } from '@/domain/sessions'
import { roundVolume, volumeStatus } from '@/domain/status'
import type { MuscleId } from '@/domain/types'
import { Screen, NavButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { Icon } from '@/ui/components/Icon'
import { BarChart } from '@/ui/components/Chart'
import { StatusLabel } from '@/ui/components/Volume'

const TREND_BUCKETS = 12

export function MuscleDetailScreen({ muscleId }: { muscleId: MuscleId }) {
  const database = useStore((state) => state.database)
  const back = useNavigation((state) => state.back)
  const period = useStatsState((state) => state.period)
  const data = useStatsData(period)
  const today = useToday()

  const muscle = database.muscles.find((m) => m.id === muscleId)
  const kind = bucketKindFor(period)

  // Non si disegnano barre per periodi in cui l'app non esisteva ancora.
  const count = useMemo(() => {
    const first = firstSessionDate(database.sessions)
    if (!first) return 1
    const bucketDays = kind === 'month' ? 30 : kind === 'week' ? 7 : database.cycle.days.length
    const span = inclusiveDayCount(first, today)
    return Math.max(1, Math.min(TREND_BUCKETS, Math.ceil(span / Math.max(1, bucketDays))))
  }, [database.cycle.days.length, database.sessions, kind, today])

  const trend = useMemo(
    () =>
      volumeTrend(database.sessions, database.exercises, {
        muscleId,
        kind,
        count,
        endDate: today,
        cycle: database.cycle,
        indirectCounting: database.settings.indirectCounting,
      }),
    [count, database.cycle, database.exercises, database.sessions, database.settings, kind, muscleId, today],
  )

  if (!muscle) {
    back()
    return null
  }

  const entry = data.recorded[muscleId]
  const shown = roundVolume(entry.sets)
  const info = volumeStatus(shown, muscle)
  const planned = roundVolume(data.planned[muscleId].sets)
  const previous = data.recordedPrevious ? roundVolume(data.recordedPrevious[muscleId].sets) : null

  const trendTitle =
    kind === 'cycle'
      ? S.stats.volume.trendCycle
      : kind === 'week'
        ? S.stats.volume.trendWeek
        : S.stats.volume.trendMonth

  const summary = `${trendTitle}: ${trend
    .map((bucket) => `${bucket.label} ${roundVolume(bucket.value)}`)
    .join(', ')}. ${S.common.range(muscle.mavMin, muscle.mavMax)}.`

  const enoughForTrend = trend.filter((bucket) => !bucket.empty).length >= 2

  return (
    <Screen
      id={`muscle-${muscleId}`}
      title={muscle.name}
      subtitle={S.stats.periodLabel[period]}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.stats.volume.title}
        </NavButton>
      }
    >
      <Section tight>
        <div className="metric-block">
          <span className="metric num">
            {shown}
            <span className="metric__unit">{S.stats.volume.unitSets}</span>
          </span>
          <StatusLabel
            status={info.status}
            missing={info.missing}
            excess={info.excess}
            tone={info.tone}
          />
          <span className="compare-line">
            <span>
              {S.common.recorded} {shown}
            </span>
            <span>
              {S.common.plan} {planned}
            </span>
            {previous !== null ? (
              <span>
                {S.common.previous} {previous}
              </span>
            ) : null}
            <span>{S.common.range(muscle.mavMin, muscle.mavMax)}</span>
          </span>
        </div>
      </Section>

      <Section header={trendTitle} footer={S.stats.volume.reference}>
        <div className="card">
          {enoughForTrend ? (
            <BarChart
              bars={trend.map((bucket) => ({
                label: bucket.label,
                value: bucket.value,
                empty: bucket.empty,
                caption: bucket.label,
              }))}
              band={{ min: muscle.mavMin, max: muscle.mavMax }}
              summary={summary}
              unit={S.stats.volume.unitSets}
            />
          ) : (
            <p className="card__line">{S.stats.volume.notEnoughData}</p>
          )}
        </div>
      </Section>

      <Section header={S.stats.volume.contributions}>
        <List>
          {entry.contributions.map((contribution) => (
            <Row
              key={contribution.exerciseId}
              title={contribution.name}
              subtitle={contribution.weight < 1 ? S.stats.volume.indirect : undefined}
              value={S.stats.volume.contributionSets(roundVolume(contribution.sets))}
            />
          ))}
          {entry.contributions.length === 0 ? <Row title={S.common.nothingYet} /> : null}
        </List>
      </Section>
    </Screen>
  )
}
