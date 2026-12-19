import { describe, expect, test } from 'vitest'
import {
  addExercise,
  addSet,
  lastWeightFor,
  newSessionFor,
  withRememberedWeights,
  extraSlotNumber,
  createSessionFromWorkout,
  firstSessionDate,
  lastTimeFor,
  sessionProgress,
  sessionOfDay,
  sessionsInWindow,
  setsOfSlot,
  slotNumbers,
  isExtraSlot,
  removeSet,
  updateSet,
} from './sessions'
import { T_EXERCISES, T_WORKOUT, makeSession, makeSet } from './fixtures.test-helpers'
import type { Session } from './types'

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
})

describe('sedute: esercizi aggiunti durante l allenamento', () => {
  const base = createSessionFromWorkout(T_WORKOUT, T_EXERCISES, '2026-11-28', 1000)
  const neck = T_EXERCISES.find((e) => e.id === 'neck')!

  test('finiscono in uno slot dopo quelli del piano', () => {
    expect(extraSlotNumber(base)).toBe(3)
    const next = addExercise(base, neck)
    expect(slotNumbers(next)).toEqual([1, 2, 3])
    expect(extraSlotNumber(next)).toBe(3)
    expect(setsOfSlot(next, 3)).toHaveLength(1)
  })

  test('la serie aggiunta non risulta prevista dal piano', () => {
    const added = setsOfSlot(addExercise(base, neck), 3)[0]!
    expect(added).toMatchObject({
      exerciseId: 'neck',
      exerciseName: 'Neck',
      plannedExerciseId: null,
      reps: null,
      optional: false,
      targetReps: '',
    })
  })

  test('lo stesso esercizio aggiunto due volte fa due serie', () => {
    const twice = addExercise(addExercise(base, neck), neck)
    expect(setsOfSlot(twice, 3).map((s) => s.position)).toEqual([0, 1])
    expect(slotNumbers(twice)).toEqual([1, 2, 3])
    expect(isExtraSlot(twice, 3)).toBe(true)
    expect(isExtraSlot(twice, 1)).toBe(false)
  })

  test('un esercizio aggiunto entra nel conteggio solo quando lo fai', () => {
    const added = addExercise(base, neck)
    // Aggiunto e lasciato vuoto: nel conto e' come se non ci fosse.
    expect(sessionProgress(added).total).toBe(sessionProgress(base).total)

    const setId = setsOfSlot(added, 3)[0]!.id
    const fatta = updateSet(added, setId, { reps: 12 })
    expect(sessionProgress(fatta)).toMatchObject({
      done: 1,
      total: sessionProgress(base).total + 1,
    })
  })

  test('la seduta di partenza non cambia', () => {
    const before = base.sets.length
    addExercise(base, neck)
    expect(base.sets).toHaveLength(before)
  })
})

describe('sedute: zero ripetizioni vuol dire non fatta', () => {
  test('una serie a zero non conta come fatta', () => {
    const s = makeSession('2026-11-28', [makeSet('push', 0), makeSet('curl', 10)])
    expect(sessionProgress(s)).toMatchObject({ done: 1, total: 2 })
  })

  test('una serie a zero non diventa il riferimento ultima volta', () => {
    const sessions = [
      makeSession('2026-11-20', [makeSet('push', 8)]),
      makeSession('2026-11-27', [makeSet('push', 0)]),
    ]
    expect(lastTimeFor(sessions, 'push')).toMatchObject({ reps: 8, date: '2026-11-20' })
  })

  test('un esercizio aggiunto e lasciato a zero sparisce dal conto', () => {
    const base = createSessionFromWorkout(T_WORKOUT, T_EXERCISES, '2026-11-28', 1000)
    const neck = T_EXERCISES.find((e) => e.id === 'neck')!
    const added = addExercise(base, neck)
    const setId = setsOfSlot(added, 3)[0]!.id
    const azzerata = updateSet(added, setId, { reps: 0 })
    expect(sessionProgress(azzerata).total).toBe(sessionProgress(base).total)
    expect(sessionProgress(azzerata).done).toBe(0)
  })
})

describe('sedute: i chili si ricordano da soli', () => {
  const database = (sessions: Session[]) => ({ exercises: T_EXERCISES, sessions })

  test('una seduta nuova parte coi chili dell ultima volta', () => {
    const prima = makeSession('2026-11-20', [makeSet('push', 8, { weight: 10 })])
    const s = newSessionFor(database([prima]), T_WORKOUT, '2026-11-28', 1000)
    const pesi = s.sets.map((set) => [set.exerciseId, set.weight])
    expect(pesi).toEqual([
      ['push', 10],
      ['curl', null],
      ['curl', null],
    ])
  })

  test('vale l ultima volta, non la prima', () => {
    const sessions = [
      makeSession('2026-11-10', [makeSet('push', 8, { weight: 10 })]),
      makeSession('2026-11-20', [makeSet('push', 8, { weight: 15 })]),
    ]
    expect(lastWeightFor(sessions, 'push')).toBe(15)
  })

  test('guarda solo indietro nel tempo', () => {
    const dopo = makeSession('2026-12-01', [makeSet('push', 8, { weight: 20 })])
    expect(lastWeightFor([dopo], 'push', { before: '2026-11-28' })).toBe(null)
  })

  test('senza una volta prima il campo resta vuoto', () => {
    expect(lastWeightFor([], 'push')).toBe(null)
    expect(lastWeightFor([makeSession('2026-11-20', [makeSet('curl', 8, { weight: 10 })])], 'push'))
      .toBe(null)
  })

  test('bastano i chili scritti: non serve aver fatto la serie', () => {
    const lasciata = makeSession('2026-11-20', [makeSet('push', null, { weight: 10 })])
    expect(lastWeightFor([lasciata], 'push')).toBe(10)
  })

  test('i chili gia scritti non si toccano', () => {
    const prima = makeSession('2026-11-20', [makeSet('push', 8, { weight: 10 })])
    const oggi = makeSession('2026-11-28', [makeSet('push', null, { weight: 25 })])
    expect(withRememberedWeights(oggi, [prima]).sets[0]?.weight).toBe(25)
  })

  test('un esercizio aggiunto durante la seduta puo partire coi suoi chili', () => {
    const base = createSessionFromWorkout(T_WORKOUT, T_EXERCISES, '2026-11-28', 1000)
    const neck = T_EXERCISES.find((e) => e.id === 'neck')!
    expect(setsOfSlot(addExercise(base, neck, 6), 3)[0]?.weight).toBe(6)
    expect(setsOfSlot(addExercise(base, neck), 3)[0]?.weight).toBe(null)
  })

  test('la seduta di partenza non cambia', () => {
    const prima = makeSession('2026-11-20', [makeSet('push', 8, { weight: 10 })])
    const oggi = makeSession('2026-11-28', [makeSet('push', null)])
    withRememberedWeights(oggi, [prima])
    expect(oggi.sets[0]?.weight).toBe(null)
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

describe('sedute: ultima volta, con gli stessi chili', () => {
  test('a 10 kg ricorda le ripetizioni dei 10 kg, senza peso quelle senza peso', () => {
    const sessions = [
      makeSession('2026-12-10', [
        makeSet('pike', 7, { slot: 1, weight: 10 }),
        makeSet('pike', 13, { slot: 2, weight: null }),
      ]),
    ]
    expect(lastTimeFor(sessions, 'pike', { weight: 10 })?.reps).toBe(7)
    expect(lastTimeFor(sessions, 'pike', { weight: null })?.reps).toBe(13)
  })

  test('una seduta vecchia con quei chili batte una recente con altri', () => {
    // Il peso viene prima della data: a 10 kg l'ultima volta e' il 1 dicembre,
    // anche se il 15 l'esercizio e' stato fatto a corpo libero.
    const sessions = [
      makeSession('2026-12-01', [makeSet('pike', 7, { weight: 10 })]),
      makeSession('2026-12-15', [makeSet('pike', 14, { weight: null })]),
    ]
    expect(lastTimeFor(sessions, 'pike', { weight: 10 })).toMatchObject({
      reps: 7,
      date: '2026-12-01',
    })
    expect(lastTimeFor(sessions, 'pike', { weight: null })).toMatchObject({
      reps: 14,
      date: '2026-12-15',
    })
  })

  test('con chili mai usati non c e riferimento, anche se l esercizio e vecchio', () => {
    const sessions = [makeSession('2026-12-01', [makeSet('pike', 7, { weight: 10 })])]
    expect(lastTimeFor(sessions, 'pike', { weight: 12 })).toBeNull()
    expect(lastTimeFor(sessions, 'pike', { weight: null })).toBeNull()
    // Senza chiedere i chili resta quello di prima: niente filtro, niente cambio.
    expect(lastTimeFor(sessions, 'pike')?.reps).toBe(7)
  })

  test('a parita di chili vale ancora lo stesso slot', () => {
    const sessions = [
      makeSession('2026-12-10', [
        makeSet('pike', 12, { slot: 2, weight: 10 }),
        makeSet('pike', 9, { slot: 5, weight: 10 }),
        makeSet('pike', 20, { slot: 5, weight: null }),
      ]),
    ]
    expect(lastTimeFor(sessions, 'pike', { slot: 5, weight: 10 })?.reps).toBe(9)
    expect(lastTimeFor(sessions, 'pike', { slot: 2, weight: 10 })?.reps).toBe(12)
    expect(lastTimeFor(sessions, 'pike', { slot: 5, weight: null })?.reps).toBe(20)
  })

  test('i chili ereditati dall ultima volta portano con se le loro ripetizioni', () => {
    // E' quello che succede aprendo una seduta: il campo nasce gia' pieno, e
    // il riferimento che compare accanto e' quello di quel peso li'.
    const storico = [makeSession('2026-12-01', [makeSet('push', 7, { weight: 10 })])]
    const oggi = makeSession('2026-12-08', [makeSet('push', null)], { status: 'draft' })
    const pronta = withRememberedWeights(oggi, storico)
    expect(pronta.sets[0]!.weight).toBe(10)
    expect(lastTimeFor(storico, 'push', { weight: pronta.sets[0]!.weight })?.reps).toBe(7)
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
