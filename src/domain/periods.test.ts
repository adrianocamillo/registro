import { describe, expect, test } from 'vitest'
import { coveredDays, periodWindow, previousWindow } from './periods'

const TODAY = '2026-11-28'

describe('finestre: durata', () => {
  test('Ciclo usa la durata del ciclo attivo', () => {
    const w = periodWindow('cycle', TODAY, 8, '2026-01-01')
    expect(w).toMatchObject({ from: '2026-11-21', to: TODAY, days: 8 })
  })

  test('Ciclo segue un ciclo di durata diversa', () => {
    expect(periodWindow('cycle', TODAY, 5, null).from).toBe('2026-11-24')
  })

  test('Mese sono 30 giorni scorrevoli', () => {
    expect(periodWindow('month', TODAY, 8, '2026-01-01')).toMatchObject({
      from: '2026-10-30',
      days: 30,
    })
  })

  test('3 mesi sono 90 giorni, Anno 365', () => {
    expect(periodWindow('quarter', TODAY, 8, '2026-01-01').days).toBe(90)
    expect(periodWindow('year', TODAY, 8, '2026-01-01').days).toBe(365)
  })

  test('Tutto parte dalla prima seduta', () => {
    const w = periodWindow('all', TODAY, 8, '2026-11-22')
    expect(w).toMatchObject({ from: '2026-11-22', to: TODAY, days: 7 })
  })

  test('Tutto senza dati e un giorno solo, non zero', () => {
    expect(periodWindow('all', TODAY, 8, null)).toMatchObject({ from: TODAY, days: 1 })
  })
})

describe('finestre: dati parziali', () => {
  test('segnala parziale se i dati iniziano dentro la finestra', () => {
    expect(periodWindow('month', TODAY, 8, '2026-11-20').partial).toBe(true)
  })

  test('non e parziale se i dati coprono tutta la finestra', () => {
    expect(periodWindow('month', TODAY, 8, '2026-01-01').partial).toBe(false)
  })

  test('senza dati non ha senso parlare di parziale', () => {
    expect(periodWindow('month', TODAY, 8, null).partial).toBe(false)
  })

  test('conta i giorni coperti dai dati', () => {
    const w = periodWindow('cycle', TODAY, 8, '2026-11-26')
    expect(coveredDays(w, '2026-11-26')).toBe(3)
    expect(coveredDays(w, '2026-01-01')).toBe(8)
    expect(coveredDays(w, null)).toBe(0)
  })
})

describe('finestre: periodo precedente', () => {
  test('e attaccato a quello corrente e della stessa durata', () => {
    const w = periodWindow('cycle', TODAY, 8, '2026-01-01')
    const prev = previousWindow(w)
    expect(prev).toMatchObject({ from: '2026-11-13', to: '2026-11-20', days: 8 })
  })

  test('Tutto non ha un periodo precedente', () => {
    expect(previousWindow(periodWindow('all', TODAY, 8, '2026-01-01'))).toBeNull()
  })

  test('le due finestre non si sovrappongono e non lasciano buchi', () => {
    const w = periodWindow('month', TODAY, 8, '2026-01-01')
    const prev = previousWindow(w)!
    expect(prev.to < w.from).toBe(true)
    expect(prev.days).toBe(w.days)
  })
})
