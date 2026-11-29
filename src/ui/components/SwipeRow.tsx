/* Riga con azione a scorrimento: si trascina verso sinistra e compare
   "Elimina". La conferma arriva dopo, con un action sheet. */

import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'

const ACTION_WIDTH = 88
const OPEN_AT = 44

interface SwipeRowProps {
  actionLabel: string
  onAction: () => void
  children: ReactNode
}

export function SwipeRow({ actionLabel, onAction, children }: SwipeRowProps) {
  const [offset, setOffset] = useState(0)
  const [open, setOpen] = useState(false)
  const start = useRef<{ x: number; y: number } | null>(null)
  const horizontal = useRef(false)

  const onPointerDown = (event: ReactPointerEvent) => {
    start.current = { x: event.clientX, y: event.clientY }
    horizontal.current = false
  }

  const onPointerMove = (event: ReactPointerEvent) => {
    const origin = start.current
    if (!origin) return
    const dx = event.clientX - origin.x
    const dy = event.clientY - origin.y

    if (!horizontal.current) {
      if (Math.abs(dy) > Math.abs(dx)) {
        start.current = null
        return
      }
      if (Math.abs(dx) < 8) return
      horizontal.current = true
    }

    const base = open ? -ACTION_WIDTH : 0
    setOffset(Math.min(0, Math.max(-ACTION_WIDTH, base + dx)))
  }

  const onPointerUp = () => {
    if (!start.current) return
    start.current = null
    const shouldOpen = offset < -OPEN_AT
    setOpen(shouldOpen)
    setOffset(shouldOpen ? -ACTION_WIDTH : 0)
  }

  return (
    <div className="swipe">
      {offset !== 0 || open ? (
        <button
          type="button"
          className="swipe__action"
          onClick={() => {
            setOpen(false)
            setOffset(0)
            onAction()
          }}
        >
          {actionLabel}
        </button>
      ) : null}
      <div
        className="swipe__content"
        style={{
          transform: `translateX(${offset}px)`,
          transition: start.current ? undefined : 'transform 220ms var(--ease-out)',
        }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {children}
      </div>
    </div>
  )
}
