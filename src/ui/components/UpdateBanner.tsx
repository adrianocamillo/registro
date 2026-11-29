import { useRegisterSW } from 'virtual:pwa-register/react'
import { S } from '@/strings.it'

/** Aggiornamento non invadente: una riga in basso, si puo' rimandare. */
export function UpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ immediate: true })

  if (!needRefresh) return null

  return (
    <div className="update-banner" role="status">
      <span style={{ flex: 1 }}>{S.app.updateAvailable}</span>
      <button type="button" className="btn btn--plain" onClick={() => setNeedRefresh(false)}>
        {S.app.later}
      </button>
      <button
        type="button"
        className="btn btn--tinted"
        style={{ minHeight: 34, padding: '0 14px' }}
        onClick={() => void updateServiceWorker(true)}
      >
        {S.app.update}
      </button>
    </div>
  )
}
