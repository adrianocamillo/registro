/* Aggiungi un allenamento passato: data e allenamento, poi si compila
   come in Oggi dalla schermata della seduta. */

import { useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { useToday } from '@/ui/hooks'
import { createSessionFromWorkout } from '@/domain/sessions'
import { Sheet } from '@/ui/components/Sheet'
import { List, Row, Section } from '@/ui/components/List'

export function AddPastSessionSheet({ onClose }: { onClose: () => void }) {
  const database = useStore((state) => state.database)
  const putSession = useStore((state) => state.putSession)
  const openSession = useNavigation((state) => state.replaceSheetWithRoute)
  const today = useToday()
  const [date, setDate] = useState(today)

  const tooFar = date > today

  const choose = async (workoutId: string) => {
    const workout = database.workouts.find((w) => w.id === workoutId)
    if (!workout || tooFar) return
    const session = createSessionFromWorkout(workout, database.exercises, date)
    await putSession(session)
    openSession({ name: 'sessionDetail', sessionId: session.id })
  }

  return (
    <Sheet title={S.history.addTitle} onClose={onClose}>
      <Section tight footer={tooFar ? S.history.futureNotAllowed : undefined}>
        <List>
          <div className="list__row">
            <span className="list__main">
              <span className="list__title">{S.history.pickDate}</span>
            </span>
            <input
              className="field num"
              style={{ flex: 'none', textAlign: 'right' }}
              type="date"
              value={date}
              max={today}
              aria-label={S.history.pickDate}
              onChange={(event) => setDate(event.target.value)}
            />
          </div>
        </List>
      </Section>

      <Section header={S.history.pickWorkout}>
        <List>
          {database.workouts.map((workout) => (
            <Row
              key={workout.id}
              title={workout.name}
              subtitle={workout.subtitle || undefined}
              chevron
              disabled={tooFar}
              onClick={() => void choose(workout.id)}
            />
          ))}
        </List>
      </Section>
    </Sheet>
  )
}
