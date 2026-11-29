/* Un esercizio: nome, variante, nota, peso sui muscoli.
   Le modifiche non riscrivono lo storico: le serie salvate hanno la loro
   istantanea di nome e variante. */

import { useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { MUSCLE_ORDER } from '@/domain/muscles'
import type { MuscleId } from '@/domain/types'
import { Screen, NavButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { ActionSheet } from '@/ui/components/Sheet'
import { Segmented } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'

type Weight = 'none' | 'indirect' | 'direct'

const TO_WEIGHT: Record<Weight, number | null> = { none: null, indirect: 0.5, direct: 1 }

function weightOf(value: number | undefined): Weight {
  if (!value) return 'none'
  return value >= 1 ? 'direct' : 'indirect'
}

export function ExerciseEditScreen({ exerciseId }: { exerciseId: string }) {
  const database = useStore((state) => state.database)
  const upsertExercise = useStore((state) => state.upsertExercise)
  const setArchived = useStore((state) => state.setExerciseArchived)
  const deleteExercise = useStore((state) => state.deleteExercise)
  const back = useNavigation((state) => state.back)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const exercise = database.exercises.find((e) => e.id === exerciseId)
  if (!exercise) {
    back()
    return null
  }

  const usedIn = database.workouts.filter((workout) =>
    workout.slots.some((slot) => slot.entries.some((entry) => entry.exerciseId === exerciseId)),
  ).length

  const hasHistory = database.sessions.some((session) =>
    session.sets.some((set) => set.exerciseId === exerciseId),
  )

  const setWeight = (muscleId: MuscleId, weight: Weight) => {
    const weights = { ...exercise.weights }
    const value = TO_WEIGHT[weight]
    if (value === null) delete weights[muscleId]
    else weights[muscleId] = value
    void upsertExercise({ ...exercise, weights })
  }

  return (
    <Screen
      id={`exercise-${exerciseId}`}
      title={exercise.name || S.actions.newExercise}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.plan.library}
        </NavButton>
      }
    >
      <Section tight>
        <List>
          <div className="list__row">
            <span className="list__main">
              <span className="list__subtitle">{S.plan.exerciseName}</span>
            </span>
            <input
              className="field"
              style={{ textAlign: 'right' }}
              value={exercise.name}
              placeholder={S.replace.namePlaceholder}
              aria-label={S.plan.exerciseName}
              onChange={(event) => void upsertExercise({ ...exercise, name: event.target.value })}
            />
          </div>
          <div className="list__row">
            <span className="list__main">
              <span className="list__subtitle">{S.plan.exerciseVariant}</span>
            </span>
            <input
              className="field"
              style={{ textAlign: 'right' }}
              value={exercise.variant}
              placeholder={S.plan.exerciseVariantPlaceholder}
              aria-label={S.plan.exerciseVariant}
              onChange={(event) =>
                void upsertExercise({ ...exercise, variant: event.target.value })
              }
            />
          </div>
          <div className="list__row list__row--column">
            <span className="list__subtitle">{S.plan.exerciseNote}</span>
            <textarea
              className="textarea"
              style={{ minHeight: 56 }}
              value={exercise.note}
              aria-label={S.plan.exerciseNote}
              onChange={(event) => void upsertExercise({ ...exercise, note: event.target.value })}
            />
          </div>
        </List>
      </Section>

      <Section header={S.plan.exerciseMuscles}>
        <List>
          {MUSCLE_ORDER.map((muscleId) => {
            const muscle = database.muscles.find((m) => m.id === muscleId)
            if (!muscle) return null
            return (
              <Row
                key={muscleId}
                title={muscle.name}
                accessory={
                  <div style={{ width: 150 }}>
                    <Segmented
                      label={muscle.name}
                      value={weightOf(exercise.weights[muscleId])}
                      onChange={(value) => setWeight(muscleId, value)}
                      options={[
                        { value: 'none', label: '—' },
                        { value: 'indirect', label: '½' },
                        { value: 'direct', label: '1' },
                      ]}
                    />
                  </div>
                }
              />
            )
          })}
        </List>
      </Section>

      <Section footer={hasHistory ? S.plan.cannotDelete : undefined}>
        <List>
          <Row title={usedIn > 0 ? S.plan.usedIn(usedIn) : S.plan.notUsed} />
          <Row
            title={exercise.archived ? S.actions.unarchive : S.actions.archive}
            centered
            onClick={() => void setArchived(exercise.id, !exercise.archived)}
          />
          {!hasHistory ? (
            <Row
              title={S.actions.delete}
              centered
              destructive
              onClick={() => setConfirmDelete(true)}
            />
          ) : null}
        </List>
      </Section>

      {confirmDelete ? (
        <ActionSheet
          message={exercise.name}
          onCancel={() => setConfirmDelete(false)}
          actions={[
            {
              label: S.actions.delete,
              destructive: true,
              onClick: () => {
                void deleteExercise(exercise.id)
                setConfirmDelete(false)
                back()
              },
            },
          ]}
        />
      ) : null}
    </Screen>
  )
}
