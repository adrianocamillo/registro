/* Bottom sheet con grabber e trascinamento per chiudere. */

import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { S } from '@/strings.it'

const DISMISS_AT = 110
// Sotto questa soglia e' un tocco, non un trascinamento: finche' non la si
// supera il puntatore resta libero e il click arriva ai bottoni del titolo.
const DRAG_STARTS_AT = 6

interface SheetProps {
  title?: string
  onClose: () => void
  left?: ReactNode
  right?: ReactNode
  /** Azione principale, in fondo: si raggiunge col pollice. */
  footer?: ReactNode
  children: ReactNode
}

export function Sheet({ title, onClose, left, right, footer, children }: SheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null)
  const startY = useRef<number | null>(null)
  const captured = useRef(false)
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    // Un tocco su un comando del titolo non e' l'inizio di un trascinamento:
    // catturare qui il puntatore gli toglierebbe il click.
    if ((event.target as HTMLElement).closest('button, a, input, textarea, select')) return
    startY.current = event.clientY
  }

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (startY.current === null) return
    const delta = event.clientY - startY.current
    if (!captured.current) {
      if (delta < DRAG_STARTS_AT) return
      captured.current = true
      setDragging(true)
      event.currentTarget.setPointerCapture(event.pointerId)
    }
    setOffset(Math.max(0, delta))
  }

  const onPointerUp = () => {
    if (startY.current === null) return
    const shouldClose = offset > DISMISS_AT
    startY.current = null
    captured.current = false
    setDragging(false)
    setOffset(0)
    if (shouldClose) onClose()
  }

  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <div
        className={`sheet${dragging ? ' sheet--dragging' : ''}`}
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        style={offset > 0 ? { transform: `translateY(${offset}px)` } : undefined}
      >
        <div
          className="sheet__handle"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
        >
          <div className="sheet__grabber" />
          <div className="sheet__head">
            <div className="nav__side">
              {left ?? (
                <button type="button" className="nav__action pressable-fade" onClick={onClose}>
                  {S.actions.cancel}
                </button>
              )}
            </div>
            <h2 className="sheet__title">{title}</h2>
            <div className="nav__side nav__side--right">{right}</div>
          </div>
        </div>
        <div className="sheet__body">{children}</div>
        {footer ? <div className="sheet__footer">{footer}</div> : null}
      </div>
    </>
  )
}

export interface ActionSheetAction {
  label: string
  onClick: () => void
  destructive?: boolean
}

interface ActionSheetProps {
  message?: string
  actions: ActionSheetAction[]
  onCancel: () => void
  cancelLabel?: string
}

export function ActionSheet({ message, actions, onCancel, cancelLabel }: ActionSheetProps) {
  return (
    <>
      <div className="scrim" onClick={onCancel} aria-hidden="true" />
      <div className="action-sheet" role="dialog" aria-modal="true" aria-label={message}>
        <div className="action-sheet__group">
          {message ? <p className="action-sheet__message">{message}</p> : null}
          {actions.map((action) => (
            <button
              key={action.label}
              type="button"
              className={`action-sheet__item pressable${
                action.destructive ? ' action-sheet__item--destructive' : ''
              }`}
              onClick={action.onClick}
            >
              {action.label}
            </button>
          ))}
        </div>
        <div className="action-sheet__group action-sheet__group--cancel">
          <button
            type="button"
            className="action-sheet__item action-sheet__item--cancel pressable"
            onClick={onCancel}
          >
            {cancelLabel ?? S.actions.cancel}
          </button>
        </div>
      </div>
    </>
  )
}
