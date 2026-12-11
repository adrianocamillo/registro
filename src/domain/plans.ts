/* ==========================================================================
   Le versioni del piano.

   Un allarme orario = uno slot. Gli slot 1-8 hanno un esercizio e una serie.
   Lo slot 9 e' il giro finale: esercizi piu' leggeri, un passaggio solo,
   ogni esercizio con le sue ripetizioni.

   Il numero fra parentesi nel piano e' l'obiettivo di ripetizioni; dove
   manca resta vuoto, e si decide al momento. Drop set e myo-reps sono
   un'etichetta: si registra solo la serie di lavoro.

   Le versioni vecchie restano qui finche' servono allo storico: una seduta
   registrata porta il nome dell'allenamento e dei suoi esercizi dentro di
   se', ma il suo workoutId si risolve solo nel piano con cui e' stata fatta.
   ========================================================================== */

import type { CycleDay, Slot, Workout } from './types'

/** Riga di piano: esercizio, obiettivo di ripetizioni, tecnica. */
interface EntrySpec {
  exercise: string
  target?: string
  technique?: string
}

interface SlotSpec {
  number: number
  optional?: boolean
  entries: EntrySpec[]
}

interface WorkoutSpec {
  id: string
  name: string
  subtitle: string
  slots: SlotSpec[]
}

export interface Plan {
  version: number
  workouts: Workout[]
  /** I giorni del ciclo, dal primo all'ultimo. */
  cycleDays: CycleDay[]
}

function buildSlots(workoutId: string, specs: SlotSpec[]): Slot[] {
  return specs.map((spec) => ({
    number: spec.number,
    optional: spec.optional ?? false,
    entries: spec.entries.map((entry, index) => ({
      id: `${workoutId}-s${spec.number}-${index}`,
      exerciseId: entry.exercise,
      targetReps: entry.target ?? '',
      technique: entry.technique ?? '',
    })),
  }))
}

function buildWorkouts(specs: WorkoutSpec[]): Workout[] {
  return specs.map((spec) => ({
    id: spec.id,
    name: spec.name,
    subtitle: spec.subtitle,
    slots: buildSlots(spec.id, spec.slots),
  }))
}

const workout = (workoutId: string): CycleDay => ({ kind: 'workout', workoutId })
const rest: CycleDay = { kind: 'rest' }

/* --- Piano 1: Upper A / Legs / Upper B, ciclo di 8 giorni ---------------- */

const PLAN_1_WORKOUTS: WorkoutSpec[] = [
  {
    id: 'upper-a',
    name: 'Upper A',
    subtitle: 'Petto, dorsali, braccia',
    slots: [
      { number: 1, entries: [{ exercise: 'decline-push-up' }, { exercise: 'reverse-fly' }] },
      { number: 2, entries: [{ exercise: 'dip' }, { exercise: 'chin-up' }] },
      { number: 3, entries: [{ exercise: 'dip' }, { exercise: 'chin-up' }] },
      { number: 4, entries: [{ exercise: 'dip' }, { exercise: 'chin-up' }] },
      { number: 5, entries: [{ exercise: 'dip' }, { exercise: 'chin-up' }] },
      { number: 6, entries: [{ exercise: 'decline-push-up' }, { exercise: 'reverse-fly' }] },
      { number: 7, entries: [{ exercise: 'decline-push-up' }, { exercise: 'reverse-fly' }] },
      { number: 8, entries: [{ exercise: 'bicep-curl' }, { exercise: 'lateral-raise' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'lateral-raise' },
          { exercise: 'bicep-curl' },
          { exercise: 'lateral-raise' },
          { exercise: 'chin-tuck' },
        ],
      },
    ],
  },
  {
    id: 'legs',
    name: 'Legs',
    subtitle: 'Gambe e polpacci',
    slots: [
      { number: 1, entries: [{ exercise: 'calf-raise' }, { exercise: 'hip-thrust' }] },
      { number: 2, entries: [{ exercise: 'pistol-squat' }, { exercise: 'slider-leg-curl' }] },
      { number: 3, entries: [{ exercise: 'pistol-squat' }, { exercise: 'slider-leg-curl' }] },
      { number: 4, entries: [{ exercise: 'pistol-squat' }, { exercise: 'slider-leg-curl' }] },
      { number: 5, entries: [{ exercise: 'calf-raise' }, { exercise: 'single-leg-rdl' }] },
      { number: 6, entries: [{ exercise: 'calf-raise' }, { exercise: 'single-leg-rdl' }] },
      { number: 7, entries: [{ exercise: 'calf-raise' }, { exercise: 'hip-thrust' }] },
      { number: 8, entries: [{ exercise: 'calf-raise' }, { exercise: 'hip-thrust' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'reverse-nordic-curl' },
          { exercise: 'reverse-nordic-curl' },
          { exercise: 'reverse-nordic-curl' },
        ],
      },
    ],
  },
  {
    id: 'upper-b',
    name: 'Upper B',
    subtitle: 'Spalle, dorsali, braccia',
    slots: [
      { number: 1, entries: [{ exercise: 'australian-pull-up' }, { exercise: 'lateral-raise' }] },
      { number: 2, entries: [{ exercise: 'pike-push-up' }, { exercise: 'reverse-fly' }] },
      { number: 3, entries: [{ exercise: 'australian-pull-up' }, { exercise: 'lateral-raise' }] },
      { number: 4, entries: [{ exercise: 'pike-push-up' }, { exercise: 'reverse-fly' }] },
      { number: 5, entries: [{ exercise: 'australian-pull-up' }, { exercise: 'lateral-raise' }] },
      { number: 6, entries: [{ exercise: 'australian-pull-up' }, { exercise: 'lateral-raise' }] },
      { number: 7, entries: [{ exercise: 'triceps-extension' }, { exercise: 'bicep-curl' }] },
      { number: 8, entries: [{ exercise: 'triceps-extension' }, { exercise: 'lateral-raise' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'bicep-curl' },
          { exercise: 'lateral-raise' },
          { exercise: 'chin-tuck' },
        ],
      },
    ],
  },
]

export const PLAN_1: Plan = {
  version: 1,
  workouts: buildWorkouts(PLAN_1_WORKOUTS),
  cycleDays: [
    workout('upper-a'),
    workout('legs'),
    workout('upper-b'),
    rest,
    workout('upper-a'),
    workout('legs'),
    workout('upper-b'),
    rest,
  ],
}

/* --- Piano 2: cinque giorni in un ciclo di sette ------------------------- */

const PLAN_2_WORKOUTS: WorkoutSpec[] = [
  {
    id: 'parte-alta',
    name: 'Parte alta',
    subtitle: 'Petto, dorsali, spalle, braccia',
    slots: [
      { number: 1, entries: [{ exercise: 'dip', target: '4-6' }] },
      { number: 2, entries: [{ exercise: 'pull-up', target: '10-12' }] },
      { number: 3, entries: [{ exercise: 'dip', target: '8-10' }] },
      { number: 4, entries: [{ exercise: 'chin-up', target: '10-12' }] },
      {
        number: 5,
        entries: [{ exercise: 'triceps-extension', target: '12-15', technique: 'drop set' }],
      },
      {
        number: 6,
        entries: [{ exercise: 'lateral-raise', target: '12-15', technique: 'drop set' }],
      },
      { number: 7, entries: [{ exercise: 'reverse-fly' }] },
      { number: 8, entries: [{ exercise: 'lateral-raise' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'bicep-curl' },
          { exercise: 'reverse-fly' },
          { exercise: 'lateral-raise' },
          { exercise: 'chin-tuck' },
        ],
      },
    ],
  },
  {
    id: 'parte-bassa',
    name: 'Parte bassa',
    subtitle: 'Quadricipiti, femorali, glutei, polpacci',
    slots: [
      { number: 1, entries: [{ exercise: 'step-up', target: '8-10' }] },
      { number: 2, entries: [{ exercise: 'step-up', target: '8-10' }] },
      { number: 3, entries: [{ exercise: 'single-leg-rdl', target: '8-10' }] },
      { number: 4, entries: [{ exercise: 'single-leg-rdl', target: '8-10' }] },
      { number: 5, entries: [{ exercise: 'hip-thrust' }] },
      { number: 6, entries: [{ exercise: 'hip-thrust' }] },
      { number: 7, entries: [{ exercise: 'reverse-nordic-curl' }] },
      { number: 8, entries: [{ exercise: 'calf-raise', target: '12-15' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'calf-raise', target: '12-15' },
          { exercise: 'calf-raise', target: '12-15', technique: 'drop set' },
          { exercise: 'reverse-nordic-curl' },
        ],
      },
    ],
  },
  {
    id: 'spinta',
    name: 'Spinta',
    subtitle: 'Petto, deltoidi anteriori, tricipiti',
    slots: [
      { number: 1, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      { number: 2, entries: [{ exercise: 'pike-push-up' }] },
      { number: 3, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      { number: 4, entries: [{ exercise: 'pike-push-up' }] },
      { number: 5, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      { number: 6, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      { number: 7, entries: [{ exercise: 'lateral-raise' }] },
      { number: 8, entries: [{ exercise: 'lateral-raise' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'triceps-extension' },
          { exercise: 'lateral-raise' },
          { exercise: 'reverse-fly' },
          { exercise: 'chin-tuck' },
        ],
      },
    ],
  },
  {
    id: 'tirata',
    name: 'Tirata',
    subtitle: 'Dorsali, deltoidi posteriori, bicipiti',
    slots: [
      { number: 1, entries: [{ exercise: 'pull-up', target: '10-12' }] },
      { number: 2, entries: [{ exercise: 'chin-up', target: '10-12' }] },
      { number: 3, entries: [{ exercise: 'australian-pull-up', target: '10-12' }] },
      { number: 4, entries: [{ exercise: 'australian-pull-up', target: '10-12' }] },
      { number: 5, entries: [{ exercise: 'band-row-45', target: '10-12' }] },
      { number: 6, entries: [{ exercise: 'band-row-45', target: '10-12' }] },
      { number: 7, entries: [{ exercise: 'reverse-fly' }] },
      {
        number: 8,
        entries: [{ exercise: 'bicep-curl', target: '12-15', technique: 'myo-reps' }],
      },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'reverse-fly' },
          { exercise: 'lateral-raise' },
          { exercise: 'bicep-curl' },
          { exercise: 'chin-tuck' },
        ],
      },
    ],
  },
  {
    id: 'gambe',
    name: 'Gambe',
    subtitle: 'Gambe, polpacci, addome',
    slots: [
      {
        number: 1,
        entries: [{ exercise: 'double-crunch', target: '12-15', technique: 'doppio drop set' }],
      },
      { number: 2, entries: [{ exercise: 'pistol-squat', target: '4-6' }] },
      { number: 3, entries: [{ exercise: 'pistol-squat', target: '8-10' }] },
      { number: 4, entries: [{ exercise: 'hip-thrust' }] },
      { number: 5, entries: [{ exercise: 'slider-leg-curl', target: '10-12' }] },
      {
        number: 6,
        entries: [{ exercise: 'slider-leg-curl', target: '10-12', technique: 'drop set' }],
      },
      { number: 7, entries: [{ exercise: 'reverse-nordic-curl' }] },
      { number: 8, entries: [{ exercise: 'calf-raise', target: '12-15' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'calf-raise', target: '12-15' },
          { exercise: 'calf-raise', target: '12-15', technique: 'drop set' },
          { exercise: 'reverse-nordic-curl' },
        ],
      },
    ],
  },
]

export const PLAN_2: Plan = {
  version: 2,
  workouts: buildWorkouts(PLAN_2_WORKOUTS),
  cycleDays: [
    workout('parte-alta'),
    workout('parte-bassa'),
    rest,
    workout('spinta'),
    workout('tirata'),
    workout('gambe'),
    rest,
  ],
}

/* --- Piano 3: cinque giorni nel ciclo, sei in libreria ------------------- */

/*
   Spinta e Tirata diventano Grandi movimenti e Spalle e braccia. Gli
   esercizi sono gli stessi e il volume settimanale per muscolo non cambia:
   cambia soltanto come sono divisi fra i due giorni. I tre allenamenti che
   restano uguali sono copiati tali e quali, id a parte: un workoutId vive in
   una versione sola, altrimenti una seduta di prima non si distingue piu'
   da una di adesso.

   I quattro allenamenti "di parte" si chiamano Parte alta 1 e 2, Parte
   bassa 1 e 2. Parte alta 2 sta solo in libreria: il ciclo di default non la
   usa, serve alle settimane da quattro allenamenti, dove si fanno le due
   parti alte e le due parti basse.

   L'ordine di questo array e' l'ordine della libreria, e il Calcolatore ci
   costruisce sopra il ciclo, a giro: Parte alta 1, Parte bassa 1, Parte alta
   2, Parte bassa 2 vengono in quest'ordine anche quando i due giorni in
   mezzo sono a zero.
*/

const PLAN_3_WORKOUTS: WorkoutSpec[] = [
  {
    id: 'parte-alta-3',
    name: 'Parte alta 1',
    subtitle: 'Petto, dorsali, spalle, braccia',
    slots: [
      { number: 1, entries: [{ exercise: 'dip', target: '4-6' }] },
      { number: 2, entries: [{ exercise: 'pull-up', target: '10-12' }] },
      { number: 3, entries: [{ exercise: 'dip', target: '8-10' }] },
      { number: 4, entries: [{ exercise: 'chin-up', target: '10-12' }] },
      {
        number: 5,
        entries: [{ exercise: 'triceps-extension', target: '12-15', technique: 'drop set' }],
      },
      {
        number: 6,
        entries: [{ exercise: 'lateral-raise', target: '12-15', technique: 'drop set' }],
      },
      { number: 7, entries: [{ exercise: 'reverse-fly' }] },
      { number: 8, entries: [{ exercise: 'lateral-raise' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'bicep-curl' },
          { exercise: 'reverse-fly' },
          { exercise: 'lateral-raise' },
          { exercise: 'chin-tuck' },
        ],
      },
    ],
  },
  {
    id: 'parte-bassa-3',
    name: 'Parte bassa 1',
    subtitle: 'Quadricipiti, femorali, glutei, polpacci',
    slots: [
      { number: 1, entries: [{ exercise: 'step-up', target: '8-10' }] },
      { number: 2, entries: [{ exercise: 'step-up', target: '8-10' }] },
      { number: 3, entries: [{ exercise: 'single-leg-rdl', target: '8-10' }] },
      { number: 4, entries: [{ exercise: 'single-leg-rdl', target: '8-10' }] },
      { number: 5, entries: [{ exercise: 'hip-thrust' }] },
      { number: 6, entries: [{ exercise: 'hip-thrust' }] },
      { number: 7, entries: [{ exercise: 'reverse-nordic-curl' }] },
      { number: 8, entries: [{ exercise: 'calf-raise', target: '12-15' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'calf-raise', target: '12-15' },
          { exercise: 'calf-raise', target: '12-15', technique: 'drop set' },
          { exercise: 'reverse-nordic-curl' },
        ],
      },
    ],
  },
  {
    id: 'grandi-movimenti-3',
    name: 'Grandi movimenti',
    subtitle: 'Spinta e tirata: petto, dorsali, spalle',
    slots: [
      { number: 1, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      { number: 2, entries: [{ exercise: 'chin-up', target: '10-12' }] },
      { number: 3, entries: [{ exercise: 'pike-push-up' }] },
      { number: 4, entries: [{ exercise: 'pull-up', target: '10-12' }] },
      { number: 5, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      { number: 6, entries: [{ exercise: 'australian-pull-up', target: '10-12' }] },
      { number: 7, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      { number: 8, entries: [{ exercise: 'band-row-45', target: '10-12' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'decline-push-up', target: '10-12' },
          { exercise: 'australian-pull-up', target: '10-12' },
          { exercise: 'pike-push-up' },
          { exercise: 'band-row-45', target: '10-12' },
          { exercise: 'chin-tuck' },
        ],
      },
    ],
  },
  {
    id: 'spalle-braccia-3',
    name: 'Spalle e braccia',
    subtitle: 'Deltoidi laterali e posteriori, bicipiti, tricipiti',
    slots: [
      { number: 1, entries: [{ exercise: 'lateral-raise' }] },
      { number: 2, entries: [{ exercise: 'triceps-extension' }] },
      { number: 3, entries: [{ exercise: 'reverse-fly' }] },
      {
        number: 4,
        entries: [{ exercise: 'bicep-curl', target: '12-15', technique: 'myo-reps' }],
      },
      { number: 5, entries: [{ exercise: 'lateral-raise' }] },
      { number: 6, entries: [{ exercise: 'lateral-raise' }] },
      { number: 7, entries: [{ exercise: 'reverse-fly' }] },
      { number: 8, entries: [{ exercise: 'bicep-curl', target: '12-15' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'lateral-raise' },
          { exercise: 'reverse-fly' },
          { exercise: 'chin-tuck' },
        ],
      },
    ],
  },
  {
    id: 'parte-alta-bis-3',
    name: 'Parte alta 2',
    subtitle: 'Petto, dorsali, spalle, bicipiti',
    slots: [
      { number: 1, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      { number: 2, entries: [{ exercise: 'australian-pull-up', target: '10-12' }] },
      { number: 3, entries: [{ exercise: 'pike-push-up' }] },
      { number: 4, entries: [{ exercise: 'band-row-45', target: '10-12' }] },
      { number: 5, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      { number: 6, entries: [{ exercise: 'australian-pull-up', target: '10-12' }] },
      { number: 7, entries: [{ exercise: 'decline-push-up', target: '10-12' }] },
      {
        number: 8,
        entries: [{ exercise: 'bicep-curl', target: '12-15', technique: 'myo-reps' }],
      },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'band-row-45', target: '10-12' },
          { exercise: 'lateral-raise' },
          { exercise: 'reverse-fly' },
          { exercise: 'chin-tuck' },
        ],
      },
    ],
  },
  {
    id: 'gambe-3',
    name: 'Parte bassa 2',
    subtitle: 'Gambe, polpacci, addome',
    slots: [
      {
        number: 1,
        entries: [{ exercise: 'double-crunch', target: '12-15', technique: 'doppio drop set' }],
      },
      { number: 2, entries: [{ exercise: 'pistol-squat', target: '4-6' }] },
      { number: 3, entries: [{ exercise: 'pistol-squat', target: '8-10' }] },
      { number: 4, entries: [{ exercise: 'hip-thrust' }] },
      { number: 5, entries: [{ exercise: 'slider-leg-curl', target: '10-12' }] },
      {
        number: 6,
        entries: [{ exercise: 'slider-leg-curl', target: '10-12', technique: 'drop set' }],
      },
      { number: 7, entries: [{ exercise: 'reverse-nordic-curl' }] },
      { number: 8, entries: [{ exercise: 'calf-raise', target: '12-15' }] },
      {
        number: 9,
        optional: true,
        entries: [
          { exercise: 'calf-raise', target: '12-15' },
          { exercise: 'calf-raise', target: '12-15', technique: 'drop set' },
          { exercise: 'reverse-nordic-curl' },
        ],
      },
    ],
  },
]

export const PLAN_3: Plan = {
  version: 3,
  workouts: buildWorkouts(PLAN_3_WORKOUTS),
  cycleDays: [
    workout('parte-alta-3'),
    workout('parte-bassa-3'),
    rest,
    workout('grandi-movimenti-3'),
    workout('spalle-braccia-3'),
    workout('gambe-3'),
    rest,
  ],
}

/* --- Il registro delle versioni ----------------------------------------- */

export const PLANS: Plan[] = [PLAN_1, PLAN_2, PLAN_3]

export const CURRENT_PLAN: Plan = PLAN_3

export const CURRENT_PLAN_VERSION = CURRENT_PLAN.version

export function planByVersion(version: number): Plan | null {
  return PLANS.find((plan) => plan.version === version) ?? null
}

/** La versione di piano a cui appartiene un allenamento, per lo storico. */
export function planOfWorkout(workoutId: string): Plan | null {
  for (let index = PLANS.length - 1; index >= 0; index -= 1) {
    const plan = PLANS[index]!
    if (plan.workouts.some((item) => item.id === workoutId)) return plan
  }
  return null
}

/** Copia profonda: i piani sono costanti, i dati salvati no. */
export function copyWorkouts(workouts: Workout[]): Workout[] {
  return workouts.map((item) => ({
    ...item,
    slots: item.slots.map((slot) => ({
      ...slot,
      entries: slot.entries.map((entry) => ({ ...entry })),
    })),
  }))
}
