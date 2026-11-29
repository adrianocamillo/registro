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
