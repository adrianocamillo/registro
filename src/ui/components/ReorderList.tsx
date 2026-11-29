/* ==========================================================================
   Lista riordinabile con trascinamento. Su iOS il drag-and-drop HTML non
   esiste: qui si usano i Pointer Events e le altezze misurate, cosi'
   funziona anche con righe alte in modo diverso.
   ========================================================================== */

import { useCallback, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { Icon } from './Icon'

interface DragState {
  from: number
  to: number
  offset: number
  heights: number[]
}

export interface HandleProps {
  onPointerDown: (event: ReactPointerEvent) => void
  className: string
  'aria-label': string
}

interface ReorderListProps<T> {
  items: T[]
  keyOf: (item: T, index: number) => string
  onReorder: (from: number, to: number) => void
  onMove?: (from: number, to: number) => void
  label: (item: T, index: number) => string
  children: (item: T, index: number, handle: HandleProps) => ReactNode
  className?: string
}

export function ReorderList<T>({
  items,
  keyOf,
  onReorder,
  label,
  children,
  className,
}: ReorderListProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [drag, setDrag] = useState<DragState | null>(null)
  const startY = useRef(0)

  const begin = useCallback(
    (index: number) => (event: ReactPointerEvent) => {
      const container = containerRef.current
      if (!container) return
      event.preventDefault()
      const heights = [...container.children].map((child) => child.getBoundingClientRect().height)
      startY.current = event.clientY
      setDrag({ from: index, to: index, offset: 0, heights })
      ;(event.target as Element).setPointerCapture?.(event.pointerId)
    },
    [],
  )

  const move = (event: ReactPointerEvent) => {
    if (!drag) return
    const offset = event.clientY - startY.current
    let to = drag.from
    let travelled = 0

    if (offset > 0) {
      for (let i = drag.from + 1; i < items.length; i += 1) {
        travelled += drag.heights[i] ?? 0
        if (offset > travelled - (drag.heights[i] ?? 0) / 2) to = i
      }
    } else {
      for (let i = drag.from - 1; i >= 0; i -= 1) {
        travelled += drag.heights[i] ?? 0
        if (-offset > travelled - (drag.heights[i] ?? 0) / 2) to = i
      }
    }

    setDrag({ ...drag, offset, to })
  }

  const end = () => {
    if (!drag) return
    if (drag.to !== drag.from) onReorder(drag.from, drag.to)
    setDrag(null)
  }

  /** Di quanto si scosta una riga mentre un'altra le passa sopra. */
  const shiftOf = (index: number): number => {
    if (!drag || index === drag.from) return 0
    const height = drag.heights[drag.from] ?? 0
    if (drag.to > drag.from && index > drag.from && index <= drag.to) return -height
    if (drag.to < drag.from && index < drag.from && index >= drag.to) return height
    return 0
  }

  return (
    <div
      className={className}
      ref={containerRef}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    >
      {items.map((item, index) => {
        const isDragged = drag?.from === index
        const shift = isDragged ? drag.offset : shiftOf(index)
        return (
          <div
            key={keyOf(item, index)}
            style={{
              transform: shift === 0 ? undefined : `translateY(${shift}px)`,
              transition: isDragged || !drag ? undefined : 'transform 160ms var(--ease-out)',
              position: 'relative',
              zIndex: isDragged ? 2 : undefined,
              opacity: isDragged ? 0.9 : undefined,
              touchAction: drag ? 'none' : undefined,
            }}
          >
            {children(item, index, {
              onPointerDown: begin(index),
              className: 'plan-entry__handle pressable-fade',
              'aria-label': `Riordina ${label(item, index)}`,
            })}
          </div>
        )
      })}
    </div>
  )
}

export function DragHandle(props: HandleProps) {
  return (
    <span {...props} role="button" tabIndex={-1}>
      <Icon name="drag" size={20} strokeWidth={2} />
    </span>
  )
}
