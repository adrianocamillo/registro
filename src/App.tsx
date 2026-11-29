import { useEffect } from 'react'
import { useStore } from '@/store/useStore'
import { connectHistory, useNavigation } from '@/ui/navigation'
import { TabBar } from '@/ui/components/TabBar'
import { UpdateBanner } from '@/ui/components/UpdateBanner'
import { Routes } from '@/ui/Routes'
import { S } from '@/strings.it'

/** L'aspetto segue il telefono, con la possibilita' di forzarlo. */
function useAppearance() {
  const appearance = useStore((state) => state.database.settings.appearance)
  useEffect(() => {
    const root = document.documentElement
    if (appearance === 'auto') root.removeAttribute('data-appearance')
    else root.setAttribute('data-appearance', appearance)
  }, [appearance])
}

export function App() {
  const ready = useStore((state) => state.ready)
  const demo = useStore((state) => state.demo)
  const init = useStore((state) => state.init)
  const sheets = useNavigation((state) => state.sheets)
  useAppearance()

  useEffect(() => {
    void init()
    return connectHistory()
  }, [init])

  // Con uno sheet aperto il contenuto sotto non deve scorrere.
  useEffect(() => {
    document.body.style.overflow = sheets.length > 0 ? 'hidden' : ''
  }, [sheets.length])

  // Il service worker si registra subito, anche mentre l'archivio si apre.
  if (!ready) {
    return (
      <div className="app">
        <div className="screen" />
        <UpdateBanner />
      </div>
    )
  }

  return (
    <div className="app">
      {demo ? (
        <p className="footnote app__banner" role="status">
          {S.app.demoBanner}
        </p>
      ) : null}
      <Routes />
      <TabBar />
      <UpdateBanner />
    </div>
  )
}
