/* Liste "inset grouped": sezione, riga, riga che apre qualcosa. */

import type { ReactNode } from 'react'
import { Icon } from './Icon'

interface SectionProps {
  header?: ReactNode
  footer?: ReactNode
  tight?: boolean
  children: ReactNode
}

export function Section({ header, footer, tight, children }: SectionProps) {
  return (
    <section className={tight ? 'section section--tight' : 'section'}>
      {header ? <h3 className="section__header">{header}</h3> : null}
      {children}
      {footer ? <p className="section__footer">{footer}</p> : null}
    </section>
  )
}

export function List({ children }: { children: ReactNode }) {
  return <div className="list">{children}</div>
}

interface RowProps {
  title: ReactNode
  subtitle?: ReactNode
  value?: ReactNode
  accessory?: ReactNode
  onClick?: () => void
  chevron?: boolean
  destructive?: boolean
  centered?: boolean
  strong?: boolean
  disabled?: boolean
  label?: string
}

export function Row({
  title,
  subtitle,
  value,
  accessory,
  onClick,
  chevron,
  destructive,
  centered,
  strong,
  disabled,
  label,
}: RowProps) {
  const className = [
    'list__row',
    onClick ? 'pressable' : '',
    destructive ? 'list__row--destructive' : '',
    centered ? 'list__row--centered' : '',
  ]
    .filter(Boolean)
    .join(' ')

  const content = (
    <>
      {centered ? (
        <span className={strong ? 'list__title list__title--strong' : 'list__title'}>{title}</span>
      ) : (
        <span className="list__main">
          <span className={strong ? 'list__title list__title--strong' : 'list__title'}>{title}</span>
          {subtitle ? <span className="list__subtitle">{subtitle}</span> : null}
        </span>
      )}
      {value !== undefined ? <span className="list__value num">{value}</span> : null}
      {accessory}
      {chevron ? (
        <span className="list__chevron">
          <Icon name="chevronRight" size={15} strokeWidth={2.4} />
        </span>
      ) : null}
    </>
  )

  if (!onClick) return <div className={className}>{content}</div>

  return (
    <button type="button" className={className} onClick={onClick} disabled={disabled} aria-label={label}>
      {content}
    </button>
  )
}
