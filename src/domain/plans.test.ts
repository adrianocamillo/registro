import { describe, expect, test } from 'vitest'
import { workoutCountsInCycle } from './cycle'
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
 */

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

/** Le serie di un allenamento, senza i chin-tuck che non sono allenamento. */
function countedSets(workout: Workout): number {
  return workout.slots
    .flatMap((slot) => slot.entries)
    .filter((entry) => entry.exerciseId !== 'chin-tuck').length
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
      'Parte alta': 11,
      'Parte bassa': 11,
      'Grandi movimenti': 12,
      'Spalle e braccia': 10,
      Gambe: 11,
    })
    expect(PLAN_3.workouts.reduce((total, w) => total + countedSets(w), 0)).toBe(55)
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
