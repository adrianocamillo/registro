/* Controlli di base: segmentato, interruttore, stepper, stato vuoto. */

import { useId } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

interface SegmentedProps<T extends string> {
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  label: string
  scroll?: boolean
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
  scroll,
}: SegmentedProps<T>) {
  return (
    <div
      className={scroll ? 'segmented segmented--scroll' : 'segmented'}
      role="radiogroup"
      aria-label={label}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          className={`segmented__item pressable${
            option.value === value ? ' segmented__item--active' : ''
          }`}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
}

export function Switch({ checked, onChange, label }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="switch"
      onClick={() => onChange(!checked)}
    />
  )
}

interface StepperProps {
  value: number | null
  onChange: (value: number | null) => void
  min?: number
  max?: number
  label: string
  compact?: boolean
  inputId?: string
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 999,
  label,
  compact,
  inputId,
}: StepperProps) {
  const fallbackId = useId()
  const id = inputId ?? fallbackId
  const current = value ?? 0

  const clamp = (next: number) => Math.min(max, Math.max(min, next))

  return (
    <div className={compact ? 'stepper stepper--compact' : 'stepper'}>
      <button
        type="button"
        className="stepper__btn pressable"
        onClick={() => onChange(clamp(current - 1))}
        disabled={value !== null && value <= min}
        aria-label={`${label}: una in meno`}
      >
        <Icon name="minus" size={20} strokeWidth={2.2} />
      </button>
      <div className="stepper__divider" />
      <input
        id={id}
        className={`stepper__field num${value === null ? ' stepper__field--empty' : ''}`}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value === null ? '' : String(value)}
        placeholder="–"
        aria-label={label}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, '')
          onChange(digits === '' ? null : clamp(Number(digits)))
        }}
        onFocus={(event) => event.target.select()}
      />
      <div className="stepper__divider" />
      <button
        type="button"
        className="stepper__btn pressable"
        onClick={() => onChange(clamp(current + 1))}
        disabled={value !== null && value >= max}
        aria-label={`${label}: una in più`}
      >
        <Icon name="plus" size={20} strokeWidth={2.2} />
      </button>
    </div>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="empty">
      <p className="empty__title">{title}</p>
      {children ? <p className="empty__text">{children}</p> : null}
    </div>
  )
}

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  const percent = max > 0 ? Math.min(100, (value / max) * 100) : 0
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-label={label}
    >
      <div className="progress__fill" style={{ width: `${percent}%` }} />
    </div>
  )
}
