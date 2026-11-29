/* Scegli un allenamento: per oggi, oppure per un giorno del ciclo. */

import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { createSessionFromWorkout } from '@/domain/sessions'
import { useToday } from '@/ui/hooks'
import type { CycleDay } from '@/domain/types'
import { Sheet } from '@/ui/components/Sheet'
import { List, Row, Section } from '@/ui/components/List'

interface Props {
  purpose: 'today' | 'cycle'
  dayIndex?: number
  onClose: () => void
}

export function PickWorkoutSheet({ purpose, dayIndex, onClose }: Props) {
  const database = useStore((state) => state.database)
  const putSession = useStore((state) => state.putSession)
  const setCycle = useStore((state) => state.setCycle)
  const date = useToday()

  const pick = async (day: CycleDay) => {
    if (purpose === 'today') {
      if (day.kind !== 'workout') return onClose()
      const workout = database.workouts.find((w) => w.id === day.workoutId)
      if (workout) {
        await putSession(createSessionFromWorkout(workout, database.exercises, date))
      }
      return onClose()
    }

    if (dayIndex === undefined) return onClose()
    await setCycle({
      ...database.cycle,
      days: database.cycle.days.map((existing, index) => (index === dayIndex ? day : existing)),
    })
    onClose()
  }

  return (
    <Sheet title={S.history.pickWorkout} onClose={onClose}>
      <Section tight>
        <List>
          {database.workouts.map((workout) => (
            <Row
              key={workout.id}
              title={workout.name}
              subtitle={workout.subtitle || undefined}
              onClick={() => void pick({ kind: 'workout', workoutId: workout.id })}
            />
          ))}
          {purpose === 'cycle' ? (
            <Row title={S.plan.rest} onClick={() => void pick({ kind: 'rest' })} />
          ) : null}
        </List>
      </Section>
    </Sheet>
  )
}
