/* Crea un esercizio al volo: nome e peso sui muscoli. */

import { useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { MUSCLE_ORDER } from '@/domain/muscles'
import { addExercise, newId, updateSet } from '@/domain/sessions'
import type { Exercise, MuscleId, MuscleWeights } from '@/domain/types'
import { Sheet } from '@/ui/components/Sheet'
import { List, Row, Section } from '@/ui/components/List'
import { Segmented } from '@/ui/components/Controls'

type Weight = 'none' | 'indirect' | 'direct'

const WEIGHT_VALUE: Record<Weight, number | null> = {
  none: null,
  indirect: 0.5,
  direct: 1,
}

interface Props {
  forSetId?: string
  sessionId?: string
  onClose: () => void
}

export function NewExerciseSheet({ forSetId, sessionId, onClose }: Props) {
  const database = useStore((state) => state.database)
  const upsertExercise = useStore((state) => state.upsertExercise)
  const putSession = useStore((state) => state.putSession)

  const [name, setName] = useState('')
  const [variant, setVariant] = useState('')
  const [weights, setWeights] = useState<Record<MuscleId, Weight>>(
    () => Object.fromEntries(MUSCLE_ORDER.map((id) => [id, 'none'])) as Record<MuscleId, Weight>,
  )

  const save = async () => {
    const trimmed = name.trim()
    if (!trimmed) return

    const muscleWeights: MuscleWeights = {}
    for (const id of MUSCLE_ORDER) {
      const value = WEIGHT_VALUE[weights[id]]
      if (value !== null) muscleWeights[id] = value
    }

    const exercise: Exercise = {
      id: newId('ex'),
      name: trimmed,
      weights: muscleWeights,
      variant: variant.trim(),
      note: '',
      archived: false,
    }
    await upsertExercise(exercise)

    // Con una serie da cambiare la sostituisce; senza, lo aggiunge alla seduta.
    const session = sessionId ? database.sessions.find((s) => s.id === sessionId) : undefined
    if (session) {
      await putSession(
        forSetId
          ? updateSet(session, forSetId, {
              exerciseId: exercise.id,
              exerciseName: exercise.name,
              variant: exercise.variant,
            })
          : addExercise(session, exercise),
      )
    }
    onClose()
  }

  return (
    <Sheet
      title={S.replace.newTitle}
      onClose={onClose}
      right={
        <button
          type="button"
          className="nav__action nav__action--strong pressable-fade"
          onClick={() => void save()}
          disabled={name.trim() === ''}
        >
          {S.actions.save}
        </button>
      }
    >
      <Section tight>
        <List>
          <div className="list__row">
            <input
              className="field"
              value={name}
              placeholder={S.replace.namePlaceholder}
              aria-label={S.plan.exerciseName}
              autoFocus
              onChange={(event) => setName(event.target.value)}
            />
          </div>
          <div className="list__row">
            <input
              className="field"
              value={variant}
              placeholder={S.plan.exerciseVariantPlaceholder}
              aria-label={S.plan.exerciseVariant}
              onChange={(event) => setVariant(event.target.value)}
            />
          </div>
        </List>
      </Section>

      <Section header={S.replace.weightsTitle}>
        <List>
          {MUSCLE_ORDER.map((id) => {
            const muscle = database.muscles.find((m) => m.id === id)
            if (!muscle) return null
            return (
              <Row
                key={id}
                title={muscle.name}
                accessory={
                  <div style={{ width: 168 }}>
                    <Segmented
                      label={muscle.name}
                      value={weights[id]}
                      onChange={(value) => setWeights((prev) => ({ ...prev, [id]: value }))}
                      options={[
                        { value: 'none', label: S.replace.weightNone },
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
    </Sheet>
  )
}
