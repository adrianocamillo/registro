/* ==========================================================================
   Le finestre temporali delle Statistiche. Sono tutte scorrevoli e finiscono
   oggi, cosi' ogni periodo e' confrontabile con gli altri e con gli
   intervalli ottimali (che sono settimanali).
   ========================================================================== */

import { addDays, inclusiveDayCount, maxDate } from './date'
import type { LocalDate } from './types'

export type Period = 'cycle' | 'month' | 'quarter' | 'year' | 'all'

export const PERIODS: Period[] = ['cycle', 'month', 'quarter', 'year', 'all']

export interface Window {
  period: Period
  from: LocalDate
  to: LocalDate
  /** Giorni della finestra: il divisore della normalizzazione. */
  days: number
  /**
   * Vero quando i dati disponibili coprono meno giorni della finestra
   * (per esempio nei primi giorni d'uso).
   */
  partial: boolean
}

const FIXED_LENGTHS: Record<Exclude<Period, 'cycle' | 'all'>, number> = {
  month: 30,
  quarter: 90,
  year: 365,
}

/**
 * La finestra del periodo scelto.
 * `firstDataDate` e' la data della seduta piu' vecchia: serve solo per
 * "Tutto" e per capire se i dati sono parziali.
 */
export function periodWindow(
  period: Period,
  to: LocalDate,
  cycleLength: number,
  firstDataDate: LocalDate | null,
): Window {
  if (period === 'all') {
    const from = firstDataDate ?? to
    return {
      period,
      from,
      to,
      days: Math.max(1, inclusiveDayCount(from, to)),
      partial: false,
    }
  }

  const length = period === 'cycle' ? Math.max(1, cycleLength) : FIXED_LENGTHS[period]
  const from = addDays(to, -(length - 1))
  const partial = firstDataDate === null ? false : firstDataDate > from
  return { period, from, to, days: length, partial }
}

/** La finestra immediatamente precedente, della stessa durata. */
export function previousWindow(window: Window): Window | null {
  if (window.period === 'all') return null
  const to = addDays(window.from, -1)
  const from = addDays(to, -(window.days - 1))
  return { ...window, from, to, partial: false }
}

/** Quanti giorni della finestra hanno dati disponibili. */
export function coveredDays(window: Window, firstDataDate: LocalDate | null): number {
  if (!firstDataDate) return 0
  const start = maxDate(window.from, firstDataDate)
  if (start > window.to) return 0
  return inclusiveDayCount(start, window.to)
}
