import { describe, expect, test } from 'vitest'
import {
  activeSlot,
  addSet,
  createSessionFromWorkout,
  firstSessionDate,
  lastTimeFor,
  sessionProgress,
  sessionOfDay,
  sessionsInWindow,
  setsOfSlot,
  removeSet,
  updateSet,
} from './sessions'
import { T_EXERCISES, T_WORKOUT, makeSession, makeSet } from './fixtures.test-helpers'

describe('sedute: nascita dal piano', () => {
  test('una voce di slot diventa una serie da registrare', () => {
    const s = createSessionFromWorkout(T_WORKOUT, T_EXERCISES, '2026-11-28', 1000)
    expect(s.sets).toHaveLength(3)
    expect(s.sets.every((set) => set.reps === null)).toBe(true)
    expect(s.status).toBe('draft')
  })

  test('salva l istantanea di nome e variante', () => {
    const exercises = T_EXERCISES.map((e) =>
      e.id === 'push' ? { ...e, name: 'Push oggi', variant: 'piedi alti' } : e,
    )
    const s = createSessionFromWorkout(T_WORKOUT, exercises, '2026-11-28', 1000)
    expect(s.sets[0]).toMatchObject({ exerciseName: 'Push oggi', variant: 'piedi alti' })
  })

  test('riporta se lo slot era opzionale', () => {
    const s = createSessionFromWorkout(T_WORKOUT, T_EXERCISES, '2026-11-28', 1000)
    expect(s.sets.filter((set) => set.optional)).toHaveLength(1)
  })

  test('la posizione distingue a da b', () => {
    const s = createSessionFromWorkout(T_WORKOUT, T_EXERCISES, '2026-11-28', 1000)
    expect(setsOfSlot(s, 1).map((set) => set.position)).toEqual([0, 1])
  })
})

describe('sedute: avanzamento', () => {
  test('conta solo le serie registrate', () => {
    const s = makeSession('2026-11-28', [
      makeSet('push', 10),
      makeSet('curl', null),
      makeSet('curl', null, { optional: true }),
    ])
    expect(sessionProgress(s)).toMatchObject({
      done: 1,
      total: 3,
      mainDone: 1,
      mainTotal: 2,
      optionalDone: 0,
      optionalTotal: 1,
    })
  })

  test('una serie saltata non conta come fatta', () => {
    const s = makeSession('2026-11-28', [makeSet('push', 9, { skipped: true })])
    expect(sessionProgress(s).done).toBe(0)
  })

  test('lo slot attivo e il primo non chiuso', () => {
    const s = makeSession('2026-11-28', [
      makeSet('push', 10, { slot: 1 }),
      makeSet('curl', null, { slot: 2 }),
      makeSet('curl', null, { slot: 3 }),
    ])
    expect(activeSlot(s)).toBe(2)
  })

  test('una serie saltata chiude lo slot', () => {
    const s = makeSession('2026-11-28', [
      makeSet('push', null, { slot: 1, skipped: true }),
      makeSet('curl', null, { slot: 2 }),
    ])
    expect(activeSlot(s)).toBe(2)
  })

  test('uno slot lasciato vuoto non trattiene lo slot attivo', () => {
    const s = makeSession('2026-11-28', [
      makeSet('push', 10, { slot: 1 }),
      makeSet('curl', null, { slot: 2 }),
      makeSet('curl', 8, { slot: 3 }),
      makeSet('push', null, { slot: 4 }),
    ])
    expect(activeSlot(s)).toBe(4)
  })

  test('uno slot con serie ancora vuote resta attivo finche non lo riempi', () => {
    const s = makeSession('2026-11-28', [
      makeSet('push', 10, { slot: 1 }),
      makeSet('curl', 9, { slot: 2 }),
      makeSet('curl', null, { slot: 2, position: 1 }),
      makeSet('push', null, { slot: 3 }),
    ])
    expect(activeSlot(s)).toBe(2)
  })

  test('senza nulla registrato lo slot attivo e il primo', () => {
    const s = makeSession('2026-11-28', [
      makeSet('push', null, { slot: 1 }),
      makeSet('curl', null, { slot: 2 }),
    ])
    expect(activeSlot(s)).toBe(1)
  })

  test('nessuno slot attivo se dopo l ultimo registrato non resta niente', () => {
    const s = makeSession('2026-11-28', [
      makeSet('push', null, { slot: 1 }),
      makeSet('curl', 8, { slot: 2 }),
    ])
    expect(activeSlot(s)).toBeNull()
  })

  test('nessuno slot attivo quando e tutto chiuso', () => {
    const s = makeSession('2026-11-28', [makeSet('push', 10, { slot: 1 })])
    expect(activeSlot(s)).toBeNull()
  })
})

describe('sedute: finestre e prima data', () => {
  const sessions = [
    makeSession('2026-11-10', []),
    makeSession('2026-11-20', []),
    makeSession('2026-11-28', []),
  ]

  test('filtra per intervallo, estremi inclusi', () => {
    expect(sessionsInWindow(sessions, '2026-11-20', '2026-11-28')).toHaveLength(2)
    expect(sessionsInWindow(sessions, '2026-11-21', '2026-11-27')).toHaveLength(0)
  })

  test('trova la seduta piu vecchia', () => {
    expect(firstSessionDate(sessions)).toBe('2026-11-10')
    expect(firstSessionDate([])).toBeNull()
  })
})

describe('sedute: ultima volta', () => {
  test('prende la seduta piu recente in cui l esercizio e registrato', () => {
    const sessions = [
      makeSession('2026-11-10', [makeSet('push', 8)]),
      makeSession('2026-11-20', [makeSet('push', 11)]),
      makeSession('2026-11-26', [makeSet('curl', 12)]),
    ]
    expect(lastTimeFor(sessions, 'push')).toMatchObject({ reps: 11, date: '2026-11-20' })
  })

  test('preferisce lo stesso slot, utile nei superset ripetuti', () => {
    const sessions = [
      makeSession('2026-11-20', [
        makeSet('push', 12, { slot: 2 }),
        makeSet('push', 9, { slot: 5 }),
      ]),
    ]
    expect(lastTimeFor(sessions, 'push', { slot: 5 })?.reps).toBe(9)
    expect(lastTimeFor(sessions, 'push', { slot: 2 })?.reps).toBe(12)
  })

  test('se quello slot non c era prende l ultima serie di quella seduta', () => {
    const sessions = [
      makeSession('2026-11-20', [
        makeSet('push', 12, { slot: 1 }),
        makeSet('push', 9, { slot: 2 }),
      ]),
    ]
    expect(lastTimeFor(sessions, 'push', { slot: 7 })?.reps).toBe(9)
  })

  test('esclude la seduta in corso', () => {
    const current = makeSession('2026-11-28', [makeSet('push', 20)])
    const sessions = [makeSession('2026-11-20', [makeSet('push', 11)]), current]
    expect(lastTimeFor(sessions, 'push', { excludeSessionId: current.id })?.reps).toBe(11)
  })

  test('ignora le serie vuote e saltate', () => {
    const sessions = [
      makeSession('2026-11-10', [makeSet('push', 8)]),
      makeSession('2026-11-20', [makeSet('push', null), makeSet('push', 9, { skipped: true })]),
    ]
    expect(lastTimeFor(sessions, 'push')).toMatchObject({ reps: 8, date: '2026-11-10' })
  })

  test('senza storico non c e riferimento', () => {
    expect(lastTimeFor([], 'push')).toBeNull()
  })
})

describe('sedute: modifiche immutabili', () => {
  const original = makeSession('2026-11-28', [
    makeSet('push', null, { id: 'a', slot: 1 }),
    makeSet('curl', null, { id: 'b', slot: 1 }),
    makeSet('curl', 8, { id: 'c', slot: 2 }),
  ])

  test('aggiornare una serie non tocca l originale', () => {
    const next = updateSet(original, 'a', { reps: 12 })
    expect(next.sets[0]?.reps).toBe(12)
    expect(original.sets[0]?.reps).toBeNull()
    expect(next).not.toBe(original)
  })

  test('aggiungere e togliere una serie', () => {
    const added = addSet(original, makeSet('push', 5, { id: 'd' }))
    expect(added.sets).toHaveLength(4)
    expect(removeSet(added, 'd').sets).toHaveLength(3)
    expect(original.sets).toHaveLength(3)
  })

  test('la seduta di un giorno e la piu recente di quel giorno', () => {
    const first = makeSession('2026-11-28', [], { id: 'uno', createdAt: 10 })
    const second = makeSession('2026-11-28', [], { id: 'due', createdAt: 20 })
    const other = makeSession('2026-11-27', [], { id: 'tre', createdAt: 30 })
    expect(sessionOfDay([first, second, other], '2026-11-28')?.id).toBe('due')
    expect(sessionOfDay([other], '2026-11-28')).toBeNull()
  })
})
