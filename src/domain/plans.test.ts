import { describe, expect, test } from 'vitest'
import { buildCycleDays, workoutCountsInCycle } from './cycle'
import { SEED_EXERCISES } from './exercises'
import { MUSCLE_ORDER } from './muscles'
import { PLAN_2, PLAN_3, PLANS, type Plan } from './plans'
import { roundVolume } from './status'
import { plannedSets, volumeByMuscle } from './volume'
import type { MuscleId, Workout } from './types'

/**
 * Il piano 3 ridistribuisce due giorni: gli esercizi sono gli stessi, il
 * volume settimanale non deve muoversi di un millimetro. Questi test tengono
 * ferma quella promessa, che a occhio non si verifica.
 *
 * Poi c'e' la Parte alta 2, che sta in libreria senza entrare nel ciclo di
 * default: i suoi test dicono cosa chiede e quanto volume fa la settimana da
 * quattro allenamenti, due parti alte e due parti basse.
 */

/** Gli allenamenti della settimana da quattro: due parti alte, due parti basse. */
const QUATTRO = ['parte-alta-3', 'parte-bassa-3', 'parte-alta-bis-3', 'gambe-3']

/** Il volume settimanale per muscolo che un piano produce, muscolo per muscolo. */
function weeklyVolume(plan: Plan): Record<MuscleId, number> {
  const cycle = { startDate: '2026-11-01', days: plan.cycleDays }
  const sets = plannedSets(plan.workouts, workoutCountsInCycle(cycle), { includeOptional: true })
  const volume = volumeByMuscle(sets, SEED_EXERCISES, {
    indirectCounting: 'half',
    days: plan.cycleDays.length,
  })
  return Object.fromEntries(MUSCLE_ORDER.map((id) => [id, volume[id].sets])) as Record<
    MuscleId,
    number
  >
}

/** Il volume settimanale di certi allenamenti, uno a testa, su `days` giorni. */
function volumeOf(workoutIds: string[], days: number): Record<MuscleId, number> {
  const counts = Object.fromEntries(workoutIds.map((id) => [id, 1]))
  const sets = plannedSets(PLAN_3.workouts, counts, { includeOptional: true })
  const volume = volumeByMuscle(sets, SEED_EXERCISES, { indirectCounting: 'half', days })
  return Object.fromEntries(MUSCLE_ORDER.map((id) => [id, volume[id].sets])) as Record<
    MuscleId,
    number
  >
}

/** Le serie di un allenamento, senza i chin-tuck che non sono allenamento. */
function countedSets(workout: Workout): number {
  return workout.slots
    .flatMap((slot) => slot.entries)
    .filter((entry) => entry.exerciseId !== 'chin-tuck').length
}

/** Le serie di un gruppo di allenamenti, una volta a testa. */
function setsOf(plan: Plan, workoutIds: string[]): number {
  return workoutIds.reduce(
    (total, id) => total + countedSets(plan.workouts.find((w) => w.id === id)!),
    0,
  )
}

/** Vero se l'allenamento tocca il muscolo, anche solo in indiretta. */
function works(workout: Workout, muscle: MuscleId): boolean {
  return workout.slots
    .flatMap((slot) => slot.entries)
    .some((entry) => {
      const exercise = SEED_EXERCISES.find((e) => e.id === entry.exerciseId)
      return (exercise?.weights[muscle] ?? 0) > 0
    })
}

describe('piano 3: stesso volume, distribuito diversamente', () => {
  const volume = weeklyVolume(PLAN_3)

  test('il volume settimanale per muscolo e quello di sempre', () => {
    const shown = Object.fromEntries(MUSCLE_ORDER.map((id) => [id, roundVolume(volume[id])]))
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

  test('muscolo per muscolo, il piano 3 da gli stessi totali del piano 2', () => {
    // Non arrotondati: un decimo di differenza sarebbe gia' una modifica.
    expect(weeklyVolume(PLAN_3)).toEqual(weeklyVolume(PLAN_2))
  })

  test('le serie per giorno, senza contare i chin-tuck', () => {
    const perWorkout = Object.fromEntries(
      PLAN_3.workouts.map((workout) => [workout.name, countedSets(workout)]),
    )
    expect(perWorkout).toEqual({
      'Parte alta 1': 11,
      'Parte bassa 1': 11,
      'Grandi movimenti': 12,
      'Spalle e braccia': 10,
      'Parte alta 2': 11,
      'Parte bassa 2': 11,
    })
  })

  test('il ciclo di default porta 55 serie, come sempre', () => {
    // Si contano i giorni del ciclo, non la libreria: la Parte alta 2 c'e' in
    // libreria ma non nel ciclo, e non deve far salire il totale.
    const inCycle = PLAN_3.cycleDays.flatMap((day) =>
      day.kind === 'workout' ? [day.workoutId] : [],
    )
    expect(setsOf(PLAN_3, inCycle)).toBe(55)
  })

  test('nessun allenamento si chiama piu Gambe, e l ordine della libreria e questo', () => {
    // L'ordine conta: il Calcolatore ci costruisce sopra il ciclo, a giro.
    expect(PLAN_3.workouts.map((w) => w.name)).toEqual([
      'Parte alta 1',
      'Parte bassa 1',
      'Grandi movimenti',
      'Spalle e braccia',
      'Parte alta 2',
      'Parte bassa 2',
    ])
  })

  test('Spalle e braccia non tocca ne petto ne deltoidi anteriori', () => {
    const spalle = PLAN_3.workouts.find((w) => w.id === 'spalle-braccia-3')!
    expect(works(spalle, 'chest')).toBe(false)
    expect(works(spalle, 'frontDelts')).toBe(false)
  })

  test('petto e deltoidi anteriori non capitano due giorni di fila', () => {
    // Il ciclo gira: dopo l'ultimo giorno viene di nuovo il primo.
    const pushes = PLAN_3.cycleDays.map((day) => {
      if (day.kind !== 'workout') return false
      const workout = PLAN_3.workouts.find((w) => w.id === day.workoutId)!
      return works(workout, 'chest') || works(workout, 'frontDelts')
    })
    for (let index = 0; index < pushes.length; index += 1) {
      const next = (index + 1) % pushes.length
      expect(pushes[index] && pushes[next], `giorni ${index + 1} e ${next + 1}`).toBe(false)
    }
  })

  test('gli slot da 1 a 8 hanno una voce sola, il nono e il giro finale', () => {
    for (const workout of PLAN_3.workouts) {
      expect(workout.slots.map((slot) => slot.number), workout.name).toEqual([
        1, 2, 3, 4, 5, 6, 7, 8, 9,
      ])
      for (const slot of workout.slots) {
        if (slot.number === 9) continue
        expect(slot.entries, `${workout.name} slot ${slot.number}`).toHaveLength(1)
      }
      expect(
        workout.slots.filter((slot) => slot.optional).map((slot) => slot.number),
        workout.name,
      ).toEqual([9])
    }
  })

  test('ogni esercizio del piano e in libreria', () => {
    const used = new Set(
      PLAN_3.workouts.flatMap((w) => w.slots.flatMap((s) => s.entries.map((e) => e.exerciseId))),
    )
    for (const id of used) {
      expect(
        SEED_EXERCISES.some((e) => e.id === id),
        id,
      ).toBe(true)
    }
  })
})

describe('Parte alta 2: in libreria, fuori dal ciclo', () => {
  const parteAlta2 = PLAN_3.workouts.find((w) => w.id === 'parte-alta-bis-3')!

  test('e in libreria ma il ciclo di default non la usa', () => {
    const cycle = { startDate: '2026-11-01', days: PLAN_3.cycleDays }
    expect(workoutCountsInCycle(cycle)['parte-alta-bis-3'] ?? 0).toBe(0)
  })

  test('gli slot sono quelli del piano, e sono 11 serie', () => {
    expect(parteAlta2.name).toBe('Parte alta 2')
    expect(parteAlta2.subtitle).toBe('Petto, dorsali, spalle, bicipiti')

    const primi = parteAlta2.slots.slice(0, 8).map((slot) => {
      const entry = slot.entries[0]!
      return [slot.number, entry.exerciseId, entry.targetReps, entry.technique]
    })
    expect(primi).toEqual([
      [1, 'decline-push-up', '10-12', ''],
      [2, 'australian-pull-up', '10-12', ''],
      [3, 'pike-push-up', '', ''],
      [4, 'band-row-45', '10-12', ''],
      [5, 'decline-push-up', '10-12', ''],
      [6, 'australian-pull-up', '10-12', ''],
      [7, 'decline-push-up', '10-12', ''],
      [8, 'bicep-curl', '12-15', 'myo-reps'],
    ])
    expect(parteAlta2.slots.slice(0, 8).every((slot) => slot.entries.length === 1)).toBe(true)

    const finale = parteAlta2.slots[8]!
    expect(finale.number).toBe(9)
    expect(finale.optional).toBe(true)
    expect(finale.entries.map((entry) => [entry.exerciseId, entry.targetReps])).toEqual([
      ['band-row-45', '10-12'],
      ['lateral-raise', ''],
      ['reverse-fly', ''],
      ['chin-tuck', ''],
    ])

    expect(countedSets(parteAlta2)).toBe(11)
  })

  test('la settimana da quattro: due parti alte e due parti basse', () => {
    const volume = volumeOf(QUATTRO, 7)
    expect(volume).toEqual({
      chest: 5,
      lats: 6,
      frontDelts: 3.5,
      sideDelts: 4,
      rearDelts: 5,
      biceps: 5,
      triceps: 4,
      quads: 8,
      hamstrings: 5,
      glutes: 7,
      calves: 6,
    })
    // Il calcolo tiene il mezzo, la schermata lo arrotonda: 3,5 si vede 4.
    expect(roundVolume(volume.frontDelts)).toBe(4)
    expect(setsOf(PLAN_3, QUATTRO)).toBe(44)
  })

  test('il ciclo che il Calcolatore costruisce per quei quattro, in 7 giorni', () => {
    // Fotografia di cosa fa buildCycleDays oggi, con l'ordine della libreria.
    const days = buildCycleDays(
      Object.fromEntries(QUATTRO.map((id) => [id, 1])),
      7,
      PLAN_3.workouts.map((w) => w.id),
    )
    const names = days.map((day) =>
      day.kind === 'rest' ? 'riposo' : PLAN_3.workouts.find((w) => w.id === day.workoutId)!.name,
    )
    expect(names).toEqual([
      'Parte alta 1',
      'riposo',
      'Parte bassa 1',
      'Parte alta 2',
      'riposo',
      'Parte bassa 2',
      'riposo',
    ])
  })
})

describe('le versioni del piano', () => {
  test('un allenamento appartiene a una versione sola', () => {
    // E' quello che tiene una seduta vecchia legata al piano di allora.
    const seen = new Map<string, number>()
    for (const plan of PLANS) {
      for (const workout of plan.workouts) {
        expect(seen.has(workout.id), `${workout.id} e anche nel piano ${seen.get(workout.id)}`).toBe(
          false,
        )
        seen.set(workout.id, plan.version)
      }
    }
  })

  test('i giorni del ciclo puntano a allenamenti della stessa versione', () => {
    for (const plan of PLANS) {
      const ids = new Set(plan.workouts.map((w) => w.id))
      for (const day of plan.cycleDays) {
        if (day.kind !== 'workout') continue
        expect(ids.has(day.workoutId), `piano ${plan.version}: ${day.workoutId}`).toBe(true)
      }
    }
  })
})
