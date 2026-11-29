import { describe, expect, test } from 'vitest'
import { addDays } from './date'
import { workoutCountsInCycle } from './cycle'
import { createSessionFromWorkout } from './sessions'
import { MUSCLE_ORDER } from './muscles'
import { seedDatabase } from './seed'
import { loggedSets, plannedSets, volumeByMuscle } from './volume'
import { T_EXERCISES, T_WORKOUT } from './fixtures.test-helpers'
import type { Session } from './types'

/**
 * La prova decisiva: se registro tutte le serie di un ciclo completo,
 * il volume REGISTRATO sulla finestra del ciclo deve coincidere con
 * il volume PREVISTO. Previsto e registrato passano dallo stesso calcolo.
 */

function logWholeCycle(
  db: ReturnType<typeof seedDatabase>,
  options: { includeOptional: boolean },
): Session[] {
  const sessions: Session[] = []
  db.cycle.days.forEach((day, index) => {
    if (day.kind !== 'workout') return
    const workout = db.workouts.find((w) => w.id === day.workoutId)
    if (!workout) return
    const date = addDays(db.cycle.startDate, index)
    const session = createSessionFromWorkout(workout, db.exercises, date)
    sessions.push({
      ...session,
      status: 'closed',
      sets: session.sets.map((set) =>
        set.optional && !options.includeOptional
          ? { ...set, skipped: true }
          : { ...set, reps: 10 },
      ),
    })
  })
  return sessions
}

describe('coerenza fra previsto e registrato', () => {
  test('un ciclo intero registrato vale esattamente il previsto', () => {
    const db = seedDatabase('2026-11-01')
    const sessions = logWholeCycle(db, { includeOptional: true })
    const days = db.cycle.days.length

    const registered = volumeByMuscle(loggedSets(sessions), db.exercises, {
      indirectCounting: 'half',
      days,
    })
    const planned = volumeByMuscle(
      plannedSets(db.workouts, workoutCountsInCycle(db.cycle), { includeOptional: true }),
      db.exercises,
      { indirectCounting: 'half', days },
    )

    for (const id of MUSCLE_ORDER) {
      expect(registered[id].sets, id).toBeCloseTo(planned[id].sets, 10)
      expect(registered[id].rawSets, id).toBeCloseTo(planned[id].rawSets, 10)
    }
  })

  test('vale anche saltando gli slot opzionali, con il previsto senza opzionali', () => {
    const db = seedDatabase('2026-11-01')
    const sessions = logWholeCycle(db, { includeOptional: false })
    const days = db.cycle.days.length

    const registered = volumeByMuscle(loggedSets(sessions), db.exercises, {
      indirectCounting: 'half',
      days,
    })
    const planned = volumeByMuscle(
      plannedSets(db.workouts, workoutCountsInCycle(db.cycle), { includeOptional: false }),
      db.exercises,
      { indirectCounting: 'half', days },
    )

    for (const id of MUSCLE_ORDER) {
      expect(registered[id].sets, id).toBeCloseTo(planned[id].sets, 10)
    }
  })

  test('vale anche senza contare le serie indirette', () => {
    const db = seedDatabase('2026-11-01')
    const sessions = logWholeCycle(db, { includeOptional: true })
    const days = db.cycle.days.length

    const registered = volumeByMuscle(loggedSets(sessions), db.exercises, {
      indirectCounting: 'none',
      days,
    })
    const planned = volumeByMuscle(
      plannedSets(db.workouts, workoutCountsInCycle(db.cycle), { includeOptional: true }),
      db.exercises,
      { indirectCounting: 'none', days },
    )

    for (const id of MUSCLE_ORDER) {
      expect(registered[id].sets, id).toBeCloseTo(planned[id].sets, 10)
    }
  })

  test('sulla fixture a mano: un ciclo di 2 giorni con un workout al giorno', () => {
    // Workout w1: slot 1 [push, curl], slot 2 opzionale [curl].
    // Fatto 2 volte in 2 giorni: petto 2 serie -> 2 / 2 * 7 = 7.
    const planned = volumeByMuscle(
      plannedSets([T_WORKOUT], { w1: 2 }, { includeOptional: true }),
      T_EXERCISES,
      { indirectCounting: 'half', days: 2 },
    )
    expect(planned.chest.sets).toBe(7)

    const sessions: Session[] = ['2026-11-01', '2026-11-02'].map((date) => {
      const s = createSessionFromWorkout(T_WORKOUT, T_EXERCISES, date)
      return { ...s, sets: s.sets.map((set) => ({ ...set, reps: 10 })) }
    })
    const registered = volumeByMuscle(loggedSets(sessions), T_EXERCISES, {
      indirectCounting: 'half',
      days: 2,
    })
    expect(registered.chest.sets).toBe(planned.chest.sets)
    expect(registered.biceps.sets).toBe(planned.biceps.sets)
  })

  test('una serie non registrata fa scendere il registrato sotto il previsto', () => {
    const db = seedDatabase('2026-11-01')
    const sessions = logWholeCycle(db, { includeOptional: true })
    const firstSession = sessions[0]!
    const reduced = [
      { ...firstSession, sets: firstSession.sets.map((s, i) => (i === 0 ? { ...s, reps: null } : s)) },
      ...sessions.slice(1),
    ]
    const days = db.cycle.days.length

    const full = volumeByMuscle(loggedSets(sessions), db.exercises, {
      indirectCounting: 'half',
      days,
    })
    const partial = volumeByMuscle(loggedSets(reduced), db.exercises, {
      indirectCounting: 'half',
      days,
    })
    expect(partial.chest.sets).toBeLessThan(full.chest.sets)
  })
})
