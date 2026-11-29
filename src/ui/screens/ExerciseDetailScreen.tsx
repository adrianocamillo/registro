import { Screen } from '@/ui/components/Screen'
import { Empty } from '@/ui/components/Controls'

export function ExerciseDetailScreen({ exerciseId }: { exerciseId: string }) {
  return (
    <Screen id={`exercise-${exerciseId}`} title="Esercizio">
      <Empty title="In costruzione" />
    </Screen>
  )
}
