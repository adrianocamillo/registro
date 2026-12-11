/* "Oggi ho fatto un altro allenamento": scegli quale, e se vuoi sposta
   il ciclo perche' da domani torni in fila. Cambia l'allenamento di oggi,
   non la data: per un altro giorno c'e' AddPastSessionSheet.

   Sotto ai giorni del ciclo ci sono gli allenamenti che stanno in libreria
   ma non nel ciclo: senza di loro un allenamento a zero presenze non si
   potrebbe fare da Oggi. Quelli non hanno un posto nel ciclo, quindi il
   ciclo non si sposta. */

import { useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { cycleIndexFor, shiftCycleTo } from '@/domain/cycle'
import { newSessionFor, sessionOfDay } from '@/domain/sessions'
import { useToday } from '@/ui/hooks'
import type { Workout } from '@/domain/types'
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
  const inCycle = new Set(
    database.cycle.days.flatMap((day) => (day.kind === 'workout' ? [day.workoutId] : [])),
  )
  const outsideCycle = database.workouts.filter((workout) => !inCycle.has(workout.id))

  /** Un allenamento che nel ciclo non c'e': vale per oggi, il ciclo non si muove. */
  const start = async (workout: Workout) => {
    if (!sessionOfDay(database.sessions, date)) {
      await putSession(newSessionFor(database, workout, date))
    }
    onClose()
  }

  const choose = async (index: number) => {
    const day = database.cycle.days[index]
    if (!day) return

    if (moveCycle) {
      await setCycle(shiftCycleTo(database.cycle, date, index))
    }

    if (day.kind === 'workout' && !sessionOfDay(database.sessions, date)) {
      const workout = database.workouts.find((w) => w.id === day.workoutId)
      if (workout) {
        await putSession(newSessionFor(database, workout, date))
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

      {outsideCycle.length > 0 ? (
        <Section header={S.today.outsideCycle} footer={S.today.outsideCycleFooter}>
          <List>
            {outsideCycle.map((workout) => (
              <Row
                key={workout.id}
                title={workout.name}
                subtitle={workout.subtitle || undefined}
                onClick={() => void start(workout)}
              />
            ))}
          </List>
        </Section>
      ) : null}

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
