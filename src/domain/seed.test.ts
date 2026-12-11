import { describe, expect, test } from 'vitest'
import { cycleDayFor, cycleLength, workoutCountsInCycle } from './cycle'
import { MUSCLE_ORDER } from './muscles'
import { CURRENT_PLAN_VERSION, seedDatabase } from './seed'
import { roundVolume, volumeStatus } from './status'
import { plannedSets, volumeByMuscle } from './volume'

/**
 * Il piano non ha volumi scritti a mano: questo test fissa i valori che il
 * calcolo ricava dai pesi della libreria, cosi' una modifica al piano o a un
 * esercizio si nota subito.
 */

describe('piano di partenza', () => {
  const db = seedDatabase('2026-11-01')
  const days = cycleLength(db.cycle)
  const volume = volumeByMuscle(
    plannedSets(db.workouts, workoutCountsInCycle(db.cycle), { includeOptional: true }),
    db.exercises,
    { indirectCounting: 'half', days },
  )

  test('il ciclo dura 7 giorni, con i giorni 3 e 7 di riposo', () => {
    expect(days).toBe(7)
    expect(db.cycle.days.map((day) => (day.kind === 'rest' ? 'riposo' : day.workoutId))).toEqual([
      'parte-alta-3',
      'parte-bassa-3',
      'riposo',
      'grandi-movimenti-3',
      'spalle-braccia-3',
      'gambe-3',
      'riposo',
    ])
  })

  test('cinque allenamenti nel ciclo, sei in libreria', () => {
    expect(workoutCountsInCycle(db.cycle)).toEqual({
      'parte-alta-3': 1,
      'parte-bassa-3': 1,
      'grandi-movimenti-3': 1,
      'spalle-braccia-3': 1,
      'gambe-3': 1,
    })
    // La Parte alta 2 c'e' in libreria con zero presenze: serve alle
    // settimane da quattro allenamenti, non al ciclo di default.
    expect(db.workouts.map((w) => w.name)).toEqual([
      'Parte alta 1',
      'Parte bassa 1',
      'Grandi movimenti',
      'Spalle e braccia',
      'Parte alta 2',
      'Parte bassa 2',
    ])
    expect(workoutCountsInCycle(db.cycle)['parte-alta-bis-3'] ?? 0).toBe(0)
  })

  test('i giorni di riposo non hanno allenamento', () => {
    // Il ciclo parte il 1 novembre: il terzo e il settimo giorno sono il 3 e il 7.
    expect(cycleDayFor(db.cycle, '2026-11-03')).toEqual({ kind: 'rest' })
    expect(cycleDayFor(db.cycle, '2026-11-07')).toEqual({ kind: 'rest' })
    expect(cycleDayFor(db.cycle, '2026-11-01')).toEqual({
      kind: 'workout',
      workoutId: 'parte-alta-3',
    })
  })

  test('il piano e la versione 3', () => {
    expect(db.planVersion).toBe(CURRENT_PLAN_VERSION)
    expect(db.planVersion).toBe(3)
  })

  test('nove slot per allenamento, uno solo e il giro finale', () => {
    for (const workout of db.workouts) {
      expect(workout.slots.map((slot) => slot.number), workout.name).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8, 9,
      ])
      expect(workout.slots.filter((slot) => slot.optional).map((slot) => slot.number)).toEqual([9])
    }
  })

  test('gli slot da 1 a 8 hanno un esercizio e una serie', () => {
    for (const workout of db.workouts) {
      for (const slot of workout.slots) {
        if (slot.number === 9) continue
        expect(slot.entries, `${workout.name} slot ${slot.number}`).toHaveLength(1)
      }
    }
  })

  test('55 serie in tutto nel ciclo', () => {
    // Quante ne tocchino a ciascun giorno sta in plans.test.ts, insieme alle
    // altre regole del piano: qui conta solo che il ciclo le porti tutte.
    // Si guardano i giorni del ciclo, non la libreria: un allenamento in
    // libreria che il ciclo non usa non aggiunge serie.
    let total = 0
    for (const day of db.cycle.days) {
      if (day.kind !== 'workout') continue
      const workout = db.workouts.find((w) => w.id === day.workoutId)!
      const sets = workout.slots.flatMap((slot) => slot.entries)
      total += sets.filter((entry) => entry.exerciseId !== 'chin-tuck').length
    }
    expect(total).toBe(55)
  })

  test('Push-up e in libreria ma non in nessun allenamento', () => {
    // C'e' per quando capita di farne una serie, non perche' il piano lo chieda.
    expect(db.exercises.find((e) => e.id === 'push-up')?.name).toBe('Push-up')
    const used = new Set(
      db.workouts.flatMap((w) => w.slots.flatMap((s) => s.entries.map((e) => e.exerciseId))),
    )
    expect(used.has('push-up')).toBe(false)
  })

  test('ogni esercizio del piano e in libreria', () => {
    const used = new Set(
      db.workouts.flatMap((w) => w.slots.flatMap((s) => s.entries.map((e) => e.exerciseId))),
    )
    for (const id of used) {
      expect(db.exercises.some((e) => e.id === id), id).toBe(true)
    }
  })

  test('i volumi previsti arrotondati', () => {
    const shown = Object.fromEntries(MUSCLE_ORDER.map((id) => [id, roundVolume(volume[id].sets)]))
    expect(shown).toEqual({
      chest: 6,
      lats: 8,
      frontDelts: 5,
      sideDelts: 7,
      rearDelts: 7,
      biceps: 7,
      triceps: 6,
      quads: 8,
      hamstrings: 5,
      glutes: 7,
      calves: 6,
    })
  })

  test('il piano sta nel range solo su glutei e polpacci', () => {
    const inRange = MUSCLE_ORDER.filter((id) => {
      const muscle = db.muscles.find((m) => m.id === id)!
      return volumeStatus(roundVolume(volume[id].sets), muscle).status === 'in'
    })
    expect(inRange).toEqual(['glutes', 'calves'])
  })

  test('Chin tuck e Double crunch non entrano nel volume di nessun muscolo', () => {
    for (const id of ['chin-tuck', 'double-crunch']) {
      const exercise = db.exercises.find((e) => e.id === id)!
      expect(Object.keys(exercise.weights), id).toHaveLength(0)
    }
  })

  test('gli obiettivi di ripetizioni stanno sulle voci del piano', () => {
    const parteAlta = db.workouts.find((w) => w.id === 'parte-alta-3')!
    expect(parteAlta.slots[0]!.entries[0]).toMatchObject({
      exerciseId: 'dip',
      targetReps: '4-6',
      technique: '',
    })
    expect(parteAlta.slots[4]!.entries[0]).toMatchObject({
      exerciseId: 'triceps-extension',
      targetReps: '12-15',
      technique: 'drop set',
    })
    // Dove l'obiettivo non e' deciso, resta vuoto e modificabile dall'app.
    expect(parteAlta.slots[6]!.entries[0]!.targetReps).toBe('')
  })
})
