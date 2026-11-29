/* ==========================================================================
   Piano di partenza. Si applica solo al primo avvio: da quel momento
   libreria, workout e ciclo sono dati come tutti gli altri.
   ========================================================================== */

import { DEFAULT_MUSCLES } from './muscles'
import { today } from './date'
import type { Cycle, Database, Exercise, LocalDate, Slot, Workout } from './types'

export const SCHEMA_VERSION = 1

export const DEFAULT_SETTINGS = {
  appearance: 'auto',
  indirectCounting: 'half',
  includeOptional: true,
  lastBackupAt: null,
} as const

/* --- Libreria esercizi -------------------------------------------------- */

export const SEED_EXERCISES: Exercise[] = [
  {
    id: 'decline-push-up',
    name: 'Decline push-up',
    weights: { chest: 1, frontDelts: 0.5, triceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'dip',
    name: 'Dip',
    weights: { chest: 1, frontDelts: 0.5, triceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'pike-push-up',
    name: 'Pike push-up',
    weights: { frontDelts: 1, triceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'reverse-fly',
    name: 'Reverse fly',
    weights: { rearDelts: 1 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'chin-up',
    name: 'Chin-up',
    weights: { lats: 1, biceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'australian-pull-up',
    name: 'Australian pull-up',
    weights: { lats: 1, rearDelts: 0.5, biceps: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'lateral-raise',
    name: 'Lateral raise',
    weights: { sideDelts: 1 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'bicep-curl',
    name: 'Bicep curl',
    weights: { biceps: 1 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'triceps-extension',
    name: 'Triceps extension',
    weights: { triceps: 1 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'chin-tuck',
    name: 'Chin tuck',
    weights: {},
    variant: '',
    note: 'Collo e postura: fuori dal conteggio del volume.',
    archived: false,
  },
  {
    id: 'pistol-squat',
    name: 'Pistol squat',
    weights: { quads: 1, hamstrings: 0.5, glutes: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'reverse-nordic-curl',
    name: 'Reverse Nordic curl',
    weights: { quads: 1 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'slider-leg-curl',
    name: 'Slider leg curl',
    weights: { hamstrings: 1, glutes: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'single-leg-rdl',
    name: 'Single-leg RDL',
    weights: { hamstrings: 1, glutes: 0.5 },
    variant: '',
    note: '',
    archived: false,
  },
  {
    id: 'hip-thrust',
    name: 'Hip thrust',
    weights: { glutes: 1 },
    variant: 'a una gamba',
    note: '',
    archived: false,
  },
  {
    id: 'calf-raise',
    name: 'Calf raise',
    weights: { calves: 1 },
    variant: 'a una gamba',
    note: '',
    archived: false,
  },
]

/* --- Workout ------------------------------------------------------------ */

interface SlotSpec {
  number: number
  optional?: boolean
  exercises: string[]
}

function buildSlots(workoutId: string, specs: SlotSpec[]): Slot[] {
  return specs.map((spec) => ({
    number: spec.number,
    optional: spec.optional ?? false,
    entries: spec.exercises.map((exerciseId, index) => ({
      id: `${workoutId}-s${spec.number}-${index}`,
      exerciseId,
    })),
  }))
}

const UPPER_A_SLOTS: SlotSpec[] = [
  { number: 1, exercises: ['decline-push-up', 'reverse-fly'] },
  { number: 2, exercises: ['dip', 'chin-up'] },
  { number: 3, exercises: ['dip', 'chin-up'] },
  { number: 4, exercises: ['dip', 'chin-up'] },
  { number: 5, exercises: ['dip', 'chin-up'] },
  { number: 6, exercises: ['decline-push-up', 'reverse-fly'] },
  { number: 7, exercises: ['decline-push-up', 'reverse-fly'] },
  { number: 8, exercises: ['bicep-curl', 'lateral-raise'] },
  {
    number: 9,
    optional: true,
    exercises: ['lateral-raise', 'bicep-curl', 'lateral-raise', 'chin-tuck'],
  },
]

const UPPER_B_SLOTS: SlotSpec[] = [
  { number: 1, exercises: ['australian-pull-up', 'lateral-raise'] },
  { number: 2, exercises: ['pike-push-up', 'reverse-fly'] },
  { number: 3, exercises: ['australian-pull-up', 'lateral-raise'] },
  { number: 4, exercises: ['pike-push-up', 'reverse-fly'] },
  { number: 5, exercises: ['australian-pull-up', 'lateral-raise'] },
  { number: 6, exercises: ['australian-pull-up', 'lateral-raise'] },
  { number: 7, exercises: ['triceps-extension', 'bicep-curl'] },
  { number: 8, exercises: ['triceps-extension', 'lateral-raise'] },
  { number: 9, optional: true, exercises: ['bicep-curl', 'lateral-raise', 'chin-tuck'] },
]

const LEGS_SLOTS: SlotSpec[] = [
  { number: 1, exercises: ['calf-raise', 'hip-thrust'] },
  { number: 2, exercises: ['pistol-squat', 'slider-leg-curl'] },
  { number: 3, exercises: ['pistol-squat', 'slider-leg-curl'] },
  { number: 4, exercises: ['pistol-squat', 'slider-leg-curl'] },
  { number: 5, exercises: ['calf-raise', 'single-leg-rdl'] },
  { number: 6, exercises: ['calf-raise', 'single-leg-rdl'] },
  { number: 7, exercises: ['calf-raise', 'hip-thrust'] },
  { number: 8, exercises: ['calf-raise', 'hip-thrust'] },
  {
    number: 9,
    optional: true,
    exercises: ['reverse-nordic-curl', 'reverse-nordic-curl', 'reverse-nordic-curl'],
  },
]

export const SEED_WORKOUTS: Workout[] = [
  {
    id: 'upper-a',
    name: 'Upper A',
    subtitle: 'Petto, dorsali, braccia',
    slots: buildSlots('upper-a', UPPER_A_SLOTS),
  },
  {
    id: 'legs',
    name: 'Legs',
    subtitle: 'Gambe e polpacci',
    slots: buildSlots('legs', LEGS_SLOTS),
  },
  {
    id: 'upper-b',
    name: 'Upper B',
    subtitle: 'Spalle, dorsali, braccia',
    slots: buildSlots('upper-b', UPPER_B_SLOTS),
  },
]

export function seedCycle(startDate: LocalDate): Cycle {
  return {
    startDate,
    days: [
      { kind: 'workout', workoutId: 'upper-a' },
      { kind: 'workout', workoutId: 'legs' },
      { kind: 'workout', workoutId: 'upper-b' },
      { kind: 'rest' },
      { kind: 'workout', workoutId: 'upper-a' },
      { kind: 'workout', workoutId: 'legs' },
      { kind: 'workout', workoutId: 'upper-b' },
      { kind: 'rest' },
    ],
  }
}

/** Il database del primo avvio. */
export function seedDatabase(startDate: LocalDate = today()): Database {
  return {
    schemaVersion: SCHEMA_VERSION,
    muscles: DEFAULT_MUSCLES.map((m) => ({ ...m })),
    exercises: SEED_EXERCISES.map((e) => ({ ...e, weights: { ...e.weights } })),
    workouts: SEED_WORKOUTS.map((w) => ({
      ...w,
      slots: w.slots.map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e })) })),
    })),
    cycle: seedCycle(startDate),
    settings: { ...DEFAULT_SETTINGS },
    sessions: [],
  }
}
