import { describe, expect, test } from 'vitest'
import {
  addDays,
  daysBetween,
  endOfMonth,
  formatShort,
  inclusiveDayCount,
  isValidDate,
  startOfMonth,
  startOfWeek,
  today,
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
