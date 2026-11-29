/* ==========================================================================
   Il volume. Un solo calcolo: cambia solo da dove arrivano le serie.
   - PREVISTO: le serie del piano, su una finestra lunga quanto il ciclo.
   - REGISTRATO: le serie fatte, sulla finestra scelta.
   Il risultato e' sempre normalizzato a settimana: serie / giorni * 7.
   ========================================================================== */

import { MUSCLE_ORDER } from './muscles'
import type {
  Exercise,
  IndirectCounting,
  MuscleId,
  Session,
  Workout,
} from './types'

const DAYS_PER_WEEK = 7

/** Una serie da contare. `reps` null se non registrata. */
export interface CountedSet {
  exerciseId: string
  /** Istantanea del nome, per le serie storiche. */
  exerciseName?: string
  reps: number | null
}

export interface VolumeOptions {
  indirectCounting: IndirectCounting
  /** Giorni della finestra: serve per normalizzare a settimana. */
  days: number
}

export interface Contribution {
  exerciseId: string
  name: string
  /** Peso dell'esercizio su questo muscolo: 1 o 0.5. */
  weight: number
  /** Serie grezze nella finestra. */
  rawSets: number
  /** Serie pesate e normalizzate a settimana. */
  sets: number
  /** Ripetizioni pesate e normalizzate a settimana. */
  reps: number
}

export interface MuscleVolume {
  muscleId: MuscleId
  /** Serie pesate, normalizzate a settimana. Puo' avere decimali. */
  sets: number
  /** Ripetizioni pesate, normalizzate a settimana. */
  reps: number
  /** Serie pesate nella finestra, senza normalizzare. */
  rawSets: number
  rawReps: number
  contributions: Contribution[]
}

export type VolumeByMuscle = Record<MuscleId, MuscleVolume>

function emptyVolume(muscleId: MuscleId): MuscleVolume {
  return { muscleId, sets: 0, reps: 0, rawSets: 0, rawReps: 0, contributions: [] }
}

function countsAsSet(weight: number, counting: IndirectCounting): boolean {
  if (weight <= 0) return false
  if (counting === 'none' && weight < 1) return false
  return true
}

/**
 * Il calcolo. Non sa da dove vengono le serie: previsto e registrato
 * passano entrambi da qui.
 */
export function volumeByMuscle(
  sets: CountedSet[],
  exercises: Exercise[],
  options: VolumeOptions,
): VolumeByMuscle {
  const byId = new Map(exercises.map((e) => [e.id, e]))
  const factor = options.days > 0 ? DAYS_PER_WEEK / options.days : 0

  const result = {} as VolumeByMuscle
  for (const id of MUSCLE_ORDER) result[id] = emptyVolume(id)

  // Accumulatori per esercizio, per muscolo.
  const perMuscle = new Map<MuscleId, Map<string, Contribution>>()

  for (const entry of sets) {
    const exercise = byId.get(entry.exerciseId)
    if (!exercise) continue
    const name = entry.exerciseName ?? exercise.name
    const reps = entry.reps ?? 0

    for (const id of MUSCLE_ORDER) {
      const weight = exercise.weights[id] ?? 0
      if (!countsAsSet(weight, options.indirectCounting)) continue

      const target = result[id]
      target.rawSets += weight
      target.rawReps += weight * reps

      let map = perMuscle.get(id)
      if (!map) {
        map = new Map()
        perMuscle.set(id, map)
      }
      const existing = map.get(exercise.id)
      if (existing) {
        existing.rawSets += weight
        existing.reps += weight * reps
      } else {
        map.set(exercise.id, {
          exerciseId: exercise.id,
          name,
          weight,
          rawSets: weight,
          sets: 0,
          reps: weight * reps,
        })
      }
    }
  }

  for (const id of MUSCLE_ORDER) {
    const target = result[id]
    target.sets = target.rawSets * factor
    target.reps = target.rawReps * factor
    const map = perMuscle.get(id)
    if (!map) continue
    target.contributions = [...map.values()]
      .map((c) => ({ ...c, sets: c.rawSets * factor, reps: c.reps * factor }))
      .sort((a, b) => b.sets - a.sets || a.name.localeCompare(b.name, 'it'))
  }

  return result
}

/* --- Sorgente: il piano -------------------------------------------------- */

export interface PlannedOptions {
  includeOptional: boolean
}

/**
 * Le serie previste da un insieme di workout ripetuti N volte.
 * Serve sia al ciclo attivo sia al Calcolatore (dove N e' simulato).
 */
export function plannedSets(
  workouts: Workout[],
  countsPerCycle: Record<string, number>,
  options: PlannedOptions,
): CountedSet[] {
  const sets: CountedSet[] = []
  for (const workout of workouts) {
    const times = countsPerCycle[workout.id] ?? 0
    if (times <= 0) continue
    for (const slot of workout.slots) {
      if (slot.optional && !options.includeOptional) continue
      for (const entry of slot.entries) {
        for (let i = 0; i < times; i += 1) {
          sets.push({ exerciseId: entry.exerciseId, reps: null })
        }
      }
    }
  }
  return sets
}

/** Serie previste da un singolo workout, una volta. */
export function plannedSetsForWorkout(workout: Workout, options: PlannedOptions): CountedSet[] {
  return plannedSets([workout], { [workout.id]: 1 }, options)
}

/* --- Sorgente: lo storico ------------------------------------------------ */

/** Conta solo le serie davvero registrate: niente saltate, niente vuote. */
export function loggedSets(sessions: Session[]): CountedSet[] {
  const sets: CountedSet[] = []
  for (const session of sessions) {
    for (const set of session.sets) {
      if (set.skipped || set.reps === null) continue
      sets.push({
        exerciseId: set.exerciseId,
        exerciseName: set.exerciseName,
        reps: set.reps,
      })
    }
  }
  return sets
}

/* --- Somme di comodo ----------------------------------------------------- */

export function totalRawSets(volume: VolumeByMuscle): number {
  return MUSCLE_ORDER.reduce((sum, id) => sum + volume[id].rawSets, 0)
}
