/* Uno slot = una card. Lo slot attivo e' in evidenza e si porta in vista. */

import { S } from '@/strings.it'
import { isResolved, setsOfSlot } from '@/domain/sessions'
import type { Exercise, Session } from '@/domain/types'
import { Icon } from '@/ui/components/Icon'
import { useScrollIntoView } from '@/ui/hooks'
import { SetRow } from './SetRow'

interface SlotCardProps {
  session: Session
  allSessions: Session[]
  exercises: Exercise[]
  slot: number
  active: boolean
  readOnly?: boolean
  onReps: (setId: string, reps: number | null) => void
  onSetMenu: (setId: string) => void
  /** Chiude lo slot: le righe rimaste vuote risultano saltate. */
  onClose: () => void
}

export function SlotCard({
  session,
  allSessions,
  exercises,
  slot,
  active,
  readOnly,
  onReps,
  onSetMenu,
  onClose,
}: SlotCardProps) {
  const sets = setsOfSlot(session, slot)
  const optional = sets.some((s) => s.optional)
  const complete = sets.length > 0 && sets.every(isResolved)
  const anyRecorded = sets.some((s) => !s.skipped && s.reps !== null)
  const ref = useScrollIntoView<HTMLElement>(active)

  return (
    <section
      ref={ref}
      className={`slot${active ? ' slot--active' : ''}${complete ? ' slot--done' : ''}`}
      aria-label={optional ? S.today.finalRound : S.today.slot(slot)}
    >
      <header className="slot__head">
        <span className="slot__title">{optional ? S.today.finalRound : S.today.slot(slot)}</span>
        {complete ? (
          <span className="slot__check" aria-label={S.today.slotDone}>
            <Icon name="checkCircle" size={20} strokeWidth={1.8} />
          </span>
        ) : readOnly ? null : (
          <button
            type="button"
            className={anyRecorded ? 'chip chip--accent chip--tap' : 'btn btn--plain'}
            onClick={onClose}
          >
            {anyRecorded ? S.today.slotDone : S.actions.skip}
          </button>
        )}
      </header>

      <div className="slot__sets">
        {sets.map((set) => (
          <SetRow
            key={set.id}
            set={set}
            session={session}
            allSessions={allSessions}
            plannedName={
              exercises.find((e) => e.id === set.plannedExerciseId)?.name ?? set.plannedExerciseId ?? undefined
            }
            readOnly={readOnly}
            onReps={(reps) => onReps(set.id, reps)}
            onLongPress={() => onSetMenu(set.id)}
          />
        ))}
      </div>
    </section>
  )
}
