import { describe, expect, test } from 'vitest'
import {
  buildCycleDays,
  currentCycleRange,
  cycleDayFor,
  cycleIndexFor,
  restDaysInCycle,
  shiftCycleTo,
  workoutCountsInCycle,
} from './cycle'
import type { Cycle } from './types'

// Ciclo di 4 giorni: A, B, riposo, A.
const CYCLE: Cycle = {
  startDate: '2026-11-23',
  days: [
    { kind: 'workout', workoutId: 'a' },
    { kind: 'workout', workoutId: 'b' },
    { kind: 'rest' },
    { kind: 'workout', workoutId: 'a' },
  ],
}

describe('ciclo: data verso giorno', () => {
  test('il primo giorno e la posizione 0', () => {
    expect(cycleIndexFor(CYCLE, '2026-11-23')).toBe(0)
  })

  test('gira in tondo', () => {
    expect(cycleIndexFor(CYCLE, '2026-11-26')).toBe(3)
    expect(cycleIndexFor(CYCLE, '2026-11-27')).toBe(0)
    expect(cycleIndexFor(CYCLE, '2026-11-28')).toBe(1)
  })

  test('funziona anche prima della data di inizio', () => {
    expect(cycleIndexFor(CYCLE, '2026-11-22')).toBe(3)
    expect(cycleIndexFor(CYCLE, '2026-11-19')).toBe(0)
  })

  test('regge il cambio di ora legale', () => {
    const spring: Cycle = { ...CYCLE, startDate: '2026-03-27' }
    expect(cycleIndexFor(spring, '2026-03-30')).toBe(3)
    expect(cycleIndexFor(spring, '2026-03-31')).toBe(0)
  })

  test('restituisce il giorno del ciclo', () => {
    expect(cycleDayFor(CYCLE, '2026-11-25')).toEqual({ kind: 'rest' })
    expect(cycleDayFor(CYCLE, '2026-11-24')).toEqual({ kind: 'workout', workoutId: 'b' })
  })
})

describe('ciclo: spostamento', () => {
  test('sposta in avanti di un giorno quando basta un giorno', () => {
    // 2026-11-24 e la posizione 1: lo voglio sulla posizione 0.
    const moved = shiftCycleTo(CYCLE, '2026-11-24', 0)
    expect(cycleIndexFor(moved, '2026-11-24')).toBe(0)
    expect(moved.startDate).toBe('2026-11-24')
  })

  test('scegli lo spostamento piu piccolo, anche indietro', () => {
    // posizione 0 -> 1 si ottiene tornando indietro di un giorno.
    const moved = shiftCycleTo(CYCLE, '2026-11-23', 1)
    expect(cycleIndexFor(moved, '2026-11-23')).toBe(1)
    expect(moved.startDate).toBe('2026-11-22')
  })

  test('non cambia nulla se e gia al posto giusto', () => {
    expect(shiftCycleTo(CYCLE, '2026-11-23', 0)).toBe(CYCLE)
  })

  test('lo spostamento non altera la lista dei giorni', () => {
    const moved = shiftCycleTo(CYCLE, '2026-11-28', 2)
    expect(moved.days).toEqual(CYCLE.days)
  })
})

describe('ciclo: conteggi', () => {
  test('conta le ripetizioni di ogni workout', () => {
    expect(workoutCountsInCycle(CYCLE)).toEqual({ a: 2, b: 1 })
  })

  test('conta i giorni di riposo', () => {
    expect(restDaysInCycle(CYCLE)).toBe(1)
  })

  test('il ciclo in corso parte dal suo primo giorno', () => {
    expect(currentCycleRange(CYCLE, '2026-11-25')).toEqual({
      from: '2026-11-23',
      to: '2026-11-26',
    })
  })
})

describe('ciclo: costruzione da conteggi', () => {
  test('ricostruisce il ciclo di partenza: 3 allenamenti x2 in 8 giorni', () => {
    const days = buildCycleDays({ a: 2, b: 2, c: 2 }, 8, ['a', 'b', 'c'])
    expect(days).toEqual([
      { kind: 'workout', workoutId: 'a' },
      { kind: 'workout', workoutId: 'b' },
      { kind: 'workout', workoutId: 'c' },
      { kind: 'rest' },
      { kind: 'workout', workoutId: 'a' },
      { kind: 'workout', workoutId: 'b' },
      { kind: 'workout', workoutId: 'c' },
      { kind: 'rest' },
    ])
  })

  test('senza riposi riempie tutti i giorni', () => {
    const days = buildCycleDays({ a: 2, b: 1 }, 3, ['a', 'b'])
    expect(days.filter((d) => d.kind === 'rest')).toHaveLength(0)
    expect(days).toHaveLength(3)
  })

  test('con piu allenamenti che giorni taglia a fine ciclo', () => {
    expect(buildCycleDays({ a: 10 }, 3, ['a'])).toHaveLength(3)
  })

  test('senza allenamenti e tutto riposo', () => {
    expect(buildCycleDays({}, 4, ['a'])).toEqual([
      { kind: 'rest' },
      { kind: 'rest' },
      { kind: 'rest' },
      { kind: 'rest' },
    ])
  })

  test('i conteggi tornano uguali dopo il giro completo', () => {
    const days = buildCycleDays({ a: 3, b: 2 }, 7, ['a', 'b'])
    expect(workoutCountsInCycle({ startDate: '2026-11-01', days })).toEqual({ a: 3, b: 2 })
  })
})
