/* Esercizi: chi e' migliorato, chi e' fermo. */

import { useMemo } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { useStatsState } from '@/ui/statsState'
import { useStatsData } from '@/ui/useStatsData'
import { allExerciseStats } from '@/domain/stats'
import { Screen, NavButton } from '@/ui/components/Screen'
import { Section } from '@/ui/components/List'
import { Empty } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'
import { Sparkline } from '@/ui/components/Chart'
import { PeriodPicker } from '@/ui/components/PeriodPicker'

export function ExercisesStatsScreen() {
  const exercises = useStore((state) => state.database.exercises)
  const back = useNavigation((state) => state.back)
  const push = useNavigation((state) => state.push)
  const period = useStatsState((state) => state.period)
  const data = useStatsData(period)

  const list = useMemo(
    () => allExerciseStats(data.sessions, exercises),
    [data.sessions, exercises],
  )

  return (
    <Screen
      id="stats-exercises"
      title={S.stats.exercises.title}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.stats.title}
        </NavButton>
      }
    >
      <PeriodPicker />

      {list.length === 0 ? (
        <Empty title={S.stats.emptyTitle}>{S.stats.emptyBody}</Empty>
      ) : (
        <Section tight>
          <div className="list">
            {list.map((item) => (
              <button
                key={item.exerciseId}
                type="button"
                className="exercise-row pressable"
                onClick={() => push({ name: 'statsExercise', exerciseId: item.exerciseId })}
              >
                <span className="list__main">
                  <span className="list__title">{item.name}</span>
                  <span className="list__subtitle">
                    {S.stats.exercises.sessions(item.sessions)} · {S.stats.exercises.best}{' '}
                    {item.best}
                  </span>
                </span>
                <Sparkline
                  values={item.points.map((point) => point.best)}
                  label={`${item.name}: andamento della migliore serie`}
                />
                <span
                  className={`delta${item.delta > 0 ? ' delta--up' : item.delta < 0 ? ' delta--down' : ''}`}
                >
                  {item.sessions < 2 ? '—' : item.delta > 0 ? `+${item.delta}` : String(item.delta)}
                </span>
                <span className="list__chevron">
                  <Icon name="chevronRight" size={15} strokeWidth={2.4} />
                </span>
              </button>
            ))}
          </div>
        </Section>
      )}
    </Screen>
  )
}
