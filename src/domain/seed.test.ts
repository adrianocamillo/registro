import { describe, expect, test } from 'vitest'
import { workoutCountsInCycle } from './cycle'
import { MUSCLE_ORDER } from './muscles'
import { seedDatabase } from './seed'
import { roundVolume, volumeStatus } from './status'
import { plannedSets, volumeByMuscle } from './volume'

/**
 * Il piano di partenza non ha volumi scritti a mano: questo test fissa i
 * valori che il calcolo ricava, cosi' una modifica al seed si nota subito.
 */

describe('piano di partenza', () => {
  const db = seedDatabase('2026-11-01')
  const days = db.cycle.days.length
  const volume = volumeByMuscle(
    plannedSets(db.workouts, workoutCountsInCycle(db.cycle), { includeOptional: true }),
    db.exercises,
    { indirectCounting: 'half', days },
  )

  test('il ciclo dura 8 giorni, con 2 riposi', () => {
    expect(days).toBe(8)
    expect(workoutCountsInCycle(db.cycle)).toEqual({ 'upper-a': 2, legs: 2, 'upper-b': 2 })
  })

  test('ogni esercizio della libreria e usato o usabile', () => {
    const used = new Set(
      db.workouts.flatMap((w) => w.slots.flatMap((s) => s.entries.map((e) => e.exerciseId))),
    )
    for (const id of used) {
      expect(db.exercises.some((e) => e.id === id), id).toBe(true)
    }
  })

  test('i volumi previsti arrotondati', () => {
    const shown = Object.fromEntries(
      MUSCLE_ORDER.map((id) => [id, roundVolume(volume[id].sets)]),
    )
    expect(shown).toEqual({
      chest: 12,
      lats: 14,
      frontDelts: 10,
      sideDelts: 16,
      rearDelts: 12,
      biceps: 14,
      triceps: 11,
      quads: 11,
      hamstrings: 11,
      glutes: 12,
      calves: 9,
    })
  })

  test('8 muscoli su 11 sono dentro il range di partenza', () => {
    const inRange = MUSCLE_ORDER.filter((id) => {
      const muscle = db.muscles.find((m) => m.id === id)!
      return volumeStatus(roundVolume(volume[id].sets), muscle).status === 'in'
    })
    expect(inRange).toHaveLength(8)
  })

  test('Chin tuck non entra nel volume di nessun muscolo', () => {
    const chinTuck = db.exercises.find((e) => e.id === 'chin-tuck')!
    expect(Object.keys(chinTuck.weights)).toHaveLength(0)
  })
})
