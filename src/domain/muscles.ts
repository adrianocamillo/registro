/* ==========================================================================
   I muscoli e il volume di riferimento di partenza.
   Fonte dei valori: Renaissance Periodization. Sono linee guida, tutte
   modificabili in Impostazioni.
   ========================================================================== */

import type { Muscle, MuscleId } from './types'

export const MUSCLE_ORDER: MuscleId[] = [
  'chest',
  'lats',
  'frontDelts',
  'sideDelts',
  'rearDelts',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
]

export const DEFAULT_MUSCLES: Muscle[] = [
  { id: 'chest', name: 'Petto', mev: 10, mavMin: 12, mavMax: 20, mrv: 22 },
  { id: 'lats', name: 'Dorsali', mev: 10, mavMin: 14, mavMax: 22, mrv: 25 },
  { id: 'frontDelts', name: 'Deltoidi anteriori', mev: 0, mavMin: 6, mavMax: 8, mrv: 12 },
  { id: 'sideDelts', name: 'Deltoidi laterali', mev: 6, mavMin: 16, mavMax: 22, mrv: 26 },
  { id: 'rearDelts', name: 'Deltoidi posteriori', mev: 6, mavMin: 16, mavMax: 22, mrv: 26 },
  { id: 'biceps', name: 'Bicipiti', mev: 8, mavMin: 14, mavMax: 20, mrv: 26 },
  { id: 'triceps', name: 'Tricipiti', mev: 6, mavMin: 10, mavMax: 14, mrv: 18 },
  { id: 'quads', name: 'Quadricipiti', mev: 8, mavMin: 12, mavMax: 18, mrv: 20 },
  { id: 'hamstrings', name: 'Femorali', mev: 6, mavMin: 10, mavMax: 16, mrv: 20 },
  { id: 'glutes', name: 'Glutei', mev: 0, mavMin: 4, mavMax: 12, mrv: 16 },
  { id: 'calves', name: 'Polpacci', mev: 4, mavMin: 6, mavMax: 16, mrv: 24 },
]

export function muscleName(muscles: Muscle[], id: MuscleId): string {
  return muscles.find((m) => m.id === id)?.name ?? id
}
