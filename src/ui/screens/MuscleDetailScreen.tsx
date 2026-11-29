import type { MuscleId } from '@/domain/types'
import { Screen } from '@/ui/components/Screen'
import { Empty } from '@/ui/components/Controls'

export function MuscleDetailScreen({ muscleId }: { muscleId: MuscleId }) {
  return (
    <Screen id={`muscle-${muscleId}`} title="Muscolo">
      <Empty title="In costruzione" />
    </Screen>
  )
}
