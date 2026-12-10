import { S } from '@/strings.it'
import { Row } from '@/ui/components/List'
import { useUpdates, type UpdateStatus } from '@/ui/updates'

/** Cosa si legge sotto al bottone, per ogni stato del controllo. */
const SUBTITLE: Record<UpdateStatus, string | undefined> = {
  idle: undefined,
  checking: S.settings.updateChecking,
  uptodate: S.settings.updateUpToDate,
  ready: S.settings.updateFound,
  failed: S.settings.updateFailed,
  unsupported: S.settings.updateUnsupported,
}

/**
 * La riga che chiede al telefono se c'e' una versione nuova, e quando c'e'
 * la mette: due cose in una riga sola perche' sono lo stesso gesto.
 */
export function UpdateRow() {
  const status = useUpdates((state) => state.status)
  const check = useUpdates((state) => state.check)
  const apply = useUpdates((state) => state.apply)

  const ready = status === 'ready'

  return (
    <Row
      title={ready ? S.settings.updateNow : S.settings.checkUpdate}
      subtitle={SUBTITLE[status]}
      chevron
      onClick={ready ? apply : () => void check()}
    />
  )
}
