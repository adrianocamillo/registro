/* Correggi una serie dallo storico: numero, esercizio, saltata, nota. */

import { useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { removeSet, updateSet } from '@/domain/sessions'
import { Sheet, ActionSheet } from '@/ui/components/Sheet'
import { List, Row, Section } from '@/ui/components/List'
import { Stepper, Switch } from '@/ui/components/Controls'

interface Props {
  sessionId: string
  setId: string
  onClose: () => void
}

export function EditSetSheet({ sessionId, setId, onClose }: Props) {
  const session = useStore((state) => state.database.sessions.find((s) => s.id === sessionId))
  const putSession = useStore((state) => state.putSession)
  const pushSheet = useNavigation((state) => state.pushSheet)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const set = session?.sets.find((item) => item.id === setId)
  if (!session || !set) {
    onClose()
    return null
  }

  const patch = (changes: Parameters<typeof updateSet>[2]) =>
    void putSession(updateSet(session, setId, changes))

  return (
    <Sheet
      title={set.exerciseName}
      onClose={onClose}
      left={<span />}
      right={
        <button type="button" className="nav__action nav__action--strong pressable-fade" onClick={onClose}>
          {S.actions.done}
        </button>
      }
    >
      <Section tight>
        <List>
          <Row
            title={S.today.reps}
            accessory={
              <Stepper
                value={set.reps}
                onChange={(reps) => patch({ reps, skipped: false })}
                label={S.today.reps}
              />
            }
          />
          <Row
            title={S.today.skipped}
            accessory={
              <Switch
                checked={set.skipped}
                onChange={(skipped) => patch({ skipped, reps: skipped ? null : set.reps })}
                label={S.today.skipped}
              />
            }
          />
          <Row
            title={S.history.changeExercise}
            value={set.exerciseName}
            chevron
            onClick={() => {
              onClose()
              pushSheet({ name: 'replaceExercise', sessionId, setId })
            }}
          />
          <Row
            title={S.actions.note}
            value={set.note || undefined}
            chevron
            onClick={() => {
              onClose()
              pushSheet({ name: 'setNote', sessionId, setId })
            }}
          />
        </List>
      </Section>

      <Section>
        <List>
          <Row
            title={S.history.deleteSet}
            centered
            destructive
            onClick={() => setConfirmDelete(true)}
          />
        </List>
      </Section>

      {confirmDelete ? (
        <ActionSheet
          message={`${set.exerciseName} · ${S.today.slot(set.slot)}`}
          onCancel={() => setConfirmDelete(false)}
          actions={[
            {
              label: S.actions.delete,
              destructive: true,
              onClick: () => {
                void putSession(removeSet(session, setId))
                setConfirmDelete(false)
                onClose()
              },
            },
          ]}
        />
      ) : null}
    </Sheet>
  )
}
