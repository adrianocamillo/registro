/* ==========================================================================
   Aggiornamenti: il service worker raccontato in un posto solo, cosi' la
   riga in basso e il bottone nelle impostazioni dicono sempre la stessa cosa.
   Il telefono ricontrolla da solo quando gli pare, e a volte tardi: il
   bottone serve per chiederglielo subito.
   ========================================================================== */

import { create } from 'zustand'
import { registerSW } from 'virtual:pwa-register'

/** Quanto si aspetta un controllo prima di darlo per perso. */
const CHECK_TIMEOUT_MS = 10_000

export type UpdateStatus =
  /** Non si e' ancora controllato niente. */
  | 'idle'
  /** Si sta chiedendo al server se c'e' qualcosa di nuovo. */
  | 'checking'
  /** Controllato: questa e' l'ultima versione. */
  | 'uptodate'
  /** C'e' una versione nuova, pronta da mettere. */
  | 'ready'
  /** Il controllo non e' andato: niente rete, o il server non risponde. */
  | 'failed'
  /** Qui non c'e' nessun service worker: in Safari aperto a mano, o in sviluppo. */
  | 'unsupported'

interface UpdateState {
  status: UpdateStatus
  /** La riga in basso si puo' rimandare senza perdere l'aggiornamento. */
  bannerHidden: boolean
  check: () => Promise<void>
  apply: () => void
  hideBanner: () => void
}

/** Il service worker che serve questa pagina, se ce n'e' uno. */
async function currentRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) return null
  try {
    return (await navigator.serviceWorker.getRegistration()) ?? null
  } catch {
    return null
  }
}

/** Aspetta che un service worker appena arrivato finisca di installarsi. */
function installed(worker: ServiceWorker): Promise<void> {
  return new Promise((resolve) => {
    const settled = () => {
      if (worker.state === 'installing') return
      worker.removeEventListener('statechange', settled)
      resolve()
    }
    worker.addEventListener('statechange', settled)
    settled()
  })
}

/** La stessa promessa, ma che si arrende dopo un po'. */
function withTimeout<T>(promise: Promise<T>): Promise<T | 'timeout'> {
  return Promise.race([
    promise,
    new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), CHECK_TIMEOUT_MS)),
  ])
}

async function lookForNewVersion(
  registration: ServiceWorkerRegistration,
): Promise<'ready' | 'uptodate' | 'failed'> {
  try {
    await registration.update()
  } catch {
    return 'failed'
  }
  // Se qualcosa di nuovo c'era, adesso si sta installando: aspettarlo evita
  // di dire "sei aggiornato" un attimo prima che compaia l'aggiornamento.
  const arriving = registration.installing
  if (arriving) await installed(arriving)
  return registration.waiting ? 'ready' : 'uptodate'
}

export const useUpdates = create<UpdateState>((set, get) => ({
  status: 'idle',
  bannerHidden: false,
  check: async () => {
    if (get().status === 'checking') return
    const registration = await currentRegistration()
    if (!registration) {
      set({ status: 'unsupported' })
      return
    }
    set({ status: 'checking' })
    const outcome = await withTimeout(lookForNewVersion(registration))
    // Nel frattempo il service worker potrebbe aver parlato da solo.
    if (get().status === 'ready') return
    set({ status: outcome === 'timeout' ? 'failed' : outcome })
  },
  apply: () => void applyUpdate(true),
  hideBanner: () => set({ bannerHidden: true }),
}))

const applyUpdate = registerSW({
  immediate: true,
  onNeedRefresh: () => useUpdates.setState({ status: 'ready', bannerHidden: false }),
  onRegisterError: () => useUpdates.setState({ status: 'failed' }),
})
