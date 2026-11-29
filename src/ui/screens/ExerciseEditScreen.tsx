import { Screen } from '@/ui/components/Screen'
import { Empty } from '@/ui/components/Controls'

export function ExerciseEditScreen({ exerciseId }: { exerciseId: string }) {
  return (
    <Screen id={`exercise-edit-${exerciseId}`} title="Esercizio">
      <Empty title="In costruzione" />
    </Screen>
  )
}
