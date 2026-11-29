/* ==========================================================================
   IndexedDB. Le sedute stanno in un archivio proprio, cosi' il salvataggio
   automatico scrive una riga sola invece di tutto il database.
   Il resto (piano, libreria, impostazioni) e' poca roba e sta in "meta".
   ========================================================================== */

import { openDB, type IDBPDatabase } from 'idb'
import { parseDatabase, type ParseResult } from './schema'
import type { Repository } from './repository'
import { SCHEMA_VERSION, seedDatabase } from '@/domain/seed'
import { today } from '@/domain/date'
import type {
  Cycle,
  Database,
  Exercise,
  Muscle,
  Session,
  Settings,
  Workout,
} from '@/domain/types'

const IDB_VERSION = 1
const META = 'meta'
const SESSIONS = 'sessions'

type MetaKey =
  | 'schemaVersion'
  | 'planVersion'
  | 'muscles'
  | 'exercises'
  | 'workouts'
  | 'cycle'
  | 'settings'

export const REAL_DB_NAME = 'registro'
export const DEMO_DB_NAME = 'registro-demo'

export class IdbRepository implements Repository {
  private readonly name: string
  private handle: Promise<IDBPDatabase> | null = null

  constructor(name: string = REAL_DB_NAME) {
    this.name = name
  }

  private db(): Promise<IDBPDatabase> {
    this.handle ??= openDB(this.name, IDB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(META)) db.createObjectStore(META)
        if (!db.objectStoreNames.contains(SESSIONS)) {
          const store = db.createObjectStore(SESSIONS, { keyPath: 'id' })
          store.createIndex('by-date', 'date')
        }
      },
    })
    return this.handle
  }

  private async putMeta(key: MetaKey, value: unknown): Promise<void> {
    const db = await this.db()
    await db.put(META, value, key)
  }

  async load(): Promise<ParseResult> {
    const db = await this.db()
    const [schemaVersion, planVersion, muscles, exercises, workouts, cycle, settings, sessions] =
      await Promise.all([
        db.get(META, 'schemaVersion'),
        db.get(META, 'planVersion'),
        db.get(META, 'muscles'),
        db.get(META, 'exercises'),
        db.get(META, 'workouts'),
        db.get(META, 'cycle'),
        db.get(META, 'settings'),
        db.getAll(SESSIONS),
      ])

    // Primo avvio: nessun piano salvato. Si applica il seed e si scrive.
    if (!workouts || !cycle) {
      const fresh = seedDatabase(today())
      await this.replaceAll(fresh)
      return { database: fresh, warnings: [] }
    }

    const result = parseDatabase(
      { schemaVersion, planVersion, muscles, exercises, workouts, cycle, settings, sessions },
      today(),
    )

    // Se c'e' stata una migrazione, la si consolida subito.
    if (schemaVersion !== SCHEMA_VERSION) {
      await this.replaceAll(result.database)
    }

    return result
  }

  async saveMuscles(muscles: Muscle[]): Promise<void> {
    await this.putMeta('muscles', muscles)
  }

  async saveExercises(exercises: Exercise[]): Promise<void> {
    await this.putMeta('exercises', exercises)
  }

  async saveWorkouts(workouts: Workout[]): Promise<void> {
    await this.putMeta('workouts', workouts)
  }

  async saveCycle(cycle: Cycle): Promise<void> {
    await this.putMeta('cycle', cycle)
  }

  async saveSettings(settings: Settings): Promise<void> {
    await this.putMeta('settings', settings)
  }

  async putSession(session: Session): Promise<void> {
    const db = await this.db()
    await db.put(SESSIONS, session)
  }

  async deleteSession(id: string): Promise<void> {
    const db = await this.db()
    await db.delete(SESSIONS, id)
  }

  async replaceAll(database: Database): Promise<void> {
    const db = await this.db()
    const tx = db.transaction([META, SESSIONS], 'readwrite')
    const meta = tx.objectStore(META)
    const sessions = tx.objectStore(SESSIONS)
    await Promise.all([
      meta.put(SCHEMA_VERSION, 'schemaVersion'),
      meta.put(database.planVersion, 'planVersion'),
      meta.put(database.muscles, 'muscles'),
      meta.put(database.exercises, 'exercises'),
      meta.put(database.workouts, 'workouts'),
      meta.put(database.cycle, 'cycle'),
      meta.put(database.settings, 'settings'),
      sessions.clear(),
    ])
    await Promise.all(database.sessions.map((session) => sessions.put(session)))
    await tx.done
  }

  async clearAll(): Promise<void> {
    const db = await this.db()
    const tx = db.transaction([META, SESSIONS], 'readwrite')
    await Promise.all([tx.objectStore(META).clear(), tx.objectStore(SESSIONS).clear()])
    await tx.done
  }
}

/**
 * Chiede a Safari di non buttare via il database quando lo spazio stringe.
 * E' una richiesta, non una garanzia: il backup resta l'unica vera rete.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false
    if (await navigator.storage.persisted()) return true
    return await navigator.storage.persist()
  } catch {
    return false
  }
}
