import { describe, expect, test } from 'vitest'
import {
  ImportError,
  exportToJson,
  importFromJson,
  mergeDatabases,
  migrateRaw,
  parseDatabase,
} from './schema'
import { SCHEMA_VERSION, seedDatabase } from '@/domain/seed'
import { makeSession, makeSet } from '@/domain/fixtures.test-helpers'

describe('export e import: giro completo', () => {
  test('quello che esce rientra identico', () => {
    const db = seedDatabase('2026-11-01')
    const withSession = {
      ...db,
      sessions: [makeSession('2026-11-02', [makeSet('dip', 9), makeSet('chin-up', null)])],
    }
    const result = importFromJson(exportToJson(withSession))
    expect(result.database).toEqual(withSession)
    expect(result.warnings).toEqual([])
  })

  test('accetta anche il database nudo, senza involucro', () => {
    const db = seedDatabase('2026-11-01')
    const result = importFromJson(JSON.stringify(db))
    expect(result.database.cycle.startDate).toBe('2026-11-01')
  })

  test('il file esportato dichiara la versione dello schema', () => {
    const parsed = JSON.parse(exportToJson(seedDatabase('2026-11-01'))) as Record<string, unknown>
    expect(parsed.app).toBe('registro')
    expect(parsed.schemaVersion).toBe(SCHEMA_VERSION)
    expect(typeof parsed.exportedAt).toBe('string')
  })

  test('un JSON rotto da un errore spiegabile', () => {
    expect(() => importFromJson('{ no')).toThrow(ImportError)
    expect(() => importFromJson('{ no')).toThrow(/JSON/)
  })

  test('un JSON che non e un archivio da un errore spiegabile', () => {
    expect(() => importFromJson('{"ciao":1}')).toThrow(/archivio/)
  })
})

describe('import: versioni dello schema', () => {
  test('una versione piu recente viene rifiutata, non indovinata', () => {
    const db = { ...seedDatabase('2026-11-01'), schemaVersion: SCHEMA_VERSION + 1 }
    expect(() => importFromJson(JSON.stringify(db))).toThrow(/piu recente/)
  })

  test('una versione piu vecchia viene migrata', () => {
    const old = { sessions: [], exercises: [], workouts: [], cycle: null }
    const { raw, warnings } = migrateRaw(old)
    expect(raw.schemaVersion).toBe(SCHEMA_VERSION)
    expect(warnings.length).toBeGreaterThan(0)
  })

  test('la migrazione ripristina i valori di riferimento mancanti', () => {
    const result = parseDatabase({ sessions: [], exercises: [], workouts: [] }, '2026-11-01')
    expect(result.database.muscles).toHaveLength(11)
    expect(result.database.settings.indirectCounting).toBe('half')
  })
})

describe('import: dati di cui non fidarsi', () => {
  test('scarta una seduta con data non valida e lo dice', () => {
    const result = parseDatabase(
      {
        schemaVersion: SCHEMA_VERSION,
        sessions: [{ id: 'a', date: '31/11/2026' }, { id: 'b', date: '2026-11-28' }],
      },
      '2026-11-01',
    )
    expect(result.database.sessions).toHaveLength(1)
    expect(result.warnings.join(' ')).toMatch(/data non valida/)
  })

  test('scarta un esercizio senza nome e lo dice', () => {
    const result = parseDatabase(
      { schemaVersion: SCHEMA_VERSION, exercises: [{ id: 'x' }, { id: 'y', name: 'Ok' }] },
      '2026-11-01',
    )
    expect(result.database.exercises.map((e) => e.id)).toEqual(['y'])
    expect(result.warnings.join(' ')).toMatch(/non erano leggibili/)
  })

  test('normalizza i pesi sui muscoli a 1 oppure 0.5', () => {
    const result = parseDatabase(
      {
        schemaVersion: SCHEMA_VERSION,
        exercises: [{ id: 'x', name: 'X', weights: { chest: 0.9, biceps: 0.2, lats: -1, quads: 'no' } }],
      },
      '2026-11-01',
    )
    expect(result.database.exercises[0]?.weights).toEqual({ chest: 1, biceps: 0.5 })
  })

  test('tiene i valori di volume coerenti: MEV <= minimo <= massimo <= MRV', () => {
    const result = parseDatabase(
      {
        schemaVersion: SCHEMA_VERSION,
        muscles: [{ id: 'chest', name: 'Petto', mev: 10, mavMin: 12, mavMax: 4, mrv: 2 }],
      },
      '2026-11-01',
    )
    const chest = result.database.muscles.find((m) => m.id === 'chest')!
    expect(chest.mavMax).toBeGreaterThanOrEqual(chest.mavMin)
    expect(chest.mrv).toBeGreaterThanOrEqual(chest.mavMax)
  })

  test('arrotonda a interi i valori di volume', () => {
    const result = parseDatabase(
      {
        schemaVersion: SCHEMA_VERSION,
        muscles: [{ id: 'chest', name: 'Petto', mev: 9.7, mavMin: 11.2, mavMax: 19.6, mrv: 21.4 }],
      },
      '2026-11-01',
    )
    const chest = result.database.muscles.find((m) => m.id === 'chest')!
    expect(chest).toMatchObject({ mev: 10, mavMin: 11, mavMax: 20, mrv: 21 })
  })

  test('le ripetizioni non numeriche diventano vuote, non zero', () => {
    const result = parseDatabase(
      {
        schemaVersion: SCHEMA_VERSION,
        sessions: [
          {
            id: 'a',
            date: '2026-11-28',
            sets: [{ id: 's1', exerciseId: 'dip', reps: 'nove' }, { id: 's2', exerciseId: 'dip', reps: 9 }],
          },
        ],
      },
      '2026-11-01',
    )
    expect(result.database.sessions[0]?.sets.map((s) => s.reps)).toEqual([null, 9])
  })

  test('un tag di fastidio inventato viene scartato', () => {
    const result = parseDatabase(
      {
        schemaVersion: SCHEMA_VERSION,
        sessions: [{ id: 'a', date: '2026-11-28', discomfort: ['knees', 'naso'] }],
      },
      '2026-11-01',
    )
    expect(result.database.sessions[0]?.discomfort).toEqual(['knees'])
  })
})

describe('import: unisci', () => {
  const current = {
    ...seedDatabase('2026-11-01'),
    sessions: [
      makeSession('2026-11-02', [makeSet('dip', 9)], { id: 'uno', updatedAt: 100 }),
      makeSession('2026-11-03', [makeSet('dip', 8)], { id: 'due', updatedAt: 100 }),
    ],
  }

  test('aggiunge le sedute che mancano', () => {
    const incoming = {
      ...seedDatabase('2026-11-01'),
      sessions: [makeSession('2026-11-05', [makeSet('dip', 7)], { id: 'tre', updatedAt: 50 })],
    }
    const merged = mergeDatabases(current, incoming)
    expect(merged.sessions.map((s) => s.id).sort()).toEqual(['due', 'tre', 'uno'])
  })

  test('della stessa seduta vince la versione modificata piu tardi', () => {
    const incoming = {
      ...seedDatabase('2026-11-01'),
      sessions: [makeSession('2026-11-02', [makeSet('dip', 12)], { id: 'uno', updatedAt: 500 })],
    }
    const merged = mergeDatabases(current, incoming)
    expect(merged.sessions.find((s) => s.id === 'uno')?.sets[0]?.reps).toBe(12)
  })

  test('una versione piu vecchia non sovrascrive quella attuale', () => {
    const incoming = {
      ...seedDatabase('2026-11-01'),
      sessions: [makeSession('2026-11-02', [makeSet('dip', 1)], { id: 'uno', updatedAt: 10 })],
    }
    const merged = mergeDatabases(current, incoming)
    expect(merged.sessions.find((s) => s.id === 'uno')?.sets[0]?.reps).toBe(9)
  })

  test('aggiunge gli esercizi nuovi e lascia stare quelli che ci sono', () => {
    const incoming = {
      ...seedDatabase('2026-11-01'),
      exercises: [
        { id: 'dip', name: 'Dip rinominato', weights: {}, variant: '', note: '', archived: false },
        { id: 'nuovo', name: 'Nuovo', weights: { chest: 1 }, variant: '', note: '', archived: false },
      ],
    }
    const merged = mergeDatabases(current, incoming)
    expect(merged.exercises.find((e) => e.id === 'dip')?.name).toBe('Dip')
    expect(merged.exercises.some((e) => e.id === 'nuovo')).toBe(true)
  })
})
