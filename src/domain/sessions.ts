/* ==========================================================================
   Sedute: come nascono dal piano, come si misura il loro avanzamento,
   e come si trova il riferimento "ultima volta".
   ========================================================================== */

import type { Database, Exercise, LocalDate, Session, SetEntry, Workout } from './types'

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
        targetReps: entry.targetReps,
        technique: entry.technique,
        reps: null,
        weight: null,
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

/**
 * Una serie registrata e' una serie fatta. Zero ripetizioni vuol dire non
 * fatta: non conta nel contatore, non entra nel volume, non diventa il
 * riferimento "ultima volta".
 */
/**
 * Una seduta nuova dal piano, coi chili dell'ultima volta gia' dentro: la
 * banda elastica di un esercizio e' sempre la stessa, le ripetizioni no.
 */
export function newSessionFor(
  database: Pick<Database, 'exercises' | 'sessions'>,
  workout: Workout,
  date: LocalDate,
  now?: number,
): Session {
  const session = createSessionFromWorkout(workout, database.exercises, date, now)
  return withRememberedWeights(session, database.sessions)
}

export function isRecorded(set: SetEntry): boolean {
  return !set.skipped && set.reps !== null && set.reps > 0
}

/**
 * Se la serie entra nel totale da fare. Quelle del piano ci sono sempre, anche
 * vuote: sono quello che c'e' in programma. Quelle aggiunte durante la seduta
 * contano solo quando hanno delle ripetizioni dentro, cosi' una aggiunta per
 * sbaglio e lasciata vuota e' come se non ci fosse: non c'e' da cancellarla.
 */
export function isCounted(set: SetEntry): boolean {
  return set.plannedExerciseId !== null || isRecorded(set)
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
  let total = 0
  let mainDone = 0
  let mainTotal = 0
  let optionalDone = 0
  let optionalTotal = 0

  for (const set of session.sets) {
    if (!isCounted(set)) continue
    const recorded = isRecorded(set)
    total += 1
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
    total,
    mainDone,
    mainTotal,
    optionalDone,
    optionalTotal,
  }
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
 *
 * I chili fanno parte della domanda, non sono un dettaglio: dieci ripetizioni
 * a corpo libero e dieci con dieci chili sullo zaino non sono lo stesso
 * numero, e confrontarle non dice niente. Passando `weight` si cerca l'ultima
 * volta CON QUEI chili, dove "niente chili" (`null`) e' un valore come gli
 * altri. Omettendolo i chili non contano, ed e' il vecchio comportamento.
 *
 * Se la serie di oggi e' allo slot 3, fra quelle che restano cerca prima lo
 * slot 3 della volta precedente: in un superset ripetuto piu' volte e' il
 * confronto giusto.
 */
export function lastTimeFor(
  sessions: Session[],
  exerciseId: string,
  options: {
    excludeSessionId?: string
    slot?: number
    before?: LocalDate
    /** I chili da cercare; `null` e' "senza chili". Omesso: qualunque peso. */
    weight?: number | null
  } = {},
): LastTime | null {
  const matches = (set: SetEntry): boolean =>
    set.exerciseId === exerciseId &&
    isRecorded(set) &&
    (options.weight === undefined || set.weight === options.weight)

  const candidates = sortSessions(
    sessions.filter((s) => {
      if (s.id === options.excludeSessionId) return false
      if (options.before && s.date > options.before) return false
      return s.sets.some(matches)
    }),
  ).reverse()

  const session = candidates[0]
  if (!session) return null

  const recorded = session.sets.filter(matches)
  const sameSlot = options.slot === undefined
    ? undefined
    : recorded.find((s) => s.slot === options.slot)
  const chosen = sameSlot ?? recorded[recorded.length - 1]
  if (!chosen || chosen.reps === null) return null

  return { reps: chosen.reps, date: session.date, variant: chosen.variant }
}

/**
 * I chili dell'ultima volta per un esercizio: quello che si e' scritto nel
 * campo, l'ultima volta che c'era qualcosa scritto. Non serve che la serie
 * sia stata fatta: la banda elastica usata e' quella comunque.
 */
export function lastWeightFor(
  sessions: Session[],
  exerciseId: string,
  options: { excludeSessionId?: string; before?: LocalDate } = {},
): number | null {
  const candidates = sortSessions(
    sessions.filter((s) => {
      if (s.id === options.excludeSessionId) return false
      if (options.before && s.date > options.before) return false
      return true
    }),
  ).reverse()

  for (const session of candidates) {
    const withWeight = session.sets.filter(
      (set) => set.exerciseId === exerciseId && set.weight !== null,
    )
    const chosen = withWeight[withWeight.length - 1]
    if (chosen && chosen.weight !== null) return chosen.weight
  }
  return null
}

/**
 * Riempie i chili rimasti vuoti con quelli dell'ultima volta. Si usa quando
 * una seduta nasce: dopo, quel campo e' roba di chi si allena e non si tocca
 * piu' da sole.
 */
export function withRememberedWeights(session: Session, sessions: Session[]): Session {
  return {
    ...session,
    sets: session.sets.map((set) =>
      set.weight !== null
        ? set
        : {
            ...set,
            weight: lastWeightFor(sessions, set.exerciseId, {
              excludeSessionId: session.id,
              before: session.date,
            }),
          },
    ),
  }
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

/** Uno slot fatto solo di serie fuori dal piano: roba aggiunta durante la seduta. */
export function isExtraSlot(session: Session, slot: number): boolean {
  const sets = setsOfSlot(session, slot)
  return sets.length > 0 && sets.every((s) => s.plannedExerciseId === null)
}

/**
 * Lo slot dove finiscono gli esercizi aggiunti durante la seduta: dopo quelli
 * del piano, cosi' restano in fondo e non si mescolano. Sono tutti li' dentro:
 * il secondo esercizio aggiunto si mette in fila sotto al primo.
 */
export function extraSlotNumber(session: Session): number {
  const slots = slotNumbers(session)
  const last = slots[slots.length - 1]
  if (last !== undefined && isExtraSlot(session, last)) return last
  return (last ?? 0) + 1
}

/**
 * Una serie non prevista dal piano: plannedExerciseId resta vuoto, ed e' questo
 * a distinguerla da quelle che il piano aveva messo li'.
 */
export function newSetFor(
  session: Session,
  slot: number,
  exercise: Pick<Exercise, 'id' | 'name' | 'variant'>,
  weight: number | null = null,
): SetEntry {
  return {
    id: newId('set'),
    slot,
    position: session.sets.filter((s) => s.slot === slot).length,
    exerciseId: exercise.id,
    plannedExerciseId: null,
    exerciseName: exercise.name,
    variant: exercise.variant,
    targetReps: '',
    technique: '',
    reps: null,
    weight,
    skipped: false,
    note: '',
    optional: false,
  }
}

/** Aggiunge un esercizio alla seduta, in fondo, pronto da riempire. */
export function addExercise(
  session: Session,
  exercise: Pick<Exercise, 'id' | 'name' | 'variant'>,
  weight: number | null = null,
): Session {
  return addSet(session, newSetFor(session, extraSlotNumber(session), exercise, weight))
}

export function addSet(session: Session, set: SetEntry): Session {
  return { ...session, sets: [...session.sets, set] }
}

export function removeSet(session: Session, setId: string): Session {
  return { ...session, sets: session.sets.filter((set) => set.id !== setId) }
}

/** L'ultima seduta di una certa data: quella a cui si riferisce "Oggi". */
export function sessionOfDay(sessions: Session[], date: LocalDate): Session | null {
  const sameDay = sessions.filter((s) => s.date === date)
  if (sameDay.length === 0) return null
  return sameDay.reduce((latest, s) => (s.createdAt > latest.createdAt ? s : latest))
}
