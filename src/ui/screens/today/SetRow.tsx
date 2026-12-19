/* Una riga = una serie: i chili sopra, le ripetizioni sotto. Il campo dei
   chili c'e' sempre, anche vuoto, perche' lo stepper non si muova.

   L'"ultima volta" e il bottone che la copia guardano l'esercizio E i chili
   scritti nel campo: a pesi diversi sono numeri diversi, e confrontarli
   sarebbe un confronto finto. */

import { useMemo } from 'react'
import { S } from '@/strings.it'
import { lastTimeFor } from '@/domain/sessions'
import type { Session, SetEntry } from '@/domain/types'
import { Stepper, WeightField } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'
import { useLongPress } from '@/ui/hooks'

const POSITIONS = ['a', 'b', 'c', 'd', 'e', 'f']

interface SetRowProps {
  set: SetEntry
  session: Session
  allSessions: Session[]
  plannedName?: string
  onReps: (reps: number | null) => void
  onWeight: (weight: number | null) => void
  onLongPress: () => void
}

export function SetRow({
  set,
  session,
  allSessions,
  plannedName,
  onReps,
  onWeight,
  onLongPress,
}: SetRowProps) {
  const longPress = useLongPress(onLongPress)

  // L'ultima volta con QUESTI chili: cambiando il peso nel campo qui accanto,
  // il riferimento cambia con lui.
  const last = useMemo(
    () =>
      lastTimeFor(allSessions, set.exerciseId, {
        excludeSessionId: session.id,
        slot: set.slot,
        before: session.date,
        weight: set.weight,
      }),
    [allSessions, set.exerciseId, set.slot, set.weight, session.id, session.date],
  )

  // Se con questi chili non c'e' niente, "prima volta" da solo mentirebbe su
  // un esercizio fatto cento volte con un altro peso: sono due cose diverse.
  const everDone = useMemo(
    () =>
      last !== null ||
      lastTimeFor(allSessions, set.exerciseId, {
        excludeSessionId: session.id,
        before: session.date,
      }) !== null,
    [last, allSessions, set.exerciseId, session.id, session.date],
  )

  const position = POSITIONS[set.position] ?? String(set.position + 1)
  const substituted = set.plannedExerciseId !== null && set.plannedExerciseId !== set.exerciseId

  return (
    <div className={`set-row${set.skipped ? ' set-row--skipped' : ''}`} {...longPress}>
      <div className="set-row__main">
        <div className="set-row__head">
          <span className="set-row__pos num" aria-hidden="true">
            {position}
          </span>
          <span className="set-row__name">{set.exerciseName}</span>
        </div>
        <div className="set-row__meta">
          {set.variant ? <span className="set-row__variant">{set.variant}</span> : null}
          {set.targetReps ? (
            <span className="set-row__target num">{S.today.targetReps(set.targetReps)}</span>
          ) : null}
          {set.technique ? <span className="badge">{set.technique}</span> : null}
          {substituted && plannedName ? (
            <span className="badge">
              <Icon name="swap" size={12} strokeWidth={2} />
              {S.today.substituted(plannedName)}
            </span>
          ) : null}
          {set.skipped ? (
            <span className="badge">{S.today.skipped}</span>
          ) : last ? (
            <span className="set-row__last num">{S.today.lastTime(last.reps)}</span>
          ) : (
            <span className="set-row__last">
              {everDone ? S.today.noLastTimeHere : S.today.noLastTime}
            </span>
          )}
          {set.note ? (
            <span className="badge">
              <Icon name="note" size={12} strokeWidth={2} />
              {set.note}
            </span>
          ) : null}
        </div>
      </div>

      {set.skipped ? (
        <span className="set-row__controls">
          <span className="chip">—</span>
        </span>
      ) : (
        <div className="set-row__controls">
          <div className="set-row__aside">
            {last && set.reps === null ? (
              <button
                type="button"
                className="chip chip--accent chip--tap num"
                onClick={() => onReps(last.reps)}
                aria-label={`${set.exerciseName}: copia ${last.reps}`}
              >
                {S.today.copyLast(last.reps)}
              </button>
            ) : null}
            <WeightField
              value={set.weight}
              onChange={onWeight}
              label={`${set.exerciseName}, ${S.today.weight}`}
              unit={S.today.weightUnit}
            />
          </div>
          <Stepper
            value={set.reps}
            onChange={onReps}
            label={`${set.exerciseName}, ${S.today.reps}`}
            max={999}
          />
        </div>
      )}
    </div>
  )
}
