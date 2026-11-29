/* Libreria esercizi: attivi e archiviati. */

import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { MUSCLE_ORDER } from '@/domain/muscles'
import { newId } from '@/domain/sessions'
import { Screen, NavButton, NavIconButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { Empty } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'

export function LibraryScreen() {
  const database = useStore((state) => state.database)
  const upsertExercise = useStore((state) => state.upsertExercise)
  const back = useNavigation((state) => state.back)
  const push = useNavigation((state) => state.push)

  const sorted = [...database.exercises].sort((a, b) => a.name.localeCompare(b.name, 'it'))
  const active = sorted.filter((e) => !e.archived)
  const archived = sorted.filter((e) => e.archived)

  const musclesOf = (id: string) => {
    const exercise = database.exercises.find((e) => e.id === id)
    if (!exercise) return ''
    return MUSCLE_ORDER.filter((muscleId) => (exercise.weights[muscleId] ?? 0) > 0)
      .map((muscleId) => {
        const muscle = database.muscles.find((m) => m.id === muscleId)
        const indirect = (exercise.weights[muscleId] ?? 0) < 1
        return indirect ? `${muscle?.name} (½)` : muscle?.name
      })
      .join(', ')
  }

  const create = async () => {
    const id = newId('ex')
    await upsertExercise({
      id,
      name: '',
      weights: {},
      variant: '',
      note: '',
      archived: false,
    })
    push({ name: 'planExercise', exerciseId: id })
  }

  return (
    <Screen
      id="library"
      title={S.plan.library}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.plan.title}
        </NavButton>
      }
      right={
        <NavIconButton onClick={() => void create()} label={S.actions.newExercise}>
          <Icon name="plus" size={20} strokeWidth={2.2} />
        </NavIconButton>
      }
    >
      {active.length === 0 && archived.length === 0 ? (
        <Empty title={S.plan.libraryEmpty} />
      ) : null}

      {active.length > 0 ? (
        <Section tight>
          <List>
            {active.map((exercise) => (
              <Row
                key={exercise.id}
                title={exercise.name || S.actions.newExercise}
                subtitle={musclesOf(exercise.id) || undefined}
                chevron
                onClick={() => push({ name: 'planExercise', exerciseId: exercise.id })}
              />
            ))}
          </List>
        </Section>
      ) : null}

      {archived.length > 0 ? (
        <Section header={S.plan.libraryArchived}>
          <List>
            {archived.map((exercise) => (
              <Row
                key={exercise.id}
                title={exercise.name}
                subtitle={musclesOf(exercise.id) || undefined}
                chevron
                onClick={() => push({ name: 'planExercise', exerciseId: exercise.id })}
              />
            ))}
          </List>
        </Section>
      ) : null}
    </Screen>
  )
}
