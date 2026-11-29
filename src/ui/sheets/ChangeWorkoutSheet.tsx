/* "Oggi ho fatto un altro allenamento": scegli quale, e se vuoi sposta
   il ciclo perche' da domani torni in fila. Cambia l'allenamento di oggi,
   non la data: per un altro giorno c'e' AddPastSessionSheet. */

import { useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { cycleIndexFor, shiftCycleTo } from '@/domain/cycle'
import { createSessionFromWorkout, sessionOfDay } from '@/domain/sessions'
import { useToday } from '@/ui/hooks'
import { Sheet } from '@/ui/components/Sheet'
import { List, Row, Section } from '@/ui/components/List'
import { Switch } from '@/ui/components/Controls'

export function ChangeWorkoutSheet({ onClose }: { onClose: () => void }) {
  const database = useStore((state) => state.database)
  const setCycle = useStore((state) => state.setCycle)
  const putSession = useStore((state) => state.putSession)
  const date = useToday()
  const [moveCycle, setMoveCycle] = useState(true)

  const currentIndex = cycleIndexFor(database.cycle, date)

  const choose = async (index: number) => {
    const day = database.cycle.days[index]
    if (!day) return

    if (moveCycle) {
      await setCycle(shiftCycleTo(database.cycle, date, index))
    }

    if (day.kind === 'workout' && !sessionOfDay(database.sessions, date)) {
      const workout = database.workouts.find((w) => w.id === day.workoutId)
      if (workout) {
        await putSession(createSessionFromWorkout(workout, database.exercises, date))
      }
    }
    onClose()
  }

  return (
    <Sheet title={S.today.changeWorkoutTitle} onClose={onClose}>
      <Section tight>
        <List>
          {database.cycle.days.map((day, index) => {
            const workout =
              day.kind === 'workout'
                ? database.workouts.find((w) => w.id === day.workoutId)
                : null
            return (
              <Row
                key={index}
                title={day.kind === 'rest' ? S.plan.rest : (workout?.name ?? S.plan.rest)}
                subtitle={S.plan.cycleDay(index + 1)}
                value={index === currentIndex ? S.actions.today : undefined}
                strong={index === currentIndex}
                onClick={() => void choose(index)}
              />
            )
          })}
        </List>
      </Section>

      <Section footer={S.today.changeWorkoutFooter}>
        <List>
          <Row
            title={S.today.moveCycle}
            accessory={
              <Switch checked={moveCycle} onChange={setMoveCycle} label={S.today.moveCycle} />
            }
          />
        </List>
      </Section>
    </Sheet>
  )
}
