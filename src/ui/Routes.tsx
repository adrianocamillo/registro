/* Quale schermata e quale sheet mostrare. Una sola mappa, niente router. */

import { useNavigation } from './navigation'
import { TodayScreen } from './screens/TodayScreen'
import { HistoryScreen } from './screens/HistoryScreen'
import { SessionDetailScreen } from './screens/SessionDetailScreen'
import { StatsScreen } from './screens/StatsScreen'
import { VolumeScreen } from './screens/VolumeScreen'
import { MuscleDetailScreen } from './screens/MuscleDetailScreen'
import { ExercisesStatsScreen } from './screens/ExercisesStatsScreen'
import { ExerciseDetailScreen } from './screens/ExerciseDetailScreen'
import { ConsistencyScreen } from './screens/ConsistencyScreen'
import { PlanScreen } from './screens/PlanScreen'
import { WorkoutScreen } from './screens/WorkoutScreen'
import { CycleScreen } from './screens/CycleScreen'
import { LibraryScreen } from './screens/LibraryScreen'
import { ExerciseEditScreen } from './screens/ExerciseEditScreen'
import { SettingsScreen } from './screens/SettingsScreen'
import { TargetsScreen } from './screens/TargetsScreen'
import { Sheets } from './sheets/Sheets'

export function Routes() {
  const tab = useNavigation((state) => state.tab)
  const stack = useNavigation((state) => state.stacks[state.tab])
  const route = stack[stack.length - 1] ?? null

  return (
    <>
      {route === null ? <RootScreen /> : <StackScreen />}
      <Sheets />
    </>
  )

  function RootScreen() {
    switch (tab) {
      case 'today':
        return <TodayScreen />
      case 'history':
        return <HistoryScreen />
      case 'stats':
        return <StatsScreen />
      case 'plan':
        return <PlanScreen />
    }
  }

  function StackScreen() {
    if (!route) return null
    switch (route.name) {
      case 'sessionDetail':
        return <SessionDetailScreen sessionId={route.sessionId} />
      case 'statsVolume':
        return <VolumeScreen />
      case 'statsMuscle':
        return <MuscleDetailScreen muscleId={route.muscleId} />
      case 'statsExercises':
        return <ExercisesStatsScreen />
      case 'statsExercise':
        return <ExerciseDetailScreen exerciseId={route.exerciseId} />
      case 'statsConsistency':
        return <ConsistencyScreen />
      case 'planWorkout':
        return <WorkoutScreen workoutId={route.workoutId} />
      case 'planCycle':
        return <CycleScreen />
      case 'planLibrary':
        return <LibraryScreen />
      case 'planExercise':
        return <ExerciseEditScreen exerciseId={route.exerciseId} />
      case 'settings':
        return <SettingsScreen />
      case 'settingsTargets':
        return <TargetsScreen />
    }
  }
}
