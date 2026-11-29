import { Screen } from '@/ui/components/Screen'
import { Empty } from '@/ui/components/Controls'

export function WorkoutScreen({ workoutId }: { workoutId: string }) {
  return (
    <Screen id={`workout-${workoutId}`} title="Allenamento">
      <Empty title="In costruzione" />
    </Screen>
  )
}
