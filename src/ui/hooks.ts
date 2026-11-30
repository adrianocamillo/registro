/* Piccoli hook condivisi. */

import { useCallback, useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { today as todayDate } from '@/domain/date'

/** La data di oggi, rivista quando l'app torna in primo piano. */
export function useToday(): string {
  const [date, setDate] = useState(() => todayDate())

  useEffect(() => {
    const check = () => setDate(todayDate())
    document.addEventListener('visibilitychange', check)
    window.addEventListener('focus', check)
    const timer = window.setInterval(check, 60_000)
    return () => {
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('focus', check)
      window.clearInterval(timer)
    }
  }, [])

  return date
}

const LONG_PRESS_MS = 450
const MOVE_TOLERANCE = 10

/** Pressione lunga su una riga, senza rompere lo scroll. */
export function useLongPress(onLongPress: () => void) {
  const timer = useRef(0)
  const origin = useRef<{ x: number; y: number } | null>(null)
  const fired = useRef(false)

  const clear = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = 0
    origin.current = null
  }, [])

  useEffect(() => clear, [clear])

  return {
    onPointerDown: (event: ReactPointerEvent) => {
      fired.current = false
      origin.current = { x: event.clientX, y: event.clientY }
      timer.current = window.setTimeout(() => {
        fired.current = true
        onLongPress()
      }, LONG_PRESS_MS)
    },
    onPointerMove: (event: ReactPointerEvent) => {
      const start = origin.current
      if (!start) return
      if (
        Math.abs(event.clientX - start.x) > MOVE_TOLERANCE ||
        Math.abs(event.clientY - start.y) > MOVE_TOLERANCE
      ) {
        clear()
      }
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onContextMenu: (event: { preventDefault: () => void }) => event.preventDefault(),
  }
}

/**
 * Porta in vista lo slot attivo solo quando la schermata si apre.
 * Se lo facesse anche quando lo slot attivo cambia, la pagina scorrerebbe
 * sotto il dito appena registri una serie, e il tap successivo cadrebbe
 * su un altro elemento.
 */
export function useScrollIntoView<T extends HTMLElement>(active: boolean) {
  const ref = useRef<T>(null)
  const activeAtMount = useRef(active)

  useEffect(() => {
    if (!activeAtMount.current || !ref.current) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ref.current.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' })
  }, [])

  return ref
}
