/* ==========================================================================
   Piano di partenza. Si applica al primo avvio: da quel momento libreria,
   workout e ciclo sono dati come tutti gli altri.
   La libreria sta in exercises.ts, le versioni del piano in plans.ts.
   ========================================================================== */

import { SEED_EXERCISES } from './exercises'
import { CURRENT_PLAN, CURRENT_PLAN_VERSION, copyWorkouts } from './plans'
import { DEFAULT_MUSCLES } from './muscles'
import { today } from './date'
import type { Cycle, Database, LocalDate, Workout } from './types'

export const SCHEMA_VERSION = 2

export const DEFAULT_SETTINGS = {
  appearance: 'auto',
  indirectCounting: 'half',
  includeOptional: true,
  lastBackupAt: null,
} as const

export { SEED_EXERCISES }
export { CURRENT_PLAN_VERSION }

export const SEED_WORKOUTS: Workout[] = CURRENT_PLAN.workouts

export function seedCycle(startDate: LocalDate): Cycle {
  return { startDate, days: CURRENT_PLAN.cycleDays.map((day) => ({ ...day })) }
}

/** Il database del primo avvio. */
export function seedDatabase(startDate: LocalDate = today()): Database {
  return {
    schemaVersion: SCHEMA_VERSION,
    planVersion: CURRENT_PLAN_VERSION,
    muscles: DEFAULT_MUSCLES.map((m) => ({ ...m })),
    exercises: SEED_EXERCISES.map((e) => ({ ...e, weights: { ...e.weights } })),
    workouts: copyWorkouts(SEED_WORKOUTS),
    cycle: seedCycle(startDate),
    settings: { ...DEFAULT_SETTINGS },
    sessions: [],
  }
}
