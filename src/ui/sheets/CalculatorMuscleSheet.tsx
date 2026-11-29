/* Da quali allenamenti ed esercizi arriva il volume di un muscolo. */

import { useMemo } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { cycleLength, workoutCountsInCycle } from '@/domain/cycle'
import { plannedSetsForWorkout, volumeByMuscle } from '@/domain/volume'
import { roundVolume, volumeStatus } from '@/domain/status'
import type { MuscleId } from '@/domain/types'
import { Sheet } from '@/ui/components/Sheet'
import { List, Row, Section } from '@/ui/components/List'
import { StatusLabel } from '@/ui/components/Volume'

interface Props {
  muscleId: MuscleId
  onClose: () => void
}

export function CalculatorMuscleSheet({ muscleId, onClose }: Props) {
  const database = useStore((state) => state.database)
  const muscle = database.muscles.find((m) => m.id === muscleId)
  const counts = workoutCountsInCycle(database.cycle)
  const days = cycleLength(database.cycle)

  const rows = useMemo(
    () =>
      database.workouts
        .map((workout) => {
          const times = counts[workout.id] ?? 0
          const volume = volumeByMuscle(
            plannedSetsForWorkout(workout, {
              includeOptional: database.settings.includeOptional,
            }),
            database.exercises,
            { indirectCounting: database.settings.indirectCounting, days: 7 },
          )[muscleId]
          return { workout, times, volume }
        })
        .filter((row) => row.times > 0 && row.volume.rawSets > 0),
    [counts, database.exercises, database.settings, database.workouts, muscleId],
  )

  if (!muscle) {
    onClose()
    return null
  }

  const total = rows.reduce((sum, row) => sum + row.volume.rawSets * row.times, 0)
  const perWeek = days > 0 ? (total / days) * 7 : 0
  const shown = roundVolume(perWeek)
  const info = volumeStatus(shown, muscle)

  return (
    <Sheet title={muscle.name} onClose={onClose}>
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
          <span className="footnote num">{S.common.range(muscle.mavMin, muscle.mavMax)}</span>
        </div>
      </Section>

      {rows.map(({ workout, times, volume }, index) => (
        <Section
          key={workout.id}
          header={`${workout.name} · ${S.calculator.timesInCycle(times)}`}
          footer={index === rows.length - 1 ? S.calculator.whereFooter(days) : undefined}
        >
          <List>
            {volume.contributions.map((contribution) => (
              <Row
                key={contribution.exerciseId}
                title={contribution.name}
                subtitle={
                  contribution.weight < 1 ? S.stats.volume.indirect : undefined
                }
                value={S.calculator.setsInCycle(
                  Math.round((contribution.rawSets / contribution.weight) * times),
                )}
              />
            ))}
          </List>
        </Section>
      ))}

      {rows.length === 0 ? (
        <Section>
          <List>
            <Row title={S.calculator.nowhere} />
          </List>
        </Section>
      ) : null}
    </Sheet>
  )
}
