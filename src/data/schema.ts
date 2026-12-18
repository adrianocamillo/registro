/* ==========================================================================
   Confine del sistema: qui arriva roba di cui non ci si puo' fidare
   (file importati, database vecchi). Si valida tutto, si scarta il resto,
   e si tiene traccia di cosa e' stato scartato.
   ========================================================================== */

import { isValidDate } from '@/domain/date'
import { DEFAULT_MUSCLES, MUSCLE_ORDER } from '@/domain/muscles'
import { DEFAULT_SETTINGS, SCHEMA_VERSION, seedDatabase } from '@/domain/seed'
import { withMissingSeedExercises, withSeedExercises } from '@/domain/exercises'
import { CURRENT_PLAN, CURRENT_PLAN_VERSION, copyWorkouts } from '@/domain/plans'
import type {
  Appearance,
  Cycle,
  Database,
  DiscomfortTag,
  Exercise,
  IndirectCounting,
  Muscle,
  MuscleId,
  MuscleWeights,
  Session,
  SetEntry,
  Settings,
  Slot,
  SlotEntry,
  Workout,
} from '@/domain/types'

export const DISCOMFORT_TAGS: DiscomfortTag[] = ['knees', 'shoulders', 'elbows', 'tendons']

export interface ParseResult {
  database: Database
  /** Cosa e' stato corretto o scartato. Da mostrare, non da nascondere. */
  warnings: string[]
}

export class ImportError extends Error {}

/* --- Primitive ----------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function str(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function bool(value: unknown, fallback = false): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function int(value: unknown, fallback: number, min = 0, max = 999): number {
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, Math.round(n)))
}

function nullableInt(value: unknown, min = 0, max = 999): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(n)) return null
  return Math.min(max, Math.max(min, Math.round(n)))
}

function array(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

/* --- Pezzi del modello --------------------------------------------------- */

function parseMuscle(raw: unknown, fallback: Muscle): Muscle {
  if (!isRecord(raw)) return fallback
  const mev = int(raw.mev, fallback.mev, 0, 99)
  const mavMin = int(raw.mavMin, fallback.mavMin, 0, 99)
  const mavMax = int(raw.mavMax, fallback.mavMax, mavMin, 99)
  const mrv = int(raw.mrv, fallback.mrv, mavMax, 99)
  return {
    id: fallback.id,
    name: str(raw.name, fallback.name) || fallback.name,
    mev,
    mavMin,
    mavMax,
    mrv,
  }
}

function parseMuscles(raw: unknown, warnings: string[]): Muscle[] {
  const list = array(raw)
  const byId = new Map<string, unknown>()
  for (const item of list) {
    if (isRecord(item) && typeof item.id === 'string') byId.set(item.id, item)
  }
  if (list.length > 0 && byId.size < MUSCLE_ORDER.length) {
    warnings.push('Alcuni muscoli mancavano nel file: sono stati ripristinati dai valori di riferimento.')
  }
  return DEFAULT_MUSCLES.map((fallback) => parseMuscle(byId.get(fallback.id), fallback))
}

function parseWeights(raw: unknown): MuscleWeights {
  if (!isRecord(raw)) return {}
  const weights: MuscleWeights = {}
  for (const id of MUSCLE_ORDER) {
    const value = raw[id]
    if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) continue
    // Solo due pesi hanno senso: diretto e indiretto.
    weights[id as MuscleId] = value >= 0.75 ? 1 : 0.5
  }
  return weights
}

function parseExercise(raw: unknown): Exercise | null {
  if (!isRecord(raw)) return null
  const id = str(raw.id)
  const name = str(raw.name)
  if (!id || !name) return null
  return {
    id,
    name,
    weights: parseWeights(raw.weights),
    variant: str(raw.variant),
    note: str(raw.note),
    archived: bool(raw.archived),
  }
}

function parseSlot(raw: unknown, index: number): Slot | null {
  if (!isRecord(raw)) return null
  const entries = array(raw.entries)
    .map((entry, i): SlotEntry | null => {
      if (!isRecord(entry)) return null
      const exerciseId = str(entry.exerciseId)
      if (!exerciseId) return null
      return {
        id: str(entry.id) || `slot${index}-${i}`,
        exerciseId,
        targetReps: str(entry.targetReps),
        technique: str(entry.technique),
      }
    })
    .filter((e): e is SlotEntry => e !== null)
  return {
    number: int(raw.number, index + 1, 1, 99),
    optional: bool(raw.optional),
    entries,
  }
}

function parseWorkout(raw: unknown): Workout | null {
  if (!isRecord(raw)) return null
  const id = str(raw.id)
  const name = str(raw.name)
  if (!id || !name) return null
  return {
    id,
    name,
    subtitle: str(raw.subtitle),
    slots: array(raw.slots)
      .map(parseSlot)
      .filter((s): s is Slot => s !== null),
  }
}

function parseCycle(raw: unknown, fallback: Cycle): Cycle {
  if (!isRecord(raw)) return fallback
  const startDate = str(raw.startDate)
  const days = array(raw.days)
    .map((day) => {
      if (!isRecord(day)) return null
      if (day.kind === 'workout' && typeof day.workoutId === 'string') {
        return { kind: 'workout' as const, workoutId: day.workoutId }
      }
      if (day.kind === 'rest') return { kind: 'rest' as const }
      return null
    })
    .filter((d): d is Cycle['days'][number] => d !== null)
  return {
    startDate: isValidDate(startDate) ? startDate : fallback.startDate,
    days: days.length > 0 ? days : fallback.days,
  }
}

function parseSetEntry(raw: unknown, index: number): SetEntry | null {
  if (!isRecord(raw)) return null
  const exerciseId = str(raw.exerciseId)
  if (!exerciseId) return null
  const plannedRaw = raw.plannedExerciseId
  return {
    id: str(raw.id) || `set-${index}`,
    slot: int(raw.slot, 1, 1, 99),
    position: int(raw.position, 0, 0, 99),
    exerciseId,
    plannedExerciseId: typeof plannedRaw === 'string' && plannedRaw ? plannedRaw : null,
    exerciseName: str(raw.exerciseName, exerciseId) || exerciseId,
    variant: str(raw.variant),
    targetReps: str(raw.targetReps),
    technique: str(raw.technique),
    reps: nullableInt(raw.reps, 0, 999),
    // Gli archivi di prima non avevano i chili: restano a corpo libero.
    weight: nullableInt(raw.weight, 0, 999),
    skipped: bool(raw.skipped),
    note: str(raw.note),
    optional: bool(raw.optional),
  }
}

function parseSession(raw: unknown, warnings: string[]): Session | null {
  if (!isRecord(raw)) return null
  const id = str(raw.id)
  const date = str(raw.date)
  if (!id) return null
  if (!isValidDate(date)) {
    warnings.push('Una seduta aveva una data non valida ed e stata ignorata.')
    return null
  }
  const workoutIdRaw = raw.workoutId
  return {
    id,
    date,
    workoutId: typeof workoutIdRaw === 'string' && workoutIdRaw ? workoutIdRaw : null,
    workoutName: str(raw.workoutName, 'Allenamento'),
    status: raw.status === 'draft' ? 'draft' : 'closed',
    note: str(raw.note),
    discomfort: array(raw.discomfort).filter((t): t is DiscomfortTag =>
      DISCOMFORT_TAGS.includes(t as DiscomfortTag),
    ),
    sets: array(raw.sets)
      .map(parseSetEntry)
      .filter((s): s is SetEntry => s !== null),
    createdAt: int(raw.createdAt, 0, 0, Number.MAX_SAFE_INTEGER),
    updatedAt: int(raw.updatedAt, 0, 0, Number.MAX_SAFE_INTEGER),
  }
}

function parseSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS }
  const appearance: Appearance =
    raw.appearance === 'light' || raw.appearance === 'dark' ? raw.appearance : 'auto'
  const indirectCounting: IndirectCounting = raw.indirectCounting === 'none' ? 'none' : 'half'
  const lastBackup = raw.lastBackupAt
  return {
    appearance,
    indirectCounting,
    includeOptional: bool(raw.includeOptional, true),
    lastBackupAt: typeof lastBackup === 'number' && Number.isFinite(lastBackup) ? lastBackup : null,
  }
}

/* --- Migrazioni ---------------------------------------------------------- */

type RawDatabase = Record<string, unknown>

/**
 * Da una versione alla successiva. La chiave e' la versione di partenza.
 * Aggiungendo una versione si aggiunge un passo qui, senza toccare il resto.
 */
const MIGRATIONS: Record<number, (raw: RawDatabase) => RawDatabase> = {
  // Prima dello schema versionato: mancavano i valori di riferimento e le
  // impostazioni, e il piano poteva non avere il campo dei sottotitoli.
  0: (raw) => ({
    ...raw,
    muscles: Array.isArray(raw.muscles) && raw.muscles.length > 0 ? raw.muscles : DEFAULT_MUSCLES,
    settings: isRecord(raw.settings) ? raw.settings : { ...DEFAULT_SETTINGS },
    schemaVersion: 1,
  }),
  // Piano nuovo: cinque allenamenti in un ciclo di sette giorni. Allenamenti
  // e ciclo passano alla versione corrente, la libreria si aggiorna e si
  // allarga. Le sedute non si toccano: hanno dentro di se' i nomi che
  // mostrano, e restano legate al piano con cui sono state registrate.
  1: (raw) => {
    const current = array(raw.exercises)
      .map(parseExercise)
      .filter((e): e is Exercise => e !== null)
    const startDate = isRecord(raw.cycle) ? str(raw.cycle.startDate) : ''
    return {
      ...raw,
      exercises: withSeedExercises(current),
      workouts: copyWorkouts(CURRENT_PLAN.workouts),
      cycle: {
        startDate,
        days: CURRENT_PLAN.cycleDays.map((day) => ({ ...day })),
      },
      planVersion: CURRENT_PLAN_VERSION,
      schemaVersion: 2,
    }
  },
  // Libreria allargata: Push-up. Non e' in nessun allenamento del piano, e'
  // li' per quando capita di farne una serie. Gli esercizi che ci sono gia'
  // restano come sono: si aggiungono soltanto quelli che mancano.
  2: (raw) => {
    const current = array(raw.exercises)
      .map(parseExercise)
      .filter((e): e is Exercise => e !== null)
    return {
      ...raw,
      exercises: withMissingSeedExercises(current),
      schemaVersion: 3,
    }
  },
  // Libreria allargata: One arm pull-up. Anche questo non sta in nessun
  // allenamento del piano. Come sopra: si aggiunge solo quello che manca.
  3: (raw) => {
    const current = array(raw.exercises)
      .map(parseExercise)
      .filter((e): e is Exercise => e !== null)
    return {
      ...raw,
      exercises: withMissingSeedExercises(current),
      schemaVersion: 4,
    }
  },
  // Piano 3: Spinta e Tirata diventano Grandi movimenti e Spalle e braccia.
  // Come dalla 1 alla 2: allenamenti e ciclo passano alla versione corrente,
  // la data di inizio resta, la libreria si aggiorna. Le sedute non si
  // toccano: i loro workoutId vivono nel piano con cui sono state fatte.
  4: (raw) => {
    const current = array(raw.exercises)
      .map(parseExercise)
      .filter((e): e is Exercise => e !== null)
    const startDate = isRecord(raw.cycle) ? str(raw.cycle.startDate) : ''
    return {
      ...raw,
      exercises: withSeedExercises(current),
      workouts: copyWorkouts(CURRENT_PLAN.workouts),
      cycle: {
        startDate,
        days: CURRENT_PLAN.cycleDays.map((day) => ({ ...day })),
      },
      planVersion: CURRENT_PLAN_VERSION,
      schemaVersion: 5,
    }
  },
  // Libreria allargata: Lunge, gli affondi. Come Push-up e One arm pull-up,
  // non sta in nessun allenamento del piano: e' li' per quando capita.
  // Si aggiunge solo quello che manca, il resto non si tocca.
  5: (raw) => {
    const current = array(raw.exercises)
      .map(parseExercise)
      .filter((e): e is Exercise => e !== null)
    return {
      ...raw,
      exercises: withMissingSeedExercises(current),
      schemaVersion: 6,
    }
  },
}

export function migrateRaw(raw: RawDatabase): { raw: RawDatabase; warnings: string[] } {
  const warnings: string[] = []
  let version = int(raw.schemaVersion, 0, 0, 999)
  let current = raw

  if (version > SCHEMA_VERSION) {
    throw new ImportError(
      'Il file arriva da una versione piu recente dell app. Aggiorna l app e riprova.',
    )
  }

  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS[version]
    if (!step) {
      throw new ImportError(
        `Non so leggere un archivio della versione ${version}. Serve un export piu recente.`,
      )
    }
    current = step(current)
    version += 1
    warnings.push(`Archivio aggiornato dalla versione ${version - 1} alla ${version}.`)
  }

  return { raw: { ...current, schemaVersion: SCHEMA_VERSION }, warnings }
}

/* --- Lettura completa ---------------------------------------------------- */

/** Valida (e se serve migra) un database qualunque. Non lancia mai per i dati. */
export function parseDatabase(raw: unknown, fallbackStartDate?: string): ParseResult {
  const base = seedDatabase(fallbackStartDate)
  if (!isRecord(raw)) {
    return { database: base, warnings: [] }
  }

  const migrated = migrateRaw(raw)
  const warnings = [...migrated.warnings]
  const source = migrated.raw

  const exercises = array(source.exercises)
    .map(parseExercise)
    .filter((e): e is Exercise => e !== null)
  const workouts = array(source.workouts)
    .map(parseWorkout)
    .filter((w): w is Workout => w !== null)
  const sessions = array(source.sessions)
    .map((s) => parseSession(s, warnings))
    .filter((s): s is Session => s !== null)

  const skippedExercises = array(source.exercises).length - exercises.length
  if (skippedExercises > 0) {
    warnings.push(`${skippedExercises} esercizi del file non erano leggibili e sono stati ignorati.`)
  }

  return {
    database: {
      schemaVersion: SCHEMA_VERSION,
      planVersion: int(source.planVersion, CURRENT_PLAN_VERSION, 1, 999),
      muscles: parseMuscles(source.muscles, warnings),
      exercises: exercises.length > 0 ? exercises : base.exercises,
      workouts: workouts.length > 0 ? workouts : base.workouts,
      cycle: parseCycle(source.cycle, base.cycle),
      sessions,
      settings: parseSettings(source.settings),
    },
    warnings: [...new Set(warnings)],
  }
}

/* --- Export / import ----------------------------------------------------- */

export interface ExportFile {
  app: 'registro'
  schemaVersion: number
  exportedAt: string
  database: Database
}

export function exportToJson(database: Database, now: Date = new Date()): string {
  const file: ExportFile = {
    app: 'registro',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    database,
  }
  return JSON.stringify(file, null, 2)
}

/** Legge un file di export. Accetta anche il database nudo. */
export function importFromJson(text: string): ParseResult {
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new ImportError('Il file non e un JSON valido.')
  }
  if (!isRecord(parsed)) {
    throw new ImportError('Il file non contiene un archivio di Registro.')
  }
  const payload = isRecord(parsed.database) ? parsed.database : parsed
  if (!isRecord(payload.settings) && !Array.isArray(payload.sessions)) {
    throw new ImportError('Il file non contiene un archivio di Registro.')
  }
  if (typeof parsed.schemaVersion === 'number' && !('schemaVersion' in payload)) {
    payload.schemaVersion = parsed.schemaVersion
  }
  return parseDatabase(payload)
}

/**
 * Unisce un archivio importato a quello attuale.
 * Piano e libreria restano quelli attuali, con le aggiunte che mancano;
 * delle sedute vince la versione modificata piu' di recente.
 */
export function mergeDatabases(current: Database, incoming: Database): Database {
  const exercises = [...current.exercises]
  const exerciseIds = new Set(exercises.map((e) => e.id))
  for (const exercise of incoming.exercises) {
    if (!exerciseIds.has(exercise.id)) exercises.push(exercise)
  }

  const workouts = [...current.workouts]
  const workoutIds = new Set(workouts.map((w) => w.id))
  for (const workout of incoming.workouts) {
    if (!workoutIds.has(workout.id)) workouts.push(workout)
  }

  const sessions = new Map(current.sessions.map((s) => [s.id, s]))
  for (const session of incoming.sessions) {
    const existing = sessions.get(session.id)
    if (!existing || session.updatedAt > existing.updatedAt) sessions.set(session.id, session)
  }

  return {
    ...current,
    exercises,
    workouts,
    sessions: [...sessions.values()],
  }
}
