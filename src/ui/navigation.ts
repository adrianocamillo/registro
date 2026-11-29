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
  back: () => void
  /** Chiamata dal browser: torna indietro senza toccare la cronologia. */
  popFromHistory: () => void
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

function pushHistory(): void {
  window.history.pushState({ registro: true }, '')
}

export const useNavigation = create<NavigationState>((set, get) => ({
  tab: 'today',
  stacks: emptyStacks(),
  sheets: [],
  order: [],

  setTab(tab) {
    set({ tab })
  },

  push(route) {
    const { tab, stacks, order } = get()
    pushHistory()
    set({
      stacks: { ...stacks, [tab]: [...stacks[tab], route] },
      order: [...order, { type: 'route', tab }],
    })
  },

  pushSheet(sheet) {
    pushHistory()
    set((state) => ({
      sheets: [...state.sheets, sheet],
      order: [...state.order, { type: 'sheet' }],
    }))
  },

  back() {
    if (get().order.length === 0) return
    window.history.back()
  },

  popFromHistory() {
    const { order, stacks, sheets } = get()
    const last = order[order.length - 1]
    if (!last) return

    if (last.type === 'sheet') {
      set({ sheets: sheets.slice(0, -1), order: order.slice(0, -1) })
      return
    }

    const stack = stacks[last.tab]
    set({
      tab: last.tab,
      stacks: { ...stacks, [last.tab]: stack.slice(0, -1) },
      order: order.slice(0, -1),
    })
  },

  closeSheets() {
    const count = get().sheets.length
    for (let i = 0; i < count; i += 1) window.history.back()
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
  const handler = () => useNavigation.getState().popFromHistory()
  window.addEventListener('popstate', handler)
  return () => window.removeEventListener('popstate', handler)
}
