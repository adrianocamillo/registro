/* Fixture minime per i test: 2 muscoli, 3 esercizi. Numeri a mano. */

import type { Exercise, Muscle, Session, SetEntry, Workout } from './types'

/** Petto: intervallo 6-10, MEV 4, MRV 12. */
export const T_CHEST: Muscle = {
  id: 'chest',
  name: 'Petto',
  mev: 4,
  mavMin: 6,
  mavMax: 10,
  mrv: 12,
}

/** Bicipiti: intervallo 4-8, MEV 2, MRV 10. */
export const T_BICEPS: Muscle = {
  id: 'biceps',
  name: 'Bicipiti',
  mev: 2,
  mavMin: 4,
  mavMax: 8,
  mrv: 10,
}

export const T_MUSCLES: Muscle[] = [T_CHEST, T_BICEPS]

export const T_EXERCISES: Exercise[] = [
  {
    id: 'push',
    name: 'Push',
    weights: { chest: 1, biceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  { id: 'curl', name: 'Curl', weights: { biceps: 1 }, variant: '', note: '', archived: false },
  { id: 'neck', name: 'Neck', weights: {}, variant: '', note: '', archived: false },
]

/** Workout con uno slot normale e uno opzionale. */
export const T_WORKOUT: Workout = {
  id: 'w1',
  name: 'Test',
  subtitle: '',
  slots: [
    {
      number: 1,
      optional: false,
      entries: [
        { id: 'e1', exerciseId: 'push', targetReps: '', technique: '' },
        { id: 'e2', exerciseId: 'curl', targetReps: '8-10', technique: 'drop set' },
      ],
    },
    {
      number: 2,
      optional: true,
      entries: [{ id: 'e3', exerciseId: 'curl', targetReps: '', technique: '' }],
    },
  ],
}

export function makeSet(exerciseId: string, reps: number | null, over: Partial<SetEntry> = {}): SetEntry {
  return {
    id: `${exerciseId}-${Math.random().toString(36).slice(2, 8)}`,
    slot: 1,
    position: 0,
    exerciseId,
    // Per difetto una serie del piano: quelle aggiunte a mano, nei test che
    // servono, passano plannedExerciseId: null.
    plannedExerciseId: exerciseId,
    exerciseName: exerciseId,
    variant: '',
    targetReps: '',
    technique: '',
    reps,
    weight: null,
    skipped: false,
    note: '',
    optional: false,
    ...over,
  }
}

export function makeSession(date: string, sets: SetEntry[], over: Partial<Session> = {}): Session {
  return {
    id: `s-${date}-${Math.random().toString(36).slice(2, 8)}`,
    date,
    workoutId: 'w1',
    workoutName: 'Test',
    status: 'closed',
    note: '',
    discomfort: [],
    sets,
    createdAt: 0,
    updatedAt: 0,
    ...over,
  }
}
