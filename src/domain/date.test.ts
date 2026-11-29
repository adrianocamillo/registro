import { describe, expect, test } from 'vitest'
import {
  addDays,
  capitalize,
  compareDates,
  daysBetween,
  endOfMonth,
  formatDayMonth,
  formatDayNumeric,
  formatLong,
  formatMonthYear,
  formatShort,
  formatWeekday,
  fromParts,
  inclusiveDayCount,
  isInRange,
  isValidDate,
  maxDate,
  minDate,
  monthKey,
  startOfMonth,
  startOfWeek,
  today,
  toParts,
} from './date'

describe('date: validazione', () => {
  test('accetta una data reale', () => {
    expect(isValidDate('2026-02-28')).toBe(true)
  })

  test('rifiuta il 30 febbraio', () => {
    expect(isValidDate('2026-02-30')).toBe(false)
  })

  test('rifiuta un formato diverso', () => {
    expect(isValidDate('28/11/2026')).toBe(false)
    expect(isValidDate('2026-2-8')).toBe(false)
  })

  test('accetta il 29 febbraio di un anno bisestile', () => {
    expect(isValidDate('2028-02-29')).toBe(true)
    expect(isValidDate('2026-02-29')).toBe(false)
  })
})

describe('date: aritmetica', () => {
  test('somma giorni dentro il mese', () => {
    expect(addDays('2026-11-28', 3)).toBe('2026-12-01')
  })

  test('sottrae giorni oltre il cambio di anno', () => {
    expect(addDays('2027-01-02', -5)).toBe('2026-12-28')
  })

  test('attraversa il passaggio all ora legale senza perdere un giorno', () => {
    // In Italia l'ora legale inizia il 29 marzo 2026.
    expect(addDays('2026-03-28', 2)).toBe('2026-03-30')
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2)
  })

  test('attraversa il ritorno all ora solare senza aggiungere un giorno', () => {
    // L'ora solare torna il 25 ottobre 2026.
    expect(addDays('2026-10-24', 2)).toBe('2026-10-26')
    expect(daysBetween('2026-10-24', '2026-10-26')).toBe(2)
  })

  test('la distanza e negativa se la seconda data viene prima', () => {
    expect(daysBetween('2026-11-28', '2026-11-21')).toBe(-7)
  })

  test('conta i giorni inclusi', () => {
    expect(inclusiveDayCount('2026-11-22', '2026-11-28')).toBe(7)
    expect(inclusiveDayCount('2026-11-28', '2026-11-28')).toBe(1)
  })
})

describe('date: confini', () => {
  test('inizio e fine mese', () => {
    expect(startOfMonth('2026-11-28')).toBe('2026-11-01')
    expect(endOfMonth('2026-11-28')).toBe('2026-11-30')
    expect(endOfMonth('2026-02-10')).toBe('2026-02-28')
    expect(endOfMonth('2026-12-31')).toBe('2026-12-31')
  })

  test('la settimana inizia di lunedi', () => {
    expect(startOfWeek('2026-11-28')).toBe('2026-11-23') // sabato -> lunedi
    expect(startOfWeek('2026-11-23')).toBe('2026-11-23')
    expect(startOfWeek('2026-11-29')).toBe('2026-11-23') // domenica
  })
})

describe('date: oggi e formato', () => {
  test('oggi usa il fuso locale, non UTC', () => {
    // 23:30 locale: in UTC sarebbe gia il giorno dopo in inverno italiano.
    const now = new Date(2026, 10, 28, 23, 30)
    expect(today(now)).toBe('2026-11-28')
  })

  test('formato breve in italiano senza punti', () => {
    expect(formatShort('2026-11-28')).toBe('sab 28 nov')
  })
})

describe('date: confronti e formati lunghi', () => {
  test('minimo, massimo e intervallo', () => {
    expect(minDate('2026-11-28', '2026-11-20')).toBe('2026-11-20')
    expect(maxDate('2026-11-28', '2026-11-20')).toBe('2026-11-28')
    expect(isInRange('2026-11-24', '2026-11-20', '2026-11-28')).toBe(true)
    expect(isInRange('2026-11-29', '2026-11-20', '2026-11-28')).toBe(false)
  })

  test('ordina le date come stringhe', () => {
    expect(compareDates('2026-11-20', '2026-11-28')).toBe(-1)
    expect(compareDates('2026-11-28', '2026-11-28')).toBe(0)
    expect(compareDates('2026-12-01', '2026-11-28')).toBe(1)
  })

  test('formati in italiano', () => {
    expect(formatLong('2026-11-28')).toBe('28 novembre 2026')
    expect(formatDayMonth('2026-11-28')).toBe('28 novembre')
    expect(formatMonthYear('2026-11-28')).toBe('novembre 2026')
    expect(formatWeekday('2026-11-28')).toBe('sabato')
    expect(formatDayNumeric('2026-11-28')).toBe('28/11')
  })

  test('la chiave del mese e anno-mese', () => {
    expect(monthKey('2026-11-28')).toBe('2026-11')
  })

  test('la maiuscola iniziale non rompe le stringhe vuote', () => {
    expect(capitalize('sabato')).toBe('Sabato')
    expect(capitalize('')).toBe('')
  })

  test('da parti a stringa e ritorno', () => {
    expect(fromParts({ year: 2026, month: 1, day: 5 })).toBe('2026-01-05')
    expect(toParts('2026-01-05')).toEqual({ year: 2026, month: 1, day: 5 })
    expect(() => toParts('non una data')).toThrow()
  })
})
