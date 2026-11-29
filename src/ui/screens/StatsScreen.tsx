/* Statistiche: tre card di riepilogo, ognuna apre il suo dettaglio. */

import { useMemo } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { useStatsState } from '@/ui/statsState'
import { useStatsData } from '@/ui/useStatsData'
import { allExerciseStats, consistencyStats, percent } from '@/domain/stats'
import { Screen } from '@/ui/components/Screen'
import { Empty } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'
import { PartialNote, PeriodPicker } from '@/ui/components/PeriodPicker'
import { VolumeSummaryLines } from '@/ui/components/VolumeList'

export function StatsScreen() {
  const period = useStatsState((state) => state.period)
  const muscles = useStore((state) => state.database.muscles)
  const exercises = useStore((state) => state.database.exercises)
  const push = useNavigation((state) => state.push)
  const data = useStatsData(period)

  const exerciseList = useMemo(
    () => allExerciseStats(data.sessions, exercises),
    [data.sessions, exercises],
  )
  const consistency = useMemo(
    () => consistencyStats(data.sessions, data.window.days),
    [data.sessions, data.window.days],
  )

  const improved = exerciseList
    .filter((item) => item.sessions >= 2 && item.delta > 0)
    .sort((a, b) => b.delta - a.delta)
    .slice(0, 3)
  const flat = exerciseList.filter((item) => item.sessions >= 2 && item.delta === 0).slice(0, 3)

  return (
    <Screen id="stats" title={S.stats.title}>
      <PeriodPicker />

      {!data.hasData ? (
        <Empty title={S.stats.emptyTitle}>{S.stats.emptyBody}</Empty>
      ) : (
        <>
          <PartialNote covered={data.covered} days={data.window.days} />

          <div className="stats-cards">
            <button
              type="button"
              className="card card--button pressable"
              onClick={() => push({ name: 'statsVolume' })}
            >
              <div className="card__head">
                <span className="card__title">{S.stats.volume.title}</span>
                <span className="card__hint">
                  <Icon name="chevronRight" size={14} strokeWidth={2.4} />
                </span>
              </div>
              <div className="card__lines">
                <VolumeSummaryLines
                  muscles={muscles}
                  value={(muscle) => data.recorded[muscle.id].sets}
                />
              </div>
            </button>

            <button
              type="button"
              className="card card--button pressable"
              onClick={() => push({ name: 'statsExercises' })}
            >
              <div className="card__head">
                <span className="card__title">{S.stats.exercises.title}</span>
                <span className="card__hint">
                  <Icon name="chevronRight" size={14} strokeWidth={2.4} />
                </span>
              </div>
              <div className="card__lines">
                {improved.length === 0 && flat.length === 0 ? (
                  <p className="card__line">{S.stats.exercises.noneImproved}</p>
                ) : null}
                {improved.length > 0 ? (
                  <p className="card__line card__line--strong">
                    {S.stats.exercises.improved}:{' '}
                    {improved.map((item) => `${item.name} +${item.delta}`).join(', ')}
                  </p>
                ) : null}
                {flat.length > 0 ? (
                  <p className="card__line">
                    {S.stats.exercises.flat}: {flat.map((item) => item.name).join(', ')}
                  </p>
                ) : null}
              </div>
            </button>

            <button
              type="button"
              className="card card--button pressable"
              onClick={() => push({ name: 'statsConsistency' })}
            >
              <div className="card__head">
                <span className="card__title">{S.stats.consistency.title}</span>
                <span className="card__hint">
                  <Icon name="chevronRight" size={14} strokeWidth={2.4} />
                </span>
              </div>
              <div className="card__lines">
                <p className="card__line card__line--strong">
                  {S.stats.consistency.sessions(consistency.sessions)}
                </p>
                <p className="card__line num">
                  {S.stats.consistency.mainSlots}{' '}
                  {percent(consistency.mainDone, consistency.mainTotal)}% ·{' '}
                  {S.stats.consistency.finalRound}{' '}
                  {percent(consistency.optionalDone, consistency.optionalTotal)}%
                </p>
                <p className="card__line">
                  {consistency.discomfortDays.length === 0
                    ? S.stats.consistency.noDiscomfort
                    : S.stats.consistency.discomfortDays(consistency.discomfortDays.length)}
                </p>
              </div>
            </button>
          </div>
        </>
      )}
    </Screen>
  )
}
