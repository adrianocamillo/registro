/* ==========================================================================
   Dettaglio di una seduta. Si compila e si corregge esattamente come Oggi:
   stesse card, stesse righe. In piu' si cambia la data, si aggiunge una
   serie e si elimina la seduta.
   ========================================================================== */

import { useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { useToday } from '@/ui/hooks'
import { capitalize, formatDayMonth, formatShort, isValidDate } from '@/domain/date'
import {
  addSet,
  newId,
  sessionProgress,
  skipSlot,
  slotNumbers,
  updateSet,
} from '@/domain/sessions'
import type { Session } from '@/domain/types'
import { Screen, NavButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { ActionSheet } from '@/ui/components/Sheet'
import { Progress } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'
import { SlotCard } from './today/SlotCard'

export function SessionDetailScreen({ sessionId }: { sessionId: string }) {
  const database = useStore((state) => state.database)
  const putSession = useStore((state) => state.putSession)
  const deleteSession = useStore((state) => state.deleteSession)
  const back = useNavigation((state) => state.back)
  const pushSheet = useNavigation((state) => state.pushSheet)
  const today = useToday()

  const [menuSetId, setMenuSetId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [addToSlot, setAddToSlot] = useState<number | null>(null)

  const session = database.sessions.find((s) => s.id === sessionId)
  if (!session) {
    back()
    return null
  }

  const save = (next: Session) => void putSession(next)
  const progress = sessionProgress(session)
  const slots = slotNumbers(session)
  const menuSet = menuSetId ? session.sets.find((s) => s.id === menuSetId) : null

  const appendSet = (slot: number, exerciseId: string) => {
    const exercise = database.exercises.find((e) => e.id === exerciseId)
    const position = session.sets.filter((s) => s.slot === slot).length
    save(
      addSet(session, {
        id: newId('set'),
        slot,
        position,
        exerciseId,
        plannedExerciseId: null,
        exerciseName: exercise?.name ?? exerciseId,
        variant: exercise?.variant ?? '',
        targetReps: '',
        technique: '',
        reps: null,
        skipped: false,
        note: '',
        optional: false,
      }),
    )
    setAddToSlot(null)
  }

  return (
    <Screen
      id={`session-${sessionId}`}
      title={session.workoutName}
      subtitle={capitalize(formatShort(session.date))}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.actions.back}
        </NavButton>
      }
      right={
        <NavButton
          onClick={() => pushSheet({ name: 'sessionNote', sessionId })}
          label={S.today.sessionNote}
        >
          <Icon name="note" size={20} />
        </NavButton>
      }
      footer={
        <div className="btn-bar">
          <button
            type="button"
            className={session.status === 'draft' ? 'btn btn--filled btn--full' : 'btn btn--grey btn--full'}
            onClick={() =>
              save({ ...session, status: session.status === 'draft' ? 'closed' : 'draft' })
            }
          >
            {session.status === 'draft' ? S.actions.finish : S.actions.reopen}
          </button>
        </div>
      }
    >
      <Section tight>
        <div className="today-progress">
          <div className="today-progress__line">
            <span className="headline num">{S.today.progress(progress.done, progress.total)}</span>
            {session.status === 'draft' ? (
              <span className="badge badge--accent">{S.history.draft}</span>
            ) : null}
          </div>
          <Progress
            value={progress.done}
            max={progress.total}
            label={S.today.progress(progress.done, progress.total)}
          />
        </div>
      </Section>

      <Section tight>
        <List>
          <div className="list__row">
            <span className="list__main">
              <span className="list__title">{S.history.changeDate}</span>
            </span>
            <input
              className="field num"
              style={{ flex: 'none', textAlign: 'right' }}
              type="date"
              value={session.date}
              max={today}
              aria-label={S.history.changeDate}
              onChange={(event) => {
                const next = event.target.value
                if (isValidDate(next) && next <= today) save({ ...session, date: next })
              }}
            />
          </div>
        </List>
      </Section>

      {slots.length === 0 ? (
        <Section>
          <List>
            <Row title={S.history.noSets} />
            <Row title={S.history.addSet} centered onClick={() => setAddToSlot(1)} />
          </List>
        </Section>
      ) : null}

      <div className="slots">
        {slots.map((slot) => (
          <div key={slot}>
            <SlotCard
              session={session}
              allSessions={database.sessions}
              exercises={database.exercises}
              slot={slot}
              active={false}
              onReps={(setId, reps) => save(updateSet(session, setId, { reps, skipped: false }))}
              onSetMenu={setMenuSetId}
              onClose={() => save(skipSlot(session, slot))}
            />
            <button
              type="button"
              className="btn btn--plain"
              style={{ minHeight: 36, paddingLeft: 'var(--sp-4)' }}
              onClick={() => setAddToSlot(slot)}
            >
              {S.history.addSet}
            </button>
          </div>
        ))}
      </div>

      <Section>
        <List>
          <Row
            title={S.history.deleteSession}
            centered
            destructive
            onClick={() => setConfirmDelete(true)}
          />
        </List>
      </Section>

      {menuSet ? (
        <ActionSheet
          message={menuSet.exerciseName}
          onCancel={() => setMenuSetId(null)}
          actions={[
            {
              label: S.actions.edit,
              onClick: () => {
                setMenuSetId(null)
                pushSheet({ name: 'editSet', sessionId, setId: menuSet.id })
              },
            },
            {
              label: S.actions.replace,
              onClick: () => {
                setMenuSetId(null)
                pushSheet({ name: 'replaceExercise', sessionId, setId: menuSet.id })
              },
            },
            {
              label: menuSet.skipped ? S.actions.unskip : S.actions.skip,
              onClick: () => {
                save(
                  updateSet(session, menuSet.id, {
                    skipped: !menuSet.skipped,
                    reps: menuSet.skipped ? menuSet.reps : null,
                  }),
                )
                setMenuSetId(null)
              },
            },
          ]}
        />
      ) : null}

      {addToSlot !== null ? (
        <ActionSheet
          message={S.history.addSet}
          onCancel={() => setAddToSlot(null)}
          actions={database.exercises
            .filter((exercise) => !exercise.archived)
            .map((exercise) => ({
              label: exercise.name,
              onClick: () => appendSet(addToSlot, exercise.id),
            }))}
        />
      ) : null}

      {confirmDelete ? (
        <ActionSheet
          message={S.history.deleteConfirm(formatDayMonth(session.date))}
          onCancel={() => setConfirmDelete(false)}
          actions={[
            {
              label: S.actions.delete,
              destructive: true,
              onClick: () => {
                void deleteSession(session.id)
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
