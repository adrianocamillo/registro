/* ==========================================================================
   Navigazione: una pila per ogni tab, piu' una pila per gli sheet.
   Ogni passo in avanti aggiunge una voce alla cronologia del browser, cosi'
   il gesto "indietro" di iOS fa quello che ci si aspetta.
   ========================================================================== */

import { create } from 'zustand'
import type { MuscleId } from '@/domain/types'

export type Tab = 'today' | 'history' | 'stats' | 'plan'

export const TABS: Tab[] = ['today', 'history', 'stats', 'plan']

export type Route =
  | { name: 'sessionDetail'; sessionId: string }
  | { name: 'statsVolume' }
  | { name: 'statsMuscle'; muscleId: MuscleId }
  | { name: 'statsExercises' }
  | { name: 'statsExercise'; exerciseId: string }
  | { name: 'statsConsistency' }
  | { name: 'planWorkout'; workoutId: string }
  | { name: 'planCycle' }
  | { name: 'planLibrary' }
  | { name: 'planExercise'; exerciseId: string }
  | { name: 'settings' }
  | { name: 'settingsTargets' }

export type SheetRoute =
  | { name: 'replaceExercise'; sessionId: string; setId: string }
  | { name: 'sessionNote'; sessionId: string }
  | { name: 'changeDay' }
  | { name: 'calculator' }
  | { name: 'calculatorMuscle'; muscleId: MuscleId }
  | { name: 'addPastSession' }
  | { name: 'editSet'; sessionId: string; setId: string }
  | { name: 'setNote'; sessionId: string; setId: string }
  | { name: 'pickWorkout'; purpose: 'today' | 'cycle'; dayIndex?: number }
  | { name: 'newExercise'; forSetId?: string; sessionId?: string }

type Step = { type: 'route'; tab: Tab } | { type: 'sheet' }

interface NavigationState {
  tab: Tab
  stacks: Record<Tab, Route[]>
  sheets: SheetRoute[]
  order: Step[]

  setTab: (tab: Tab) => void
  push: (route: Route) => void
  pushSheet: (sheet: SheetRoute) => void
  /** Chiude lo sheet in cima e apre una schermata al suo posto. */
  replaceSheetWithRoute: (route: Route) => void
  back: () => void
  /** Chiamata dal browser: riallinea la pila alla profondita' della cronologia. */
  syncWithHistory: (depth: number) => void
  closeSheets: () => void
  currentRoute: () => Route | null
  currentSheet: () => SheetRoute | null
}

const emptyStacks = (): Record<Tab, Route[]> => ({
  today: [],
  history: [],
  stats: [],
  plan: [],
})

/**
 * Ogni voce di cronologia porta con se' la profondita' della pila.
 * Cosi' un salto indietro di piu' passi si riallinea in un colpo solo,
 * senza contare quanti eventi "popstate" arrivano.
 */
function pushHistory(depth: number): void {
  window.history.pushState({ registro: true, depth }, '')
}

export const useNavigation = create<NavigationState>((set, get) => ({
  tab: 'today',
  stacks: emptyStacks(),
  sheets: [],
  order: [],

  setTab(tab) {
    // Toccare la tab gia' attiva torna alla sua radice, come su iOS.
    if (tab === get().tab) {
      const { order, stacks } = get()
      let steps = 0
      for (let i = order.length - 1; i >= 0; i -= 1) {
        const step = order[i]
        if (step?.type !== 'route' || step.tab !== tab) break
        steps += 1
        if (steps >= stacks[tab].length) break
      }
      if (steps > 0) window.history.go(-steps)
      return
    }
    set({ tab })
  },

  push(route) {
    const { tab, stacks, order } = get()
    pushHistory(order.length + 1)
    set({
      stacks: { ...stacks, [tab]: [...stacks[tab], route] },
      order: [...order, { type: 'route', tab }],
    })
  },

  pushSheet(sheet) {
    const { order } = get()
    pushHistory(order.length + 1)
    set({
      sheets: [...get().sheets, sheet],
      order: [...order, { type: 'sheet' }],
    })
  },

  replaceSheetWithRoute(route) {
    const { tab, stacks, sheets, order } = get()
    const last = order[order.length - 1]
    if (last?.type !== 'sheet') {
      get().push(route)
      return
    }
    // La voce di cronologia resta una sola: cambia solo cosa rappresenta.
    window.history.replaceState({ registro: true, depth: order.length }, '')
    set({
      sheets: sheets.slice(0, -1),
      stacks: { ...stacks, [tab]: [...stacks[tab], route] },
      order: [...order.slice(0, -1), { type: 'route', tab }],
    })
  },

  back() {
    if (get().order.length === 0) return
    window.history.back()
  },

  syncWithHistory(depth) {
    let { order } = get()
    if (order.length <= depth) return

    const stacks = { ...get().stacks }
    let sheets = get().sheets
    let tab = get().tab

    while (order.length > depth) {
      const last = order[order.length - 1]!
      order = order.slice(0, -1)
      if (last.type === 'sheet') {
        sheets = sheets.slice(0, -1)
      } else {
        tab = last.tab
        stacks[last.tab] = stacks[last.tab].slice(0, -1)
      }
    }

    set({ tab, stacks, sheets, order })
  },

  closeSheets() {
    const count = get().sheets.length
    if (count > 0) window.history.go(-count)
  },

  currentRoute() {
    const { tab, stacks } = get()
    const stack = stacks[tab]
    return stack[stack.length - 1] ?? null
  },

  currentSheet() {
    const { sheets } = get()
    return sheets[sheets.length - 1] ?? null
  },
}))

/** Collega il gesto indietro del browser alla pila dell'app. */
export function connectHistory(): () => void {
  const handler = (event: PopStateEvent) => {
    const state = event.state as { depth?: number } | null
    useNavigation.getState().syncWithHistory(
      typeof state?.depth === 'number' ? state.depth : 0,
    )
  }
  window.addEventListener('popstate', handler)
  return () => window.removeEventListener('popstate', handler)
}
