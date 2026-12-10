/* ==========================================================================
   Statistiche: andamento del volume nel tempo, esercizi, costanza.
   Tutto deriva dalle sedute: qui non ci sono valori scritti a mano.
   ========================================================================== */

import {
  addDays,
  formatDayNumeric,
  formatMonthYear,
  inclusiveDayCount,
  startOfMonth,
  startOfWeek,
} from './date'
import { cycleIndexFor } from './cycle'
import { isCounted, isRecorded, sessionsInWindow, sortSessions } from './sessions'
import { loggedSets, volumeByMuscle } from './volume'
import type { Period } from './periods'
import type {
  Cycle,
  DiscomfortTag,
  Exercise,
  IndirectCounting,
  LocalDate,
  MuscleId,
  Session,
} from './types'

/* --- Andamento del volume ------------------------------------------------ */

export type BucketKind = 'cycle' | 'week' | 'month'

export interface TrendBucket {
  from: LocalDate
  to: LocalDate
  days: number
  label: string
  /** Serie pesate, normalizzate a settimana. */
  value: number
  /** Vero se nessuna seduta cade nel periodo. */
  empty: boolean
}

/** Che granularita' usare per il grafico, dato il periodo scelto. */
export function bucketKindFor(period: Period): BucketKind {
  switch (period) {
    case 'cycle':
      return 'cycle'
    case 'month':
    case 'quarter':
      return 'week'
    case 'year':
    case 'all':
      return 'month'
  }
}

interface BucketRange {
  from: LocalDate
  to: LocalDate
}

function bucketRanges(
  kind: BucketKind,
  endDate: LocalDate,
  count: number,
  cycle: Cycle,
): BucketRange[] {
  const ranges: BucketRange[] = []

  if (kind === 'month') {
    const months: BucketRange[] = []
    let start = startOfMonth(endDate)
    for (let i = 0; i < count; i += 1) {
      const nextMonth = startOfMonth(addDays(start, 32))
      months.push({ from: start, to: i === 0 ? endDate : addDays(nextMonth, -1) })
      start = startOfMonth(addDays(start, -1))
    }
    return months.reverse()
  }

  const length = kind === 'cycle' ? Math.max(1, cycle.days.length) : 7
  let anchor: LocalDate
  if (kind === 'cycle') {
    anchor = addDays(endDate, -cycleIndexFor(cycle, endDate))
  } else {
    anchor = startOfWeek(endDate)
  }
  for (let i = 0; i < count; i += 1) {
    const from = addDays(anchor, -i * length)
    ranges.push({ from, to: addDays(from, length - 1) })
  }
  return ranges.reverse()
}

export interface TrendOptions {
  muscleId: MuscleId
  kind: BucketKind
  count: number
  endDate: LocalDate
  cycle: Cycle
  indirectCounting: IndirectCounting
  metric?: 'sets' | 'reps'
}

export function volumeTrend(
  sessions: Session[],
  exercises: Exercise[],
  options: TrendOptions,
): TrendBucket[] {
  const metric = options.metric ?? 'sets'
  const ranges = bucketRanges(options.kind, options.endDate, options.count, options.cycle)

  return ranges.map((range) => {
    const inRange = sessionsInWindow(sessions, range.from, range.to)
    const days = Math.max(1, inclusiveDayCount(range.from, range.to))
    const volume = volumeByMuscle(loggedSets(inRange), exercises, {
      indirectCounting: options.indirectCounting,
      days,
    })
    const entry = volume[options.muscleId]
    return {
      from: range.from,
      to: range.to,
      days,
      label: bucketLabel(options.kind, range.from),
      value: metric === 'reps' ? entry.reps : entry.sets,
      empty: inRange.length === 0,
    }
  })
}

function bucketLabel(kind: BucketKind, from: LocalDate): string {
  if (kind === 'month') return formatMonthYear(from).slice(0, 3)
  return formatDayNumeric(from)
}

/* --- Esercizi ------------------------------------------------------------ */

export interface ExercisePoint {
  sessionId: string
  date: LocalDate
  /** Migliore serie della seduta. */
  best: number
  /** Ripetizioni totali della seduta. */
  total: number
  average: number
  sets: number
  variant: string
}

export interface ExerciseStats {
  exerciseId: string
  name: string
  points: ExercisePoint[]
  sessions: number
  totalSets: number
  /** Migliore serie del periodo. */
  best: number
  bestDate: LocalDate | null
  /** Migliore serie a parita' di variante corrente: il "Record". */
  recordForVariant: number
  currentVariant: string
  /** Differenza fra la migliore serie dell'ultima e della prima seduta. */
  delta: number
  /** Vero quando la variante cambia dentro il periodo. */
  variantChanged: boolean
}

export function exerciseStats(
  sessions: Session[],
  exerciseId: string,
  fallbackName: string,
): ExerciseStats | null {
  const points: ExercisePoint[] = []
  let totalSets = 0
  let name = fallbackName

  for (const session of sortSessions(sessions)) {
    const sets = session.sets.filter((s) => s.exerciseId === exerciseId && isRecorded(s))
    if (sets.length === 0) continue
    const reps = sets.map((s) => s.reps as number)
    const total = reps.reduce((a, b) => a + b, 0)
    name = sets[0]!.exerciseName || name
    totalSets += sets.length
    points.push({
      sessionId: session.id,
      date: session.date,
      best: Math.max(...reps),
      total,
      average: total / reps.length,
      sets: sets.length,
      variant: sets[0]!.variant,
    })
  }

  if (points.length === 0) return null

  const first = points[0]!
  const last = points[points.length - 1]!
  let best = 0
  let bestDate: LocalDate | null = null
  for (const p of points) {
    if (p.best > best) {
      best = p.best
      bestDate = p.date
    }
  }

  const currentVariant = last.variant
  const sameVariant = points.filter((p) => p.variant === currentVariant)
  const recordForVariant = sameVariant.reduce((max, p) => Math.max(max, p.best), 0)

  return {
    exerciseId,
    name,
    points,
    sessions: points.length,
    totalSets,
    best,
    bestDate,
    recordForVariant,
    currentVariant,
    delta: last.best - first.best,
    variantChanged: new Set(points.map((p) => p.variant)).size > 1,
  }
}

export function allExerciseStats(
  sessions: Session[],
  exercises: Exercise[],
): ExerciseStats[] {
  const ids = new Set<string>()
  for (const session of sessions) {
    for (const set of session.sets) {
      if (isRecorded(set)) ids.add(set.exerciseId)
    }
  }
  const nameById = new Map(exercises.map((e) => [e.id, e.name]))
  return [...ids]
    .map((id) => exerciseStats(sessions, id, nameById.get(id) ?? id))
    .filter((s): s is ExerciseStats => s !== null)
    .sort((a, b) => b.totalSets - a.totalSets || a.name.localeCompare(b.name, 'it'))
}

/* --- Costanza ------------------------------------------------------------ */

export interface ConsistencyStats {
  sessions: number
  days: number
  mainDone: number
  mainTotal: number
  optionalDone: number
  optionalTotal: number
  discomfortDays: { date: LocalDate; tags: DiscomfortTag[] }[]
  tagCounts: Record<DiscomfortTag, number>
}

export function consistencyStats(sessions: Session[], days: number): ConsistencyStats {
  let mainDone = 0
  let mainTotal = 0
  let optionalDone = 0
  let optionalTotal = 0
  const discomfortDays: { date: LocalDate; tags: DiscomfortTag[] }[] = []
  const tagCounts: Record<DiscomfortTag, number> = {
    knees: 0,
    shoulders: 0,
    elbows: 0,
    tendons: 0,
  }

  for (const session of sortSessions(sessions)) {
    for (const set of session.sets) {
      if (!isCounted(set)) continue
      const recorded = isRecorded(set)
      if (set.optional) {
        optionalTotal += 1
        if (recorded) optionalDone += 1
      } else {
        mainTotal += 1
        if (recorded) mainDone += 1
      }
    }
    if (session.discomfort.length > 0) {
      discomfortDays.push({ date: session.date, tags: session.discomfort })
      for (const tag of session.discomfort) tagCounts[tag] += 1
    }
  }

  return {
    sessions: sessions.length,
    days,
    mainDone,
    mainTotal,
    optionalDone,
    optionalTotal,
    discomfortDays,
    tagCounts,
  }
}

export function percent(done: number, total: number): number {
  if (total <= 0) return 0
  return Math.round((done / total) * 100)
}
