/* ==========================================================================
   Modello dati. Tutto cio' che viene salvato passa da qui.
   ========================================================================== */

/** Data locale in formato YYYY-MM-DD. Mai un timestamp. */
export type LocalDate = string

export type MuscleId =
  | 'chest'
  | 'lats'
  | 'frontDelts'
  | 'sideDelts'
  | 'rearDelts'
  | 'biceps'
  | 'triceps'
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'

/** Volume di riferimento per un muscolo, in serie intere a settimana. */
export interface Muscle {
  id: MuscleId
  name: string
  /** Minimo per non perdere terreno. */
  mev: number
  /** Estremo inferiore dell'intervallo ottimale. */
  mavMin: number
  /** Estremo superiore dell'intervallo ottimale. */
  mavMax: number
  /** Massimo recuperabile. */
  mrv: number
}

/** Peso di un esercizio su un muscolo: 1 diretto, 0.5 indiretto. */
export type MuscleWeights = Partial<Record<MuscleId, number>>

export interface Exercise {
  id: string
  /** Nome in inglese. */
  name: string
  weights: MuscleWeights
  /** Variante corrente, testo libero: "piedi su sedia", "banda rossa". */
  variant: string
  note: string
  archived: boolean
}

/** Una voce di slot vale esattamente una serie. */
export interface SlotEntry {
  id: string
  exerciseId: string
  /** Obiettivo di ripetizioni, testo libero: "10-12". Vuoto = si decide al momento. */
  targetReps: string
  /** Tecnica della serie: "drop set", "myo-reps". Vuoto = serie normale. */
  technique: string
}

export interface Slot {
  /** Numero mostrato, 1-9. */
  number: number
  optional: boolean
  entries: SlotEntry[]
}

export interface Workout {
  id: string
  name: string
  subtitle: string
  slots: Slot[]
}

export type CycleDay = { kind: 'rest' } | { kind: 'workout'; workoutId: string }

export interface Cycle {
  startDate: LocalDate
  days: CycleDay[]
}

export type DiscomfortTag = 'knees' | 'shoulders' | 'elbows' | 'tendons'

export type SessionStatus = 'draft' | 'closed'

export interface SetEntry {
  id: string
  slot: number
  /** 0 = a, 1 = b, ... */
  position: number
  /** Esercizio realmente eseguito. */
  exerciseId: string
  /** Esercizio previsto dal piano, se diverso. */
  plannedExerciseId: string | null
  /** Istantanea al momento della registrazione: lo storico non cambia mai. */
  exerciseName: string
  variant: string
  /** Obiettivo di ripetizioni previsto dal piano. */
  targetReps: string
  /** Tecnica prevista dal piano: si registra solo la serie di lavoro. */
  technique: string
  /** Ripetizioni. null = non ancora registrata. */
  reps: number | null
  /**
   * Chili: la banda elastica, i manubri, la zavorra. null per gli esercizi a
   * corpo libero, che sono la maggior parte.
   */
  weight: number | null
  skipped: boolean
  note: string
  /** Lo slot era segnato come opzionale nel piano. */
  optional: boolean
}

export interface Session {
  id: string
  date: LocalDate
  workoutId: string | null
  /** Istantanea del nome del workout. */
  workoutName: string
  status: SessionStatus
  note: string
  discomfort: DiscomfortTag[]
  sets: SetEntry[]
  createdAt: number
  updatedAt: number
}

export type Appearance = 'auto' | 'light' | 'dark'
export type IndirectCounting = 'half' | 'none'

export interface Settings {
  appearance: Appearance
  indirectCounting: IndirectCounting
  /** Includere gli slot opzionali nel volume previsto. */
  includeOptional: boolean
  lastBackupAt: number | null
}

/** Tutto lo stato persistente, anche il formato di export/import. */
export interface Database {
  schemaVersion: number
  /** Versione del piano da cui arrivano allenamenti e ciclo. */
  planVersion: number
  muscles: Muscle[]
  exercises: Exercise[]
  workouts: Workout[]
  cycle: Cycle
  sessions: Session[]
  settings: Settings
}
