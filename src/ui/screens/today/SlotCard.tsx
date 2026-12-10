/* Uno slot = una card. Nessuna evidenza, nessuna spunta, nessuno scorrimento
   automatico: le card restano tutte aperte e si riempiono quando capita. */

import { S } from '@/strings.it'
import { isExtraSlot, setsOfSlot } from '@/domain/sessions'
import type { Exercise, Session } from '@/domain/types'
import { SetRow } from './SetRow'

interface SlotCardProps {
  session: Session
  allSessions: Session[]
  exercises: Exercise[]
  slot: number
  onReps: (setId: string, reps: number | null) => void
  onWeight: (setId: string, weight: number | null) => void
  onSetMenu: (setId: string) => void
}

export function SlotCard({
  session,
  allSessions,
  exercises,
  slot,
  onReps,
  onWeight,
  onSetMenu,
}: SlotCardProps) {
  const sets = setsOfSlot(session, slot)
  const optional = sets.some((s) => s.optional)
  const extra = isExtraSlot(session, slot)
  const title = optional ? S.today.finalRound : extra ? S.today.extraSlot : S.today.slot(slot)

  return (
    <section className="slot" aria-label={title}>
      <header className="slot__head">
        <span className="slot__title">{title}</span>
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
            onReps={(reps) => onReps(set.id, reps)}
            onWeight={(weight) => onWeight(set.id, weight)}
            onLongPress={() => onSetMenu(set.id)}
          />
        ))}
      </div>
    </section>
  )
}
