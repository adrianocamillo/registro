/* Controlli di base: segmentato, interruttore, stepper, chili, stato vuoto. */

import { useId } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

/** Quello che si scrive in un campo numerico: solo cifre, niente di strano. */
function digitsToNumber(text: string, max: number): number | null {
  const digits = text.replace(/\D/g, '')
  if (digits === '') return null
  return Math.min(max, Number(digits))
}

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
          const next = digitsToNumber(event.target.value, max)
          onChange(next === null ? null : clamp(next))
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

interface WeightFieldProps {
  value: number | null
  onChange: (value: number | null) => void
  label: string
  unit: string
  max?: number
}

/**
 * I chili di una serie. Sta sopra allo stepper e c'e' sempre, anche vuoto:
 * cosi' il piu' e il meno non si spostano mai da sotto il dito. Per gli
 * esercizi a corpo libero resta vuoto e non dice niente.
 */
export function WeightField({ value, onChange, label, unit, max = 999 }: WeightFieldProps) {
  return (
    <label className={`weight${value === null ? ' weight--empty' : ''}`}>
      <input
        className={`weight__field num${value === null ? ' weight__field--empty' : ''}`}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value === null ? '' : String(value)}
        placeholder="–"
        aria-label={label}
        onChange={(event) => onChange(digitsToNumber(event.target.value, max))}
        onFocus={(event) => event.target.select()}
      />
      <span className="weight__unit">{unit}</span>
    </label>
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
