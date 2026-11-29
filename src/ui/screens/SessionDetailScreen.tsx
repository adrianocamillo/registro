import { Screen } from '@/ui/components/Screen'
import { Empty } from '@/ui/components/Controls'

export function SessionDetailScreen({ sessionId }: { sessionId: string }) {
  return (
    <Screen id={`session-${sessionId}`} title="Seduta">
      <Empty title="In costruzione" />
    </Screen>
  )
}
