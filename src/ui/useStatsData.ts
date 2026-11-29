/* ==========================================================================
   I numeri delle Statistiche, calcolati una volta sola per periodo.
   Previsto e registrato passano dallo stesso calcolo: cambia la sorgente.
   ========================================================================== */

import { useMemo } from 'react'
import { useStore } from '@/store/useStore'
import { useToday } from '@/ui/hooks'
import { cycleLength, workoutCountsInCycle } from '@/domain/cycle'
import { coveredDays, periodWindow, previousWindow, type Window } from '@/domain/periods'
import { firstSessionDate, sessionsInWindow } from '@/domain/sessions'
import { loggedSets, plannedSets, volumeByMuscle, type VolumeByMuscle } from '@/domain/volume'
import type { Period } from '@/domain/periods'
import type { Session } from '@/domain/types'

export interface StatsData {
  window: Window
  previous: Window | null
  sessions: Session[]
  previousSessions: Session[]
  recorded: VolumeByMuscle
  recordedPrevious: VolumeByMuscle | null
  planned: VolumeByMuscle
  hasData: boolean
  covered: number
}

export function useStatsData(period: Period): StatsData {
  const database = useStore((state) => state.database)
  const today = useToday()

  return useMemo(() => {
    const { cycle, exercises, sessions, settings, workouts } = database
    const first = firstSessionDate(sessions)
    const days = cycleLength(cycle)
    const window = periodWindow(period, today, days, first)
    const previous = previousWindow(window)

    const inWindow = sessionsInWindow(sessions, window.from, window.to)
    const inPrevious = previous
      ? sessionsInWindow(sessions, previous.from, previous.to)
      : []

    const options = { indirectCounting: settings.indirectCounting }

    return {
      window,
      previous,
      sessions: inWindow,
      previousSessions: inPrevious,
      recorded: volumeByMuscle(loggedSets(inWindow), exercises, {
        ...options,
        days: window.days,
      }),
      recordedPrevious: previous
        ? volumeByMuscle(loggedSets(inPrevious), exercises, {
            ...options,
            days: previous.days,
          })
        : null,
      planned: volumeByMuscle(
        plannedSets(workouts, workoutCountsInCycle(cycle), {
          includeOptional: settings.includeOptional,
        }),
        exercises,
        { ...options, days },
      ),
      hasData: inWindow.length > 0,
      covered: coveredDays(window, first),
    }
  }, [database, period, today])
}
