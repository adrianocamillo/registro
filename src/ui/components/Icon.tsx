/* Icone in stile SF Symbols: tratto per lo stato normale, piene quando attive. */

export type IconName =
  | 'today'
  | 'history'
  | 'stats'
  | 'plan'
  | 'chevronRight'
  | 'chevronLeft'
  | 'chevronDown'
  | 'plus'
  | 'minus'
  | 'gear'
  | 'check'
  | 'checkCircle'
  | 'close'
  | 'more'
  | 'arrowUp'
  | 'arrowDown'
  | 'warning'
  | 'share'
  | 'trash'
  | 'search'
  | 'swap'
  | 'drag'
  | 'calendar'
  | 'note'

interface Shape {
  /** Contorno. */
  d: string
  /** Variante piena, dove ha senso (tab bar). */
  filled?: string
  fillRule?: 'evenodd'
}

const SHAPES: Record<IconName, Shape> = {
  today: {
    d: 'M4.5 7.5h15M6.5 4.5v2M17.5 4.5v2M5.5 6.5h13a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1ZM8 11.5h3M8 15.5h8M13.5 11.5h2.5',
    filled:
      'M6.5 3.5a.9.9 0 0 1 .9.9v1.1h9.2V4.4a.9.9 0 1 1 1.8 0v1.1h.6a2 2 0 0 1 2 2V8H3v-.5a2 2 0 0 1 2-2h.6V4.4a.9.9 0 0 1 .9-.9ZM3 9.5h18v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9Zm4.2 2.6a.8.8 0 0 0 0 1.6h3a.8.8 0 0 0 0-1.6h-3Zm5.6 0a.8.8 0 0 0 0 1.6h3a.8.8 0 0 0 0-1.6h-3Zm-5.6 4a.8.8 0 0 0 0 1.6h8.6a.8.8 0 0 0 0-1.6H7.2Z',
    fillRule: 'evenodd',
  },
  history: {
    d: 'M12 7.5v4.8l3 1.8M3.8 12a8.2 8.2 0 1 0 2.4-5.8M3.5 5v4h4',
    filled:
      'M12 3.8a8.2 8.2 0 1 1-5.8 2.4V5a.8.8 0 0 0-1.6 0v4c0 .44.36.8.8.8h4a.8.8 0 0 0 0-1.6H6.6A6.6 6.6 0 1 1 5.4 12 .8.8 0 0 0 3.8 12 8.2 8.2 0 0 0 12 20.2 8.2 8.2 0 0 0 12 3.8Zm0 3.1a.8.8 0 0 1 .8.8v3.9l2.6 1.56a.8.8 0 1 1-.82 1.38l-3-1.8a.8.8 0 0 1-.38-.68V7.7a.8.8 0 0 1 .8-.8Z',
  },
  stats: {
    d: 'M5.5 19.5v-6M12 19.5V8.5M18.5 19.5v-9',
    filled:
      'M5.5 12.2a1.3 1.3 0 0 1 1.3 1.3v6a1.3 1.3 0 0 1-2.6 0v-6a1.3 1.3 0 0 1 1.3-1.3Zm6.5-5a1.3 1.3 0 0 1 1.3 1.3v11a1.3 1.3 0 1 1-2.6 0v-11A1.3 1.3 0 0 1 12 7.2Zm6.5 2a1.3 1.3 0 0 1 1.3 1.3v9a1.3 1.3 0 1 1-2.6 0v-9a1.3 1.3 0 0 1 1.3-1.3Z',
  },
  plan: {
    d: 'M4.5 6.5h15M4.5 12h15M4.5 17.5h15',
    filled:
      'M4.5 5.2h15a1.3 1.3 0 0 1 0 2.6h-15a1.3 1.3 0 0 1 0-2.6Zm0 5.5h15a1.3 1.3 0 0 1 0 2.6h-15a1.3 1.3 0 0 1 0-2.6Zm0 5.5h15a1.3 1.3 0 1 1 0 2.6h-15a1.3 1.3 0 1 1 0-2.6Z',
  },
  chevronRight: { d: 'm9.5 5.5 6.5 6.5-6.5 6.5' },
  chevronLeft: { d: 'm14.5 5.5-6.5 6.5 6.5 6.5' },
  chevronDown: { d: 'm5.5 9.5 6.5 6.5 6.5-6.5' },
  plus: { d: 'M12 5v14M5 12h14' },
  minus: { d: 'M5 12h14' },
  gear: {
    d: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4ZM19.3 14a1.4 1.4 0 0 0 .28 1.54l.05.05a1.7 1.7 0 1 1-2.4 2.4l-.05-.05a1.4 1.4 0 0 0-1.54-.28 1.4 1.4 0 0 0-.85 1.28v.14a1.7 1.7 0 1 1-3.4 0v-.07a1.4 1.4 0 0 0-.92-1.28 1.4 1.4 0 0 0-1.54.28l-.05.05a1.7 1.7 0 1 1-2.4-2.4l.05-.05a1.4 1.4 0 0 0 .28-1.54 1.4 1.4 0 0 0-1.28-.85h-.14a1.7 1.7 0 1 1 0-3.4h.07a1.4 1.4 0 0 0 1.28-.92 1.4 1.4 0 0 0-.28-1.54l-.05-.05a1.7 1.7 0 1 1 2.4-2.4l.05.05a1.4 1.4 0 0 0 1.54.28h.07a1.4 1.4 0 0 0 .85-1.28v-.14a1.7 1.7 0 1 1 3.4 0v.07a1.4 1.4 0 0 0 .85 1.28 1.4 1.4 0 0 0 1.54-.28l.05-.05a1.7 1.7 0 1 1 2.4 2.4l-.05.05a1.4 1.4 0 0 0-.28 1.54v.07a1.4 1.4 0 0 0 1.28.85h.14a1.7 1.7 0 1 1 0 3.4h-.07a1.4 1.4 0 0 0-1.28.85Z' },
  check: { d: 'm5 12.5 4.5 4.5L19 7' },
  checkCircle: { d: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17Zm-3.5-8.8 2.6 2.6 4.6-5' },
  close: { d: 'M6 6l12 12M18 6 6 18' },
  more: { d: 'M6 12h.01M12 12h.01M18 12h.01' },
  arrowUp: { d: 'M12 19V5M6 11l6-6 6 6' },
  arrowDown: { d: 'M12 5v14M6 13l6 6 6-6' },
  warning: { d: 'M12 8.5v4.5M12 16.5h.01M10.3 4.3 3 17a1.9 1.9 0 0 0 1.7 2.9h14.6A1.9 1.9 0 0 0 21 17L13.7 4.3a2 2 0 0 0-3.4 0Z' },
  share: { d: 'M12 15.5V4M8 7.5 12 3.5l4 4M5.5 13v6.5a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V13' },
  trash: { d: 'M4.5 6.5h15M9.5 6.5V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v1.5M6.5 6.5l.8 12a1 1 0 0 0 1 1h7.4a1 1 0 0 0 1-1l.8-12' },
  search: { d: 'M11 17.5a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13ZM16 16l4 4' },
  swap: { d: 'M4.5 8.5h13M14 5l3.5 3.5L14 12M19.5 15.5h-13M10 12l-3.5 3.5L10 19' },
  drag: { d: 'M7.5 9.5h9M7.5 14.5h9' },
  calendar: { d: 'M4.5 7.5h15M6.5 4.5v2M17.5 4.5v2M5.5 6.5h13a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1h-13a1 1 0 0 1-1-1v-11a1 1 0 0 1 1-1Z' },
  note: { d: 'M7 5.5h10a1.5 1.5 0 0 1 1.5 1.5v10a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 17V7A1.5 1.5 0 0 1 7 5.5ZM9 9.5h6M9 13h4' },
}

interface IconProps {
  name: IconName
  size?: number
  filled?: boolean
  strokeWidth?: number
  className?: string
}

export function Icon({ name, size = 22, filled = false, strokeWidth = 1.7, className }: IconProps) {
  const shape = SHAPES[name]
  const useFilled = filled && shape.filled

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {useFilled ? (
        <path d={shape.filled} fill="currentColor" fillRule={shape.fillRule} />
      ) : (
        <path
          d={shape.d}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  )
}
