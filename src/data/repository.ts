/* ==========================================================================
   Il contratto del livello dati. L'app conosce solo questa interfaccia:
   domani si puo' aggiungere una sincronizzazione senza toccare le schermate.
   ========================================================================== */

import type { ParseResult } from './schema'
import type {
  Cycle,
  Database,
  Exercise,
  Muscle,
  Session,
  Settings,
  Workout,
} from '@/domain/types'

export interface Repository {
  /** Legge tutto, migra se serve, e al primo avvio applica il piano di partenza. */
  load(): Promise<ParseResult>

  saveMuscles(muscles: Muscle[]): Promise<void>
  saveExercises(exercises: Exercise[]): Promise<void>
  saveWorkouts(workouts: Workout[]): Promise<void>
  saveCycle(cycle: Cycle): Promise<void>
  saveSettings(settings: Settings): Promise<void>

  /** Scrive una sola seduta: e' l'operazione del salvataggio automatico. */
  putSession(session: Session): Promise<void>
  deleteSession(id: string): Promise<void>

  /** Sostituisce tutto l'archivio (import "Sostituisci", modalita' demo). */
  replaceAll(database: Database): Promise<void>
  /** Cancella tutto e torna al piano di partenza. */
  clearAll(): Promise<void>
}

/** Implementazione in memoria: utile per i test e come ripiego. */
export class MemoryRepository implements Repository {
  private database: Database

  constructor(database: Database) {
    this.database = database
  }

  async load(): Promise<ParseResult> {
    return { database: this.database, warnings: [] }
  }

  async saveMuscles(muscles: Muscle[]): Promise<void> {
    this.database = { ...this.database, muscles }
  }

  async saveExercises(exercises: Exercise[]): Promise<void> {
    this.database = { ...this.database, exercises }
  }

  async saveWorkouts(workouts: Workout[]): Promise<void> {
    this.database = { ...this.database, workouts }
  }

  async saveCycle(cycle: Cycle): Promise<void> {
    this.database = { ...this.database, cycle }
  }

  async saveSettings(settings: Settings): Promise<void> {
    this.database = { ...this.database, settings }
  }

  async putSession(session: Session): Promise<void> {
    const sessions = this.database.sessions.filter((s) => s.id !== session.id)
    this.database = { ...this.database, sessions: [...sessions, session] }
  }

  async deleteSession(id: string): Promise<void> {
    this.database = {
      ...this.database,
      sessions: this.database.sessions.filter((s) => s.id !== id),
    }
  }

  async replaceAll(database: Database): Promise<void> {
    this.database = database
  }

  async clearAll(): Promise<void> {
    this.database = { ...this.database, sessions: [] }
  }
}
