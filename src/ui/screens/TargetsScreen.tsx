/* Volume ottimale per muscolo: MEV, intervallo, MRV. Tutti interi. */

import { useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import type { Muscle } from '@/domain/types'
import { Screen, NavButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { ActionSheet } from '@/ui/components/Sheet'
import { Stepper } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'

type Field = 'mev' | 'mavMin' | 'mavMax' | 'mrv'

const FIELDS: { key: Field; label: string }[] = [
  { key: 'mev', label: S.settings.mev },
  { key: 'mavMin', label: S.settings.mavMin },
  { key: 'mavMax', label: S.settings.mavMax },
  { key: 'mrv', label: S.settings.mrv },
]

/** I quattro valori restano sempre in ordine: MEV <= min <= max <= MRV. */
function withField(muscle: Muscle, field: Field, value: number): Muscle {
  const next = { ...muscle, [field]: value }
  if (field === 'mev') next.mavMin = Math.max(next.mavMin, value)
  if (field === 'mavMin') {
    next.mev = Math.min(next.mev, value)
    next.mavMax = Math.max(next.mavMax, value)
  }
  if (field === 'mavMax') {
    next.mavMin = Math.min(next.mavMin, value)
    next.mrv = Math.max(next.mrv, value)
  }
  if (field === 'mrv') next.mavMax = Math.min(next.mavMax, value)
  return next
}

export function TargetsScreen() {
  const muscles = useStore((state) => state.database.muscles)
  const updateMuscle = useStore((state) => state.updateMuscle)
  const restoreMuscles = useStore((state) => state.restoreMuscles)
  const back = useNavigation((state) => state.back)
  const [confirmRestore, setConfirmRestore] = useState(false)

  return (
    <Screen
      id="targets"
      title={S.settings.volumeTargets}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.settings.title}
        </NavButton>
      }
    >
      <Section tight footer={S.settings.volumeTargetsFooter}>
        <div className="list">
          {muscles.map((muscle) => (
            <div key={muscle.id} className="target-row">
              <span className="headline">{muscle.name}</span>
              <div className="target-row__grid">
                {FIELDS.map((field) => (
                  <div key={field.key} className="target-row__cell">
                    <span className="target-row__label">{field.label}</span>
                    <Stepper
                      compact
                      value={muscle[field.key]}
                      min={0}
                      max={99}
                      label={`${muscle.name}, ${field.label}`}
                      onChange={(value) =>
                        void updateMuscle(withField(muscle, field.key, value ?? 0))
                      }
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Section>

      <Section>
        <List>
          <Row title={S.settings.restoreTargets} centered onClick={() => setConfirmRestore(true)} />
        </List>
      </Section>

      {confirmRestore ? (
        <ActionSheet
          message={S.settings.restoreTargetsConfirm}
          onCancel={() => setConfirmRestore(false)}
          actions={[
            {
              label: S.actions.restore,
              destructive: true,
              onClick: () => {
                void restoreMuscles()
                setConfirmRestore(false)
              },
            },
          ]}
        />
      ) : null}
    </Screen>
  )
}
