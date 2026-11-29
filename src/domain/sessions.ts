/* ==========================================================================
   Sedute: come nascono dal piano, come si misura il loro avanzamento,
   e come si trova il riferimento "ultima volta".
   ========================================================================== */

import type { Exercise, LocalDate, Session, SetEntry, Workout } from './types'

export function newId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10)
  return `${prefix}_${Date.now().toString(36)}${random}`
}

/** Una seduta vuota costruita sul piano del workout. */
export function createSessionFromWorkout(
  workout: Workout,
  exercises: Exercise[],
  date: LocalDate,
  now: number = Date.now(),
): Session {
  const byId = new Map(exercises.map((e) => [e.id, e]))
  const sets: SetEntry[] = []

  for (const slot of workout.slots) {
    slot.entries.forEach((entry, position) => {
      const exercise = byId.get(entry.exerciseId)
      sets.push({
        id: newId('set'),
        slot: slot.number,
        position,
        exerciseId: entry.exerciseId,
        plannedExerciseId: entry.exerciseId,
        exerciseName: exercise?.name ?? entry.exerciseId,
        variant: exercise?.variant ?? '',
        reps: null,
        skipped: false,
        note: '',
        optional: slot.optional,
      })
    })
  }

  return {
    id: newId('ses'),
    date,
    workoutId: workout.id,
    workoutName: workout.name,
    status: 'draft',
    note: '',
    discomfort: [],
    sets,
    createdAt: now,
    updatedAt: now,
  }
}

/** Una seduta senza piano, da riempire a mano. */
export function createEmptySession(date: LocalDate, now: number = Date.now()): Session {
  return {
    id: newId('ses'),
    date,
    workoutId: null,
    workoutName: 'Allenamento libero',
    status: 'draft',
    note: '',
    discomfort: [],
    sets: [],
    createdAt: now,
    updatedAt: now,
  }
}

export function isRecorded(set: SetEntry): boolean {
  return !set.skipped && set.reps !== null
}

/** Una serie e' "chiusa" se e' registrata oppure saltata di proposito. */
export function isResolved(set: SetEntry): boolean {
  return set.skipped || set.reps !== null
}

export interface Progress {
  done: number
  total: number
  /** Solo slot non opzionali. */
  mainDone: number
  mainTotal: number
  optionalDone: number
  optionalTotal: number
}

export function sessionProgress(session: Session): Progress {
  let done = 0
  let mainDone = 0
  let mainTotal = 0
  let optionalDone = 0
  let optionalTotal = 0

  for (const set of session.sets) {
    const recorded = isRecorded(set)
    if (recorded) done += 1
    if (set.optional) {
      optionalTotal += 1
      if (recorded) optionalDone += 1
    } else {
      mainTotal += 1
      if (recorded) mainDone += 1
    }
  }

  return {
    done,
    total: session.sets.length,
    mainDone,
    mainTotal,
    optionalDone,
    optionalTotal,
  }
}

/** Il primo slot con una serie ancora da chiudere. */
export function activeSlot(session: Session): number | null {
  const slots = [...new Set(session.sets.map((s) => s.slot))].sort((a, b) => a - b)
  for (const slot of slots) {
    const sets = session.sets.filter((s) => s.slot === slot)
    if (sets.some((s) => !isResolved(s))) return slot
  }
  return null
}

export function slotNumbers(session: Session): number[] {
  return [...new Set(session.sets.map((s) => s.slot))].sort((a, b) => a - b)
}

export function setsOfSlot(session: Session, slot: number): SetEntry[] {
  return session.sets.filter((s) => s.slot === slot).sort((a, b) => a.position - b.position)
}

/** Ordine cronologico: prima la data, poi l'ordine di creazione. */
export function sortSessions(sessions: Session[]): Session[] {
  return [...sessions].sort((a, b) => a.date.localeCompare(b.date) || a.createdAt - b.createdAt)
}

export function sessionsInWindow(
  sessions: Session[],
  from: LocalDate,
  to: LocalDate,
): Session[] {
  return sessions.filter((s) => s.date >= from && s.date <= to)
}

export function firstSessionDate(sessions: Session[]): LocalDate | null {
  let first: LocalDate | null = null
  for (const s of sessions) {
    if (first === null || s.date < first) first = s.date
  }
  return first
}

export interface LastTime {
  reps: number
  date: LocalDate
  variant: string
}

/**
 * Il riferimento "ultima volta" per un esercizio.
 * Se la serie di oggi e' allo slot 3, cerca prima lo slot 3 della volta
 * precedente: in un superset ripetuto piu' volte e' il confronto giusto.
 */
export function lastTimeFor(
  sessions: Session[],
  exerciseId: string,
  options: { excludeSessionId?: string; slot?: number; before?: LocalDate } = {},
): LastTime | null {
  const candidates = sortSessions(
    sessions.filter((s) => {
      if (s.id === options.excludeSessionId) return false
      if (options.before && s.date > options.before) return false
      return s.sets.some((set) => set.exerciseId === exerciseId && isRecorded(set))
    }),
  ).reverse()

  const session = candidates[0]
  if (!session) return null

  const recorded = session.sets.filter((s) => s.exerciseId === exerciseId && isRecorded(s))
  const sameSlot = options.slot === undefined
    ? undefined
    : recorded.find((s) => s.slot === options.slot)
  const chosen = sameSlot ?? recorded[recorded.length - 1]
  if (!chosen || chosen.reps === null) return null

  return { reps: chosen.reps, date: session.date, variant: chosen.variant }
}

/* --- Modifiche immutabili di una seduta ---------------------------------- */

export function updateSet(
  session: Session,
  setId: string,
  patch: Partial<SetEntry>,
): Session {
  return {
    ...session,
    sets: session.sets.map((set) => (set.id === setId ? { ...set, ...patch } : set)),
  }
}

export function addSet(session: Session, set: SetEntry): Session {
  return { ...session, sets: [...session.sets, set] }
}

export function removeSet(session: Session, setId: string): Session {
  return { ...session, sets: session.sets.filter((set) => set.id !== setId) }
}

/** Salta tutte le serie non ancora registrate di uno slot. */
export function skipSlot(session: Session, slot: number): Session {
  return {
    ...session,
    sets: session.sets.map((set) =>
      set.slot === slot && set.reps === null ? { ...set, skipped: true } : set,
    ),
  }
}

/** L'ultima seduta di una certa data: quella a cui si riferisce "Oggi". */
export function sessionOfDay(sessions: Session[], date: LocalDate): Session | null {
  const sameDay = sessions.filter((s) => s.date === date)
  if (sameDay.length === 0) return null
  return sameDay.reduce((latest, s) => (s.createdAt > latest.createdAt ? s : latest))
}
