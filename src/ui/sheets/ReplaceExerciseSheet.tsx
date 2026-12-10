/* Sostituisci un esercizio: cerca nella libreria o creane uno al volo.
   "Solo per oggi" cambia la serie; "Nel piano" cambia anche il futuro. */

import { useMemo, useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { lastWeightFor, updateSet } from '@/domain/sessions'
import type { Exercise } from '@/domain/types'
import { Sheet } from '@/ui/components/Sheet'
import { List, Row, Section } from '@/ui/components/List'
import { Segmented } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'

type Scope = 'today' | 'plan'

interface Props {
  sessionId: string
  setId: string
  onClose: () => void
}

export function ReplaceExerciseSheet({ sessionId, setId, onClose }: Props) {
  const database = useStore((state) => state.database)
  const putSession = useStore((state) => state.putSession)
  const setWorkouts = useStore((state) => state.setWorkouts)
  const pushSheet = useNavigation((state) => state.pushSheet)

  const [scope, setScope] = useState<Scope>('today')
  const [query, setQuery] = useState('')

  const session = database.sessions.find((s) => s.id === sessionId)
  const set = session?.sets.find((item) => item.id === setId)

  const matches = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return database.exercises
      .filter((exercise) => !exercise.archived)
      .filter((exercise) => exercise.name.toLowerCase().includes(needle))
      .sort((a, b) => a.name.localeCompare(b.name, 'it'))
  }, [database.exercises, query])

  if (!session || !set) {
    onClose()
    return null
  }

  const apply = async (exercise: Exercise) => {
    await putSession(
      updateSet(session, setId, {
        exerciseId: exercise.id,
        exerciseName: exercise.name,
        variant: exercise.variant,
        // I chili erano quelli dell'esercizio di prima: ora valgono quelli
        // dell'ultima volta con questo, o niente se non c'e' una volta prima.
        weight: lastWeightFor(database.sessions, exercise.id, {
          excludeSessionId: session.id,
          before: session.date,
        }),
      }),
    )

    if (scope === 'plan' && session.workoutId) {
      const plannedId = set.plannedExerciseId
      const workouts = database.workouts.map((workout) => {
        if (workout.id !== session.workoutId) return workout
        return {
          ...workout,
          slots: workout.slots.map((slot) =>
            slot.number !== set.slot
              ? slot
              : {
                  ...slot,
                  entries: slot.entries.map((entry, index) =>
                    index === set.position && entry.exerciseId === plannedId
                      ? { ...entry, exerciseId: exercise.id }
                      : entry,
                  ),
                },
          ),
        }
      })
      await setWorkouts(workouts)
    }

    onClose()
  }

  return (
    <Sheet title={S.replace.title} onClose={onClose}>
      <Section tight>
        <Segmented
          label={S.replace.title}
          value={scope}
          onChange={setScope}
          options={[
            { value: 'today', label: S.replace.scopeToday },
            { value: 'plan', label: S.replace.scopePlan },
          ]}
        />
        <p className="section__footer">{S.replace.scopeFooter}</p>
      </Section>

      <Section tight>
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
              value={exercise.id === set.exerciseId ? <Icon name="check" size={16} /> : undefined}
              onClick={() => void apply(exercise)}
            />
          ))}
          {matches.length === 0 ? <Row title={S.replace.noResults} /> : null}
          <Row
            title={query.trim() ? S.replace.createWith(query.trim()) : S.actions.newExercise}
            centered
            onClick={() => {
              onClose()
              pushSheet({ name: 'newExercise', forSetId: setId, sessionId })
            }}
          />
        </List>
      </Section>
    </Sheet>
  )
}
