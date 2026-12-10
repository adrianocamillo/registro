import { describe, expect, test } from 'vitest'
import { loggedSets, plannedSets, volumeByMuscle } from './volume'
import { T_EXERCISES, T_WORKOUT, makeSession, makeSet } from './fixtures.test-helpers'
import type { CountedSet } from './volume'

/* Fixture: push (petto 1, bicipiti 0.5), curl (bicipiti 1), neck (nessuno). */

const FOUR_PUSH_TWO_CURL: CountedSet[] = [
  { exerciseId: 'push', reps: 10 },
  { exerciseId: 'push', reps: 10 },
  { exerciseId: 'push', reps: 10 },
  { exerciseId: 'push', reps: 10 },
  { exerciseId: 'curl', reps: 8 },
  { exerciseId: 'curl', reps: 8 },
]

describe('volume: pesi e serie indirette', () => {
  test('conta le indirette a metà', () => {
    // petto: 4 serie dirette. bicipiti: 4 x 0.5 + 2 x 1 = 4.
    const v = volumeByMuscle(FOUR_PUSH_TWO_CURL, T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.chest.rawSets).toBe(4)
    expect(v.biceps.rawSets).toBe(4)
  })

  test('esclude le indirette quando non devono contare', () => {
    // bicipiti: restano solo i 2 curl diretti.
    const v = volumeByMuscle(FOUR_PUSH_TWO_CURL, T_EXERCISES, {
      indirectCounting: 'none',
      days: 7,
    })
    expect(v.chest.rawSets).toBe(4)
    expect(v.biceps.rawSets).toBe(2)
  })

  test('un esercizio senza muscoli non entra nel volume', () => {
    const v = volumeByMuscle([{ exerciseId: 'neck', reps: 20 }], T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.chest.rawSets).toBe(0)
    expect(v.biceps.rawSets).toBe(0)
  })

  test('un esercizio che non esiste piu viene ignorato', () => {
    const v = volumeByMuscle([{ exerciseId: 'sparito', reps: 10 }], T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.chest.rawSets).toBe(0)
  })

  test('tutti gli 11 muscoli sono presenti, anche a zero', () => {
    const v = volumeByMuscle([], T_EXERCISES, { indirectCounting: 'half', days: 7 })
    expect(Object.keys(v)).toHaveLength(11)
    expect(v.calves.sets).toBe(0)
  })
})

describe('volume: normalizzazione a settimana', () => {
  test('su 7 giorni il valore non cambia', () => {
    const v = volumeByMuscle(FOUR_PUSH_TWO_CURL, T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.chest.sets).toBe(4)
  })

  test('su 14 giorni il valore si dimezza', () => {
    // 4 serie in 14 giorni = 2 serie a settimana.
    const v = volumeByMuscle(FOUR_PUSH_TWO_CURL, T_EXERCISES, {
      indirectCounting: 'half',
      days: 14,
    })
    expect(v.chest.sets).toBe(2)
    expect(v.biceps.sets).toBe(2)
  })

  test('su 8 giorni (il ciclo) tiene i decimali', () => {
    // 4 / 8 * 7 = 3.5
    const v = volumeByMuscle(FOUR_PUSH_TWO_CURL, T_EXERCISES, {
      indirectCounting: 'half',
      days: 8,
    })
    expect(v.chest.sets).toBeCloseTo(3.5, 10)
  })

  test('con zero giorni non divide per zero', () => {
    const v = volumeByMuscle(FOUR_PUSH_TWO_CURL, T_EXERCISES, {
      indirectCounting: 'half',
      days: 0,
    })
    expect(v.chest.sets).toBe(0)
    expect(v.chest.rawSets).toBe(4)
  })
})

describe('volume: ripetizioni', () => {
  test('le ripetizioni usano lo stesso peso delle serie', () => {
    // petto: 4 x 1 x 10 = 40 in 7 giorni.
    // bicipiti: 4 x 0.5 x 10 + 2 x 1 x 8 = 20 + 16 = 36.
    const v = volumeByMuscle(FOUR_PUSH_TWO_CURL, T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.chest.reps).toBe(40)
    expect(v.biceps.reps).toBe(36)
  })

  test('una serie senza ripetizioni conta come serie ma non come ripetizioni', () => {
    const v = volumeByMuscle([{ exerciseId: 'push', reps: null }], T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.chest.rawSets).toBe(1)
    expect(v.chest.rawReps).toBe(0)
  })
})

describe('volume: contributi per esercizio', () => {
  test('elenca gli esercizi che contribuiscono, dal piu grande', () => {
    const v = volumeByMuscle(FOUR_PUSH_TWO_CURL, T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.biceps.contributions.map((c) => [c.exerciseId, c.rawSets])).toEqual([
      ['curl', 2],
      ['push', 2],
    ])
    expect(v.chest.contributions).toHaveLength(1)
    expect(v.chest.contributions[0]).toMatchObject({ exerciseId: 'push', weight: 1, rawSets: 4 })
  })

  test('la somma dei contributi e il totale del muscolo', () => {
    const v = volumeByMuscle(FOUR_PUSH_TWO_CURL, T_EXERCISES, {
      indirectCounting: 'half',
      days: 11,
    })
    const sum = v.biceps.contributions.reduce((s, c) => s + c.sets, 0)
    expect(sum).toBeCloseTo(v.biceps.sets, 10)
  })
})

describe('volume previsto: dal piano', () => {
  test('ogni voce di slot vale una serie, moltiplicata per le volte nel ciclo', () => {
    // 2 volte: push x2, curl x2 (slot 1) + curl x2 (slot 2 opzionale) = 6 serie.
    const sets = plannedSets([T_WORKOUT], { w1: 2 }, { includeOptional: true })
    expect(sets).toHaveLength(6)
  })

  test('senza gli slot opzionali le serie sono meno', () => {
    const sets = plannedSets([T_WORKOUT], { w1: 2 }, { includeOptional: false })
    expect(sets).toHaveLength(4)
  })

  test('un workout che non e nel ciclo non conta', () => {
    expect(plannedSets([T_WORKOUT], {}, { includeOptional: true })).toHaveLength(0)
    expect(plannedSets([T_WORKOUT], { w1: 0 }, { includeOptional: true })).toHaveLength(0)
  })

  test('il volume previsto su un ciclo di 8 giorni', () => {
    // petto: push x2 = 2 serie -> 2 / 8 * 7 = 1.75
    // bicipiti: push x2 x0.5 + curl x4 = 1 + 4 = 5 -> 5 / 8 * 7 = 4.375
    const sets = plannedSets([T_WORKOUT], { w1: 2 }, { includeOptional: true })
    const v = volumeByMuscle(sets, T_EXERCISES, { indirectCounting: 'half', days: 8 })
    expect(v.chest.sets).toBeCloseTo(1.75, 10)
    expect(v.biceps.sets).toBeCloseTo(4.375, 10)
  })

  test('gli slot opzionali esclusi cambiano il previsto', () => {
    // bicipiti: push x2 x0.5 + curl x2 = 3 -> 3 / 8 * 7 = 2.625
    const sets = plannedSets([T_WORKOUT], { w1: 2 }, { includeOptional: false })
    const v = volumeByMuscle(sets, T_EXERCISES, { indirectCounting: 'half', days: 8 })
    expect(v.biceps.sets).toBeCloseTo(2.625, 10)
  })
})

describe('volume registrato: dallo storico', () => {
  test('salta le serie vuote, quelle saltate e quelle a zero', () => {
    const session = makeSession('2026-11-28', [
      makeSet('push', 10),
      makeSet('push', null),
      makeSet('push', 9, { skipped: true }),
      makeSet('push', 0),
      makeSet('curl', 8),
    ])
    const sets = loggedSets([session])
    expect(sets).toHaveLength(2)
    expect(sets.map((s) => s.exerciseId)).toEqual(['push', 'curl'])
  })

  test('una serie a zero non aggiunge volume', () => {
    const session = makeSession('2026-11-28', [makeSet('push', 0)])
    const v = volumeByMuscle(loggedSets([session]), T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.chest.rawSets).toBe(0)
    expect(v.chest.contributions).toEqual([])
  })

  test('conta l esercizio davvero eseguito, non quello previsto', () => {
    const session = makeSession('2026-11-28', [
      makeSet('curl', 12, { plannedExerciseId: 'push', exerciseName: 'Curl' }),
    ])
    const v = volumeByMuscle(loggedSets([session]), T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.chest.rawSets).toBe(0)
    expect(v.biceps.rawSets).toBe(1)
  })

  test('usa il nome salvato nella serie, non quello attuale della libreria', () => {
    const session = makeSession('2026-11-28', [
      makeSet('push', 10, { exerciseName: 'Push (vecchio nome)' }),
    ])
    const v = volumeByMuscle(loggedSets([session]), T_EXERCISES, {
      indirectCounting: 'half',
      days: 7,
    })
    expect(v.chest.contributions[0]?.name).toBe('Push (vecchio nome)')
  })

  test('senza sedute il volume e zero', () => {
    const v = volumeByMuscle(loggedSets([]), T_EXERCISES, { indirectCounting: 'half', days: 7 })
    expect(v.chest.sets).toBe(0)
    expect(v.chest.contributions).toEqual([])
  })
})
