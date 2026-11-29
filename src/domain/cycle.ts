/* ==========================================================================
   Il ciclo: da una data al giorno del ciclo, e come spostarlo.
   ========================================================================== */

import { addDays, daysBetween } from './date'
import type { Cycle, CycleDay, LocalDate } from './types'

function mod(n: number, m: number): number {
  return ((n % m) + m) % m
}

export function cycleLength(cycle: Cycle): number {
  return cycle.days.length
}

/** Posizione nel ciclo (0-based) della data indicata. */
export function cycleIndexFor(cycle: Cycle, date: LocalDate): number {
  const length = cycleLength(cycle)
  if (length === 0) return 0
  return mod(daysBetween(cycle.startDate, date), length)
}

export function cycleDayFor(cycle: Cycle, date: LocalDate): CycleDay {
  const day = cycle.days[cycleIndexFor(cycle, date)]
  return day ?? { kind: 'rest' }
}

/**
 * Sposta il ciclo in modo che `date` cada sulla posizione `targetIndex`.
 * Lo spostamento scelto e' il piu' piccolo possibile, in avanti o indietro.
 */
export function shiftCycleTo(cycle: Cycle, date: LocalDate, targetIndex: number): Cycle {
  const length = cycleLength(cycle)
  if (length === 0) return cycle
  const current = cycleIndexFor(cycle, date)
  let shift = mod(current - targetIndex, length)
  if (shift > length / 2) shift -= length
  if (shift === 0) return cycle
  return { ...cycle, startDate: addDays(cycle.startDate, shift) }
}

/** Quante volte ogni workout compare nel ciclo. */
export function workoutCountsInCycle(cycle: Cycle): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const day of cycle.days) {
    if (day.kind === 'workout') {
      counts[day.workoutId] = (counts[day.workoutId] ?? 0) + 1
    }
  }
  return counts
}

export function restDaysInCycle(cycle: Cycle): number {
  return cycle.days.filter((d) => d.kind === 'rest').length
}

/** Le date del ciclo in corso che contiene `date`, dalla prima all'ultima. */
export function currentCycleRange(
  cycle: Cycle,
  date: LocalDate,
): { from: LocalDate; to: LocalDate } {
  const length = cycleLength(cycle)
  const index = cycleIndexFor(cycle, date)
  const from = addDays(date, -index)
  return { from, to: addDays(from, Math.max(length - 1, 0)) }
}

/**
 * Costruisce i giorni di un ciclo da "quante volte ogni allenamento" e
 * "quanti giorni dura". Gli allenamenti si alternano a giro, i riposi si
 * distribuiscono il piu' regolarmente possibile.
 */
export function buildCycleDays(
  counts: Record<string, number>,
  days: number,
  order: string[],
): CycleDay[] {
  const total = Math.max(1, Math.round(days))
  const queue: string[] = []
  const remaining = new Map(order.map((id) => [id, Math.max(0, Math.round(counts[id] ?? 0))]))

  // Giro a turno: A, B, C, A, B, C, ...
  while ([...remaining.values()].some((n) => n > 0)) {
    for (const id of order) {
      const left = remaining.get(id) ?? 0
      if (left <= 0) continue
      queue.push(id)
      remaining.set(id, left - 1)
    }
  }

  const workoutDays = Math.min(queue.length, total)
  const restCount = total - workoutDays
  const restAt = new Set<number>()
  for (let k = 1; k <= restCount; k += 1) {
    restAt.add(Math.round((k * total) / restCount) - 1)
  }

  const result: CycleDay[] = []
  let next = 0
  for (let index = 0; index < total; index += 1) {
    if (restAt.has(index) || next >= workoutDays) {
      result.push({ kind: 'rest' })
    } else {
      result.push({ kind: 'workout', workoutId: queue[next]! })
      next += 1
    }
  }
  return result
}
