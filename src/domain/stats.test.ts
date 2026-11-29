import { describe, expect, test } from 'vitest'
import {
  allExerciseStats,
  bucketKindFor,
  consistencyStats,
  exerciseStats,
  percent,
  volumeTrend,
} from './stats'
import { T_EXERCISES, makeSession, makeSet } from './fixtures.test-helpers'
import type { Cycle } from './types'

const CYCLE: Cycle = {
  startDate: '2026-11-01',
  days: [{ kind: 'workout', workoutId: 'w1' }, { kind: 'rest' }],
}

describe('esercizi: statistiche di uno', () => {
  const sessions = [
    makeSession('2026-11-10', [makeSet('push', 8), makeSet('push', 10)]),
    makeSession('2026-11-14', [makeSet('push', 11, { variant: 'piedi alti' })]),
    makeSession('2026-11-20', [makeSet('push', 9, { variant: 'piedi alti' })]),
  ]

  test('una riga per seduta, in ordine di data', () => {
    const stats = exerciseStats(sessions, 'push', 'Push')!
    expect(stats.points.map((p) => p.date)).toEqual(['2026-11-10', '2026-11-14', '2026-11-20'])
  })

  test('la migliore serie di una seduta e il massimo, la media e la media', () => {
    const stats = exerciseStats(sessions, 'push', 'Push')!
    expect(stats.points[0]).toMatchObject({ best: 10, total: 18, average: 9, sets: 2 })
  })

  test('la migliore del periodo e il massimo assoluto, con la sua data', () => {
    const stats = exerciseStats(sessions, 'push', 'Push')!
    expect(stats.best).toBe(11)
    expect(stats.bestDate).toBe('2026-11-14')
  })

  test('la variazione confronta l ultima seduta con la prima', () => {
    // prima 10, ultima 9 -> -1
    expect(exerciseStats(sessions, 'push', 'Push')!.delta).toBe(-1)
  })

  test('il record vale a parita di variante corrente', () => {
    const stats = exerciseStats(sessions, 'push', 'Push')!
    expect(stats.currentVariant).toBe('piedi alti')
    expect(stats.recordForVariant).toBe(11)
    expect(stats.variantChanged).toBe(true)
  })

  test('senza serie registrate non c e nulla da dire', () => {
    expect(exerciseStats([makeSession('2026-11-10', [makeSet('push', null)])], 'push', 'Push')).toBeNull()
    expect(exerciseStats([], 'push', 'Push')).toBeNull()
  })

  test('usa il nome salvato nella serie', () => {
    const renamed = [makeSession('2026-11-10', [makeSet('push', 8, { exerciseName: 'Vecchio' })])]
    expect(exerciseStats(renamed, 'push', 'Push')!.name).toBe('Vecchio')
  })

  test('elenca tutti gli esercizi con dati, dal piu usato', () => {
    const list = allExerciseStats(
      [makeSession('2026-11-10', [makeSet('push', 8), makeSet('push', 9), makeSet('curl', 10)])],
      T_EXERCISES,
    )
    expect(list.map((item) => item.exerciseId)).toEqual(['push', 'curl'])
  })
})

describe('costanza', () => {
  test('separa gli slot normali dal giro finale', () => {
    const sessions = [
      makeSession('2026-11-10', [
        makeSet('push', 8),
        makeSet('curl', null),
        makeSet('curl', 10, { optional: true }),
        makeSet('curl', null, { optional: true }),
      ]),
    ]
    expect(consistencyStats(sessions, 8)).toMatchObject({
      sessions: 1,
      mainDone: 1,
      mainTotal: 2,
      optionalDone: 1,
      optionalTotal: 2,
    })
  })

  test('conta i giorni con fastidi e quante volte per tag', () => {
    const sessions = [
      makeSession('2026-11-10', [], { discomfort: ['knees'] }),
      makeSession('2026-11-12', [], { discomfort: ['knees', 'elbows'] }),
      makeSession('2026-11-14', []),
    ]
    const stats = consistencyStats(sessions, 8)
    expect(stats.discomfortDays).toHaveLength(2)
    expect(stats.tagCounts).toMatchObject({ knees: 2, elbows: 1, shoulders: 0, tendons: 0 })
  })

  test('la percentuale su zero serie e zero, non NaN', () => {
    expect(percent(0, 0)).toBe(0)
    expect(percent(1, 3)).toBe(33)
  })
})

describe('andamento del volume', () => {
  test('la larghezza delle barre dipende dal periodo', () => {
    expect(bucketKindFor('cycle')).toBe('cycle')
    expect(bucketKindFor('month')).toBe('week')
    expect(bucketKindFor('quarter')).toBe('week')
    expect(bucketKindFor('year')).toBe('month')
    expect(bucketKindFor('all')).toBe('month')
  })

  test('le barre sono in ordine, dalla piu vecchia a oggi', () => {
    const buckets = volumeTrend([], T_EXERCISES, {
      muscleId: 'chest',
      kind: 'week',
      count: 3,
      endDate: '2026-11-28',
      cycle: CYCLE,
      indirectCounting: 'half',
    })
    expect(buckets.map((b) => b.from)).toEqual(['2026-11-09', '2026-11-16', '2026-11-23'])
    expect(buckets.every((b) => b.empty)).toBe(true)
  })

  test('ogni barra e normalizzata a settimana', () => {
    // una seduta con 2 push in una settimana: 2 serie a settimana.
    const sessions = [makeSession('2026-11-25', [makeSet('push', 10), makeSet('push', 10)])]
    const buckets = volumeTrend(sessions, T_EXERCISES, {
      muscleId: 'chest',
      kind: 'week',
      count: 2,
      endDate: '2026-11-28',
      cycle: CYCLE,
      indirectCounting: 'half',
    })
    expect(buckets[1]).toMatchObject({ value: 2, empty: false })
    expect(buckets[0]).toMatchObject({ value: 0, empty: true })
  })

  test('le barre per ciclo sono lunghe quanto il ciclo', () => {
    const buckets = volumeTrend([], T_EXERCISES, {
      muscleId: 'chest',
      kind: 'cycle',
      count: 2,
      endDate: '2026-11-28',
      cycle: { startDate: '2026-11-01', days: new Array(4).fill({ kind: 'rest' }) },
      indirectCounting: 'half',
    })
    expect(buckets.every((b) => b.days === 4)).toBe(true)
  })

  test('le barre per mese seguono i mesi veri', () => {
    const buckets = volumeTrend([], T_EXERCISES, {
      muscleId: 'chest',
      kind: 'month',
      count: 3,
      endDate: '2026-11-28',
      cycle: CYCLE,
      indirectCounting: 'half',
    })
    expect(buckets.map((b) => b.from)).toEqual(['2026-09-01', '2026-10-01', '2026-11-01'])
    expect(buckets.map((b) => b.to)).toEqual(['2026-09-30', '2026-10-31', '2026-11-28'])
  })
})
