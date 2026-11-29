/* ==========================================================================
   Lo stato dell'app. Tiene in memoria l'archivio intero e scrive su
   IndexedDB solo il pezzo che cambia.
   ========================================================================== */

import { create } from 'zustand'
import { DEMO_DB_NAME, IdbRepository, REAL_DB_NAME, requestPersistentStorage } from '@/data/idb'
import { demoDatabase, isDemoRequested } from '@/data/demo'
import { mergeDatabases } from '@/data/schema'
import { DEFAULT_MUSCLES } from '@/domain/muscles'
import { seedDatabase } from '@/domain/seed'
import { today } from '@/domain/date'
import { newId } from '@/domain/sessions'
import type { Repository } from '@/data/repository'
import type {
  Cycle,
  Database,
  Exercise,
  Muscle,
  Session,
  Settings,
  Workout,
} from '@/domain/types'

export interface AppState {
  ready: boolean
  demo: boolean
  persisted: boolean
  database: Database
  /** Avvisi dell'ultimo caricamento o import: si mostrano, non si nascondono. */
  warnings: string[]

  init: (search?: string) => Promise<void>
  dismissWarnings: () => void

  updateSettings: (patch: Partial<Settings>) => Promise<void>
  updateMuscle: (muscle: Muscle) => Promise<void>
  restoreMuscles: () => Promise<void>

  upsertExercise: (exercise: Exercise) => Promise<void>
  setExerciseArchived: (id: string, archived: boolean) => Promise<void>
  deleteExercise: (id: string) => Promise<void>

  setWorkouts: (workouts: Workout[]) => Promise<void>
  upsertWorkout: (workout: Workout) => Promise<void>
  deleteWorkout: (id: string) => Promise<void>
  duplicateWorkout: (id: string) => Promise<string | null>

  setCycle: (cycle: Cycle) => Promise<void>
  restorePlan: () => Promise<void>

  putSession: (session: Session) => Promise<void>
  deleteSession: (id: string) => Promise<void>

  importDatabase: (incoming: Database, mode: 'merge' | 'replace') => Promise<void>
  clearAll: () => Promise<void>
}

let repository: Repository = new IdbRepository(REAL_DB_NAME)

export const useStore = create<AppState>((set, get) => ({
  ready: false,
  demo: false,
  persisted: false,
  database: seedDatabase(today()),
  warnings: [],

  async init(search = window.location.search) {
    const demo = isDemoRequested(search)
    repository = new IdbRepository(demo ? DEMO_DB_NAME : REAL_DB_NAME)

    if (demo) {
      const database = demoDatabase(today())
      await repository.replaceAll(database)
      set({ ready: true, demo: true, database, warnings: [] })
      return
    }

    const persisted = await requestPersistentStorage()
    const { database, warnings } = await repository.load()
    set({ ready: true, demo: false, persisted, database, warnings })
  },

  dismissWarnings() {
    set({ warnings: [] })
  },

  async updateSettings(patch) {
    const settings = { ...get().database.settings, ...patch }
    set((state) => ({ database: { ...state.database, settings } }))
    await repository.saveSettings(settings)
  },

  async updateMuscle(muscle) {
    const muscles = get().database.muscles.map((m) => (m.id === muscle.id ? muscle : m))
    set((state) => ({ database: { ...state.database, muscles } }))
    await repository.saveMuscles(muscles)
  },

  async restoreMuscles() {
    const muscles = DEFAULT_MUSCLES.map((m) => ({ ...m }))
    set((state) => ({ database: { ...state.database, muscles } }))
    await repository.saveMuscles(muscles)
  },

  async upsertExercise(exercise) {
    const current = get().database.exercises
    const exists = current.some((e) => e.id === exercise.id)
    const exercises = exists
      ? current.map((e) => (e.id === exercise.id ? exercise : e))
      : [...current, exercise]
    set((state) => ({ database: { ...state.database, exercises } }))
    await repository.saveExercises(exercises)
  },

  async setExerciseArchived(id, archived) {
    const exercises = get().database.exercises.map((e) =>
      e.id === id ? { ...e, archived } : e,
    )
    set((state) => ({ database: { ...state.database, exercises } }))
    await repository.saveExercises(exercises)
  },

  async deleteExercise(id) {
    const exercises = get().database.exercises.filter((e) => e.id !== id)
    set((state) => ({ database: { ...state.database, exercises } }))
    await repository.saveExercises(exercises)
  },

  async setWorkouts(workouts) {
    set((state) => ({ database: { ...state.database, workouts } }))
    await repository.saveWorkouts(workouts)
  },

  async upsertWorkout(workout) {
    const current = get().database.workouts
    const exists = current.some((w) => w.id === workout.id)
    const workouts = exists
      ? current.map((w) => (w.id === workout.id ? workout : w))
      : [...current, workout]
    await get().setWorkouts(workouts)
  },

  async deleteWorkout(id) {
    const { workouts, cycle } = get().database
    const nextWorkouts = workouts.filter((w) => w.id !== id)
    const nextCycle: Cycle = {
      ...cycle,
      days: cycle.days.map((day) =>
        day.kind === 'workout' && day.workoutId === id ? { kind: 'rest' as const } : day,
      ),
    }
    set((state) => ({
      database: { ...state.database, workouts: nextWorkouts, cycle: nextCycle },
    }))
    await repository.saveWorkouts(nextWorkouts)
    await repository.saveCycle(nextCycle)
  },

  async duplicateWorkout(id) {
    const source = get().database.workouts.find((w) => w.id === id)
    if (!source) return null
    const newWorkoutId = newId('wk')
    const copy: Workout = {
      ...source,
      id: newWorkoutId,
      name: `${source.name} (copia)`,
      slots: source.slots.map((slot) => ({
        ...slot,
        entries: slot.entries.map((entry) => ({ ...entry, id: newId('en') })),
      })),
    }
    await get().upsertWorkout(copy)
    return newWorkoutId
  },

  async setCycle(cycle) {
    set((state) => ({ database: { ...state.database, cycle } }))
    await repository.saveCycle(cycle)
  },

  async restorePlan() {
    const fresh = seedDatabase(get().database.cycle.startDate)
    const database: Database = {
      ...get().database,
      exercises: fresh.exercises,
      workouts: fresh.workouts,
      cycle: fresh.cycle,
    }
    set({ database })
    await repository.saveExercises(database.exercises)
    await repository.saveWorkouts(database.workouts)
    await repository.saveCycle(database.cycle)
  },

  async putSession(session) {
    const stamped = { ...session, updatedAt: Date.now() }
    const current = get().database.sessions
    const exists = current.some((s) => s.id === stamped.id)
    const sessions = exists
      ? current.map((s) => (s.id === stamped.id ? stamped : s))
      : [...current, stamped]
    set((state) => ({ database: { ...state.database, sessions } }))
    await repository.putSession(stamped)
  },

  async deleteSession(id) {
    const sessions = get().database.sessions.filter((s) => s.id !== id)
    set((state) => ({ database: { ...state.database, sessions } }))
    await repository.deleteSession(id)
  },

  async importDatabase(incoming, mode) {
    const database =
      mode === 'replace' ? incoming : mergeDatabases(get().database, incoming)
    set({ database })
    await repository.replaceAll(database)
  },

  async clearAll() {
    const database = seedDatabase(today())
    set({ database, warnings: [] })
    await repository.clearAll()
    await repository.replaceAll(database)
  },
}))

/** Solo per i test: sostituisce il livello dati. */
export function setRepositoryForTests(next: Repository): void {
  repository = next
}
