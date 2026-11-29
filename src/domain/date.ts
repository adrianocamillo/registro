/* ==========================================================================
   Date locali in formato YYYY-MM-DD. L'aritmetica passa per UTC a mezzanotte,
   cosi' l'ora legale non sposta nulla.
   ========================================================================== */

import type { LocalDate } from './types'

const MS_PER_DAY = 86_400_000
const ISO_RE = /^(\d{4})-(\d{2})-(\d{2})$/

export interface DateParts {
  year: number
  month: number // 1-12
  day: number // 1-31
}

export function isValidDate(value: string): value is LocalDate {
  const m = ISO_RE.exec(value)
  if (!m) return false
  const year = Number(m[1])
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) return false
  const probe = new Date(Date.UTC(year, month - 1, day))
  return (
    probe.getUTCFullYear() === year &&
    probe.getUTCMonth() === month - 1 &&
    probe.getUTCDate() === day
  )
}

export function toParts(date: LocalDate): DateParts {
  const m = ISO_RE.exec(date)
  if (!m) throw new Error(`Data non valida: ${date}`)
  return { year: Number(m[1]), month: Number(m[2]), day: Number(m[3]) }
}

export function fromParts({ year, month, day }: DateParts): LocalDate {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${String(year).padStart(4, '0')}-${pad(month)}-${pad(day)}`
}

function toUtcMs(date: LocalDate): number {
  const { year, month, day } = toParts(date)
  return Date.UTC(year, month - 1, day)
}

function fromUtcMs(ms: number): LocalDate {
  const d = new Date(ms)
  return fromParts({
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate(),
  })
}

/** La data di oggi secondo il fuso del telefono. */
export function today(now: Date = new Date()): LocalDate {
  return fromParts({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate(),
  })
}

export function addDays(date: LocalDate, days: number): LocalDate {
  return fromUtcMs(toUtcMs(date) + days * MS_PER_DAY)
}

/** Giorni da `from` a `to`. Positivo se `to` viene dopo. */
export function daysBetween(from: LocalDate, to: LocalDate): number {
  return Math.round((toUtcMs(to) - toUtcMs(from)) / MS_PER_DAY)
}

export function compareDates(a: LocalDate, b: LocalDate): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function minDate(a: LocalDate, b: LocalDate): LocalDate {
  return a <= b ? a : b
}

export function maxDate(a: LocalDate, b: LocalDate): LocalDate {
  return a >= b ? a : b
}

/** Numero di giorni inclusi fra due date comprese. */
export function inclusiveDayCount(from: LocalDate, to: LocalDate): number {
  return daysBetween(from, to) + 1
}

export function isInRange(date: LocalDate, from: LocalDate, to: LocalDate): boolean {
  return date >= from && date <= to
}

export function startOfMonth(date: LocalDate): LocalDate {
  const { year, month } = toParts(date)
  return fromParts({ year, month, day: 1 })
}

export function endOfMonth(date: LocalDate): LocalDate {
  const { year, month } = toParts(date)
  const nextMonth = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 }
  return addDays(fromParts({ ...nextMonth, day: 1 }), -1)
}

export function monthKey(date: LocalDate): string {
  return date.slice(0, 7)
}

/** Lunedi' della settimana a cui appartiene la data. */
export function startOfWeek(date: LocalDate): LocalDate {
  const { year, month, day } = toParts(date)
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay() // 0 = domenica
  const offset = (weekday + 6) % 7
  return addDays(date, -offset)
}

/* --- Formattazione, sempre it-IT ---------------------------------------- */

function asLocalDate(date: LocalDate): Date {
  const { year, month, day } = toParts(date)
  return new Date(year, month - 1, day)
}

const fmtShort = new Intl.DateTimeFormat('it-IT', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
})
const fmtMedium = new Intl.DateTimeFormat('it-IT', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const fmtDayMonth = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'long' })
const fmtMonthYear = new Intl.DateTimeFormat('it-IT', { month: 'long', year: 'numeric' })
const fmtWeekdayLong = new Intl.DateTimeFormat('it-IT', { weekday: 'long' })
const fmtDayNum = new Intl.DateTimeFormat('it-IT', { day: 'numeric', month: 'numeric' })

/** "sab 28 nov" */
export function formatShort(date: LocalDate): string {
  return fmtShort.format(asLocalDate(date)).replace(/\./g, '')
}

/** "28 novembre 2026" */
export function formatLong(date: LocalDate): string {
  return fmtMedium.format(asLocalDate(date))
}

/** "28 novembre" */
export function formatDayMonth(date: LocalDate): string {
  return fmtDayMonth.format(asLocalDate(date))
}

/** "novembre 2026" */
export function formatMonthYear(date: LocalDate): string {
  return fmtMonthYear.format(asLocalDate(date))
}

/** "sabato" */
export function formatWeekday(date: LocalDate): string {
  return fmtWeekdayLong.format(asLocalDate(date))
}

/** "28/11" */
export function formatDayNumeric(date: LocalDate): string {
  return fmtDayNum.format(asLocalDate(date))
}

export function capitalize(text: string): string {
  return text.length === 0 ? text : text[0]!.toUpperCase() + text.slice(1)
}
