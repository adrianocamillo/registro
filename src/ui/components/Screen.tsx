/* Impalcatura di una schermata: barra con large title che si comprime,
   area scorrevole che ricorda la sua posizione. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

const scrollMemory = new Map<string, number>()
const COLLAPSE_AT = 28

interface ScreenProps {
  /** Chiave per ricordare lo scroll. */
  id: string
  title: string
  subtitle?: ReactNode
  left?: ReactNode
  right?: ReactNode
  /** Barra fissa in fondo, dentro l'area sicura. */
  footer?: ReactNode
  children: ReactNode
}

export function Screen({ id, title, subtitle, left, right, footer, children }: ScreenProps) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [collapsed, setCollapsed] = useState(false)
  const frame = useRef(0)

  useLayoutEffect(() => {
    const element = scrollRef.current
    if (!element) return
    const saved = scrollMemory.get(id) ?? 0
    element.scrollTop = saved
    setCollapsed(saved > COLLAPSE_AT)
  }, [id])

  const onScroll = useCallback(() => {
    const element = scrollRef.current
    if (!element) return
    if (frame.current) return
    frame.current = requestAnimationFrame(() => {
      frame.current = 0
      const top = element.scrollTop
      scrollMemory.set(id, top)
      setCollapsed(top > COLLAPSE_AT)
    })
  }, [id])

  useEffect(() => () => cancelAnimationFrame(frame.current), [])

  return (
    <section className="screen">
      <header className={`nav${collapsed ? ' nav--bordered' : ''}`}>
        <div className="nav__bar">
          <div className="nav__side">{left}</div>
          <div
            className={`nav__compact-title${collapsed ? ' nav__compact-title--visible' : ''}`}
            aria-hidden="true"
          >
            {title}
          </div>
          <div className="nav__side nav__side--right">{right}</div>
        </div>
        <div className={`nav__large${collapsed ? ' nav__large--collapsed' : ''}`}>
          <div className="nav__large-inner">
            <h1 className="nav__large-title">{title}</h1>
            {subtitle ? <p className="nav__subtitle">{subtitle}</p> : null}
          </div>
        </div>
      </header>

      <div className="screen__scroll scroller" ref={scrollRef} onScroll={onScroll}>
        <div className="screen__inner">{children}</div>
      </div>

      {footer ? (
        <div className="screen__footer">
          <div className="screen__inner">{footer}</div>
        </div>
      ) : null}
    </section>
  )
}

interface NavButtonProps {
  onClick: () => void
  children: ReactNode
  label?: string
  strong?: boolean
  disabled?: boolean
}

export function NavButton({ onClick, children, label, strong, disabled }: NavButtonProps) {
  return (
    <button
      type="button"
      className={`nav__action pressable-fade${strong ? ' nav__action--strong' : ''}`}
      onClick={onClick}
      aria-label={label}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

export function NavIconButton(props: NavButtonProps) {
  return (
    <button
      type="button"
      className="nav__action nav__action--icon pressable-fade"
      onClick={props.onClick}
      aria-label={props.label}
      disabled={props.disabled}
    >
      {props.children}
    </button>
  )
}
