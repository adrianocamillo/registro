import { describe, expect, test } from 'vitest'
import { barScaleMax, isOutOfRange, roundVolume, summarizeVolume, volumeStatus } from './status'
import { T_CHEST } from './fixtures.test-helpers'

/* Petto di test: MEV 4, intervallo 6-10, MRV 12. */

describe('stato: i bordi dell intervallo', () => {
  test('sotto il MEV e il caso piu marcato', () => {
    expect(volumeStatus(3, T_CHEST)).toEqual({
      status: 'underMev',
      tone: 'limit',
      missing: 3,
      excess: 0,
    })
  })

  test('esattamente il MEV e ancora sotto, ma non marcato', () => {
    expect(volumeStatus(4, T_CHEST)).toMatchObject({ status: 'under', tone: 'under', missing: 2 })
  })

  test('un passo sotto il minimo dell intervallo', () => {
    expect(volumeStatus(5, T_CHEST)).toMatchObject({ status: 'under', missing: 1 })
  })

  test('il minimo dell intervallo e dentro', () => {
    expect(volumeStatus(6, T_CHEST)).toMatchObject({ status: 'in', missing: 0, excess: 0 })
  })

  test('il massimo dell intervallo e dentro', () => {
    expect(volumeStatus(10, T_CHEST)).toMatchObject({ status: 'in' })
  })

  test('un passo sopra il massimo', () => {
    expect(volumeStatus(11, T_CHEST)).toMatchObject({ status: 'over', tone: 'over', excess: 1 })
  })

  test('esattamente il MRV e ancora sopra, ma non marcato', () => {
    expect(volumeStatus(12, T_CHEST)).toMatchObject({ status: 'over', excess: 2 })
  })

  test('oltre il MRV e il caso piu marcato', () => {
    expect(volumeStatus(13, T_CHEST)).toMatchObject({
      status: 'overMrv',
      tone: 'limit',
      excess: 3,
    })
  })

  test('zero quando il MEV e zero non e sotto il minimo assoluto', () => {
    const glutes = { ...T_CHEST, id: 'glutes' as const, mev: 0, mavMin: 4, mavMax: 12, mrv: 16 }
    expect(volumeStatus(0, glutes)).toMatchObject({ status: 'under', tone: 'under', missing: 4 })
  })
})

describe('stato: coerenza con il numero mostrato', () => {
  test('arrotonda per eccesso a meta', () => {
    expect(roundVolume(5.5)).toBe(6)
    expect(roundVolume(5.4999)).toBe(5)
  })

  test('5.5 viene mostrato come 6 e quindi e dentro', () => {
    const shown = roundVolume(5.5)
    expect(shown).toBe(6)
    expect(volumeStatus(shown, T_CHEST).status).toBe('in')
  })

  test('5.4 viene mostrato come 5 e quindi e sotto di una serie', () => {
    const shown = roundVolume(5.4)
    expect(shown).toBe(5)
    expect(volumeStatus(shown, T_CHEST)).toMatchObject({ status: 'under', missing: 1 })
  })

  test('10.49 viene mostrato come 10 e quindi e dentro', () => {
    expect(volumeStatus(roundVolume(10.49), T_CHEST).status).toBe('in')
  })

  test('10.5 viene mostrato come 11 e quindi e sopra di una serie', () => {
    expect(volumeStatus(roundVolume(10.5), T_CHEST)).toMatchObject({ status: 'over', excess: 1 })
  })
})

describe('stato: fuori range', () => {
  test('solo Dentro e dentro', () => {
    expect(isOutOfRange('in')).toBe(false)
    expect(isOutOfRange('under')).toBe(true)
    expect(isOutOfRange('underMev')).toBe(true)
    expect(isOutOfRange('over')).toBe(true)
    expect(isOutOfRange('overMrv')).toBe(true)
  })
})

describe('stato: scala della barra', () => {
  test('comprende sempre il MRV', () => {
    expect(barScaleMax(T_CHEST)).toBeGreaterThanOrEqual(T_CHEST.mrv)
  })

  test('si allarga se il valore supera il MRV', () => {
    expect(barScaleMax(T_CHEST, 30)).toBeGreaterThanOrEqual(30)
  })

  test('non e mai zero', () => {
    const zero = { ...T_CHEST, mev: 0, mavMin: 0, mavMax: 0, mrv: 0 }
    expect(barScaleMax(zero, 0)).toBe(1)
  })
})

describe('sintesi: quanti muscoli nel range', () => {
  const muscles = [T_CHEST, { ...T_CHEST, id: 'biceps' as const, name: 'Bicipiti' }]

  test('conta dentro e fuori, sui valori arrotondati', () => {
    const summary = summarizeVolume(muscles, (m) => (m.id === 'chest' ? 7.4 : 2))
    expect(summary.inRange.map((m) => m.id)).toEqual(['chest'])
    expect(summary.outOfRange.map((m) => m.id)).toEqual(['biceps'])
    expect(summary.total).toBe(2)
  })

  test('un valore che arrotonda dentro conta come dentro', () => {
    const summary = summarizeVolume([T_CHEST], () => 5.5)
    expect(summary.inRange).toHaveLength(1)
  })

  test('senza muscoli non c e niente da contare', () => {
    expect(summarizeVolume([], () => 0)).toMatchObject({ total: 0 })
  })
})
