/* Aggiungi un esercizio alla seduta aperta: finisce in fondo, nel gruppo
   "In più", come una riga qualsiasi. Il piano non si tocca. */

import { useMemo, useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { addExercise, lastWeightFor } from '@/domain/sessions'
import type { Exercise } from '@/domain/types'
import { Sheet } from '@/ui/components/Sheet'
import { List, Row, Section } from '@/ui/components/List'
import { Icon } from '@/ui/components/Icon'

interface Props {
  sessionId: string
  onClose: () => void
}

export function AddExerciseSheet({ sessionId, onClose }: Props) {
  const database = useStore((state) => state.database)
  const putSession = useStore((state) => state.putSession)
  const pushSheet = useNavigation((state) => state.pushSheet)

  const [query, setQuery] = useState('')

  const session = database.sessions.find((s) => s.id === sessionId)

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return database.exercises
      .filter((exercise) => !exercise.archived)
      .filter((exercise) => exercise.name.toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name, 'it'))
  }, [database.exercises, query])

  if (!session) {
    onClose()
    return null
  }

  const add = async (exercise: Exercise) => {
    // I chili dell'ultima volta, compresa questa seduta: se l'esercizio e'
    // gia' stato aggiunto una volta, la seconda riga parte uguale.
    const weight = lastWeightFor(database.sessions, exercise.id, { before: session.date })
    await putSession(addExercise(session, exercise, weight))
    onClose()
  }

  return (
    <Sheet title={S.today.addExercise} onClose={onClose}>
      <Section tight footer={S.today.addExerciseFooter}>
        <List>
          <div className="list__row">
            <Icon name="search" size={18} />
            <input
              className="field"
              type="search"
              value={query}
              placeholder={S.replace.searchPlaceholder}
              aria-label={S.replace.searchPlaceholder}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>
        </List>
      </Section>

      <Section tight>
        <List>
          {matches.map((exercise) => (
            <Row
              key={exercise.id}
              title={exercise.name}
              subtitle={exercise.variant || undefined}
              onClick={() => void add(exercise)}
            />
          ))}
          {matches.length === 0 ? <Row title={S.replace.noResults} /> : null}
          <Row
            title={query.trim() ? S.replace.createWith(query.trim()) : S.actions.newExercise}
            centered
            onClick={() => {
              onClose()
              pushSheet({ name: 'newExercise', sessionId })
            }}
          />
        </List>
      </Section>
    </Sheet>
  )
}
