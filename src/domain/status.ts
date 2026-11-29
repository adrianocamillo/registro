/* ==========================================================================
   Stato di un volume rispetto all'intervallo ottimale.
   Si calcola SEMPRE sul valore arrotondato che l'interfaccia mostra, cosi'
   numero e stato non possono contraddirsi.
   ========================================================================== */

import type { Muscle } from './types'

export type VolumeStatus = 'underMev' | 'under' | 'in' | 'over' | 'overMrv'

/** Classe visiva: piu' grezza dello stato, serve al colore della barra. */
export type StatusTone = 'under' | 'in' | 'over' | 'limit'

export interface StatusInfo {
  status: VolumeStatus
  tone: StatusTone
  /** Serie che mancano al minimo dell'intervallo, se sotto. */
  missing: number
  /** Serie oltre il massimo dell'intervallo, se sopra. */
  excess: number
}

/** Il numero intero che l'interfaccia mostra. */
export function roundVolume(value: number): number {
  return Math.round(value)
}

export function volumeStatus(rounded: number, muscle: Muscle): StatusInfo {
  if (rounded < muscle.mavMin) {
    return {
      status: rounded < muscle.mev ? 'underMev' : 'under',
      tone: rounded < muscle.mev ? 'limit' : 'under',
      missing: muscle.mavMin - rounded,
      excess: 0,
    }
  }
  if (rounded > muscle.mavMax) {
    return {
      status: rounded > muscle.mrv ? 'overMrv' : 'over',
      tone: rounded > muscle.mrv ? 'limit' : 'over',
      missing: 0,
      excess: rounded - muscle.mavMax,
    }
  }
  return { status: 'in', tone: 'in', missing: 0, excess: 0 }
}

export function isOutOfRange(status: VolumeStatus): boolean {
  return status !== 'in'
}

/**
 * Estremo della scala usata per disegnare la barra di un muscolo.
 * Comprende sempre MRV e il valore mostrato, con un margine.
 */
export function barScaleMax(muscle: Muscle, ...values: number[]): number {
  const highest = Math.max(muscle.mrv, muscle.mavMax, ...values.filter((v) => Number.isFinite(v)))
  return Math.max(1, Math.ceil(highest * 1.12))
}

export interface VolumeSummary {
  inRange: Muscle[]
  outOfRange: Muscle[]
  total: number
}

/** Quanti muscoli sono nel range, e quali no. Sempre sui valori arrotondati. */
export function summarizeVolume(
  muscles: Muscle[],
  valueOf: (muscle: Muscle) => number,
): VolumeSummary {
  const inRange: Muscle[] = []
  const outOfRange: Muscle[] = []
  for (const muscle of muscles) {
    const info = volumeStatus(roundVolume(valueOf(muscle)), muscle)
    if (info.status === 'in') inRange.push(muscle)
    else outOfRange.push(muscle)
  }
  return { inRange, outOfRange, total: muscles.length }
}
