/* ==========================================================================
   Modalita' demo: 8 settimane di sedute finte, sempre le stesse.
   Vive in un database separato (registro-demo) e non sfiora i dati reali.
   ========================================================================== */

import { addDays } from '@/domain/date'
import { createSessionFromWorkout } from '@/domain/sessions'
import { seedDatabase } from '@/domain/seed'
import type { Database, DiscomfortTag, Session } from '@/domain/types'

const WEEKS = 8
const DEMO_DAYS = WEEKS * 7

/** Ripetizioni di partenza per esercizio. Numeri plausibili, non reali. */
const BASE_REPS: Record<string, number> = {
  'decline-push-up': 12,
  dip: 8,
  'pike-push-up': 8,
  'reverse-fly': 15,
  'pull-up': 6,
  'chin-up': 7,
  'australian-pull-up': 12,
  'band-row-45': 12,
  'lateral-raise': 14,
  'bicep-curl': 10,
  'triceps-extension': 12,
  'chin-tuck': 20,
  'double-crunch': 14,
  'step-up': 9,
  'pistol-squat': 6,
  'reverse-nordic-curl': 8,
  'slider-leg-curl': 10,
  'single-leg-rdl': 12,
  'hip-thrust': 15,
  'calf-raise': 18,
}

/** Generatore pseudocasuale deterministico: la demo non cambia mai. */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const TAGS: DiscomfortTag[] = ['knees', 'shoulders', 'elbows', 'tendons']

export function demoDatabase(todayDate: string): Database {
  const startDate = addDays(todayDate, -(DEMO_DAYS - 1))
  const base = seedDatabase(startDate)
  const random = mulberry32(20261128)
  const sessions: Session[] = []

  for (let dayOffset = 0; dayOffset < DEMO_DAYS; dayOffset += 1) {
    const date = addDays(startDate, dayOffset)
    const day = base.cycle.days[dayOffset % base.cycle.days.length]
    if (!day || day.kind !== 'workout') continue

    // Una seduta su dodici salta: capita.
    if (random() < 0.04) continue

    const workout = base.workouts.find((w) => w.id === day.workoutId)
    if (!workout) continue

    const week = Math.floor(dayOffset / 7)
    const created = Date.now() - (DEMO_DAYS - dayOffset) * 86_400_000
    const session = createSessionFromWorkout(workout, base.exercises, date, created)

    // Il giro finale si fa circa due volte su tre.
    const doesOptional = random() < 0.78
    const tags: DiscomfortTag[] = random() < 0.12 ? [TAGS[Math.floor(random() * TAGS.length)]!] : []

    const sets = session.sets.map((set, index) => {
      if (set.optional && !doesOptional) return { ...set, skipped: true }

      const base = BASE_REPS[set.exerciseId] ?? 10
      const progress = Math.floor(week / 3) // una ripetizione in piu' ogni 3 settimane
      const fatigue = set.slot >= 6 ? -1 : 0
      const noise = random() < 0.5 ? 0 : random() < 0.5 ? -1 : 1
      const reps = Math.max(1, base + progress + fatigue + noise)

      // Una serie ogni tanto resta vuota, come nella vita.
      if (random() < 0.015) return { ...set, reps: null }
      // E qualche volta si sostituisce un esercizio.
      if (set.exerciseId === 'reverse-nordic-curl' && random() < 0.3) {
        return {
          ...set,
          exerciseId: 'pistol-squat',
          exerciseName: 'Pistol squat',
          plannedExerciseId: 'reverse-nordic-curl',
          reps: Math.max(1, reps - 2),
        }
      }
      return { ...set, reps, id: `${session.id}-${index}` }
    })

    sessions.push({
      ...session,
      status: 'closed',
      sets,
      discomfort: tags,
      note: tags.length > 0 ? 'Fastidio durante gli ultimi slot.' : '',
      updatedAt: created,
    })
  }

  return { ...base, cycle: { ...base.cycle, startDate }, sessions }
}

/** Vero quando l'indirizzo chiede la demo: ?demo */
export function isDemoRequested(search: string): boolean {
  return new URLSearchParams(search).has('demo')
}
