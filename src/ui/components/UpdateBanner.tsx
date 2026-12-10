import { S } from '@/strings.it'
import { useUpdates } from '@/ui/updates'

/**
 * Aggiornamento non invadente: una riga in basso, si puo' rimandare. Chi la
 * rimanda non perde niente: l'aggiornamento resta nelle impostazioni.
 */
export function UpdateBanner() {
  const status = useUpdates((state) => state.status)
  const hidden = useUpdates((state) => state.bannerHidden)
  const hideBanner = useUpdates((state) => state.hideBanner)
  const apply = useUpdates((state) => state.apply)

  if (status !== 'ready' || hidden) return null

  return (
    <div className="update-banner" role="status">
      <span style={{ flex: 1 }}>{S.app.updateAvailable}</span>
      <button type="button" className="btn btn--plain" onClick={hideBanner}>
        {S.app.later}
      </button>
      <button
        type="button"
        className="btn btn--tinted"
        style={{ minHeight: 34, padding: '0 14px' }}
        onClick={apply}
      >
        {S.app.update}
      </button>
    </div>
  )
}
