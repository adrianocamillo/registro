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
import { DEFAULT_MUSCLES } from '@/domain/muscles'
import { CURRENT_PLAN, PLAN_1, PLAN_2, planOfWorkout } from '@/domain/plans'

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

describe('import: dalla versione 1 del piano a quella corrente', () => {
  /** Un archivio come quello salvato dal piano precedente. */
  const v1 = {
    schemaVersion: 1,
    muscles: DEFAULT_MUSCLES,
    exercises: [
      // Rinominato dal piano nuovo, ma archiviato a mano: resta archiviato.
      {
        id: 'triceps-extension',
        name: 'Triceps extension',
        weights: { triceps: 1 },
        variant: '',
        note: '',
        archived: true,
      },
      // Creato a mano: il piano non lo tocca.
      {
        id: 'lying-neck-curl',
        name: 'Lying neck curl',
        weights: {},
        variant: '',
        note: '',
        archived: false,
      },
    ],
    workouts: PLAN_1.workouts,
    cycle: { startDate: '2026-11-01', days: PLAN_1.cycleDays },
    settings: { appearance: 'auto', indirectCounting: 'half', includeOptional: true },
    sessions: [
      {
        id: 'ses-1',
        date: '2026-11-02',
        workoutId: 'legs',
        workoutName: 'Legs',
        status: 'closed',
        sets: [
          {
            id: 'set-1',
            slot: 2,
            position: 0,
            exerciseId: 'pistol-squat',
            exerciseName: 'Pistol squat',
            reps: 7,
          },
        ],
        createdAt: 1,
        updatedAt: 1,
      },
    ],
  }

  const migrated = parseDatabase(v1, '2026-11-29').database

  test('allenamenti e ciclo passano al piano nuovo', () => {
    expect(migrated.planVersion).toBe(3)
    expect(migrated.workouts.map((w) => w.id)).toEqual([
      'parte-alta-3',
      'parte-bassa-3',
      'grandi-movimenti-3',
      'spalle-braccia-3',
      'parte-alta-bis-3',
      'gambe-3',
    ])
    expect(migrated.cycle.days).toHaveLength(7)
    expect(migrated.cycle.startDate).toBe('2026-11-01')
  })

  test('la seduta registrata resta com era, col suo allenamento di allora', () => {
    expect(migrated.sessions).toHaveLength(1)
    const session = migrated.sessions[0]!
    expect(session.workoutId).toBe('legs')
    expect(session.workoutName).toBe('Legs')
    expect(session.sets[0]).toMatchObject({ exerciseName: 'Pistol squat', reps: 7 })
    // Il piano con cui e stata fatta resta leggibile dal codice.
    expect(planOfWorkout(session.workoutId!)?.version).toBe(1)
  })

  test('la libreria si aggiorna, si allarga e non perde niente', () => {
    const triceps = migrated.exercises.find((e) => e.id === 'triceps-extension')!
    expect(triceps.name).toBe('Overhead tricep extension')
    expect(triceps.archived).toBe(true)

    expect(migrated.exercises.find((e) => e.id === 'band-row-45')?.name).toBe('Band row 45°')
    expect(migrated.exercises.find((e) => e.id === 'lying-neck-curl')?.name).toBe('Lying neck curl')
  })

  test('le voci del piano arrivano con obiettivo e tecnica', () => {
    const spalle = migrated.workouts.find((w) => w.id === 'spalle-braccia-3')!
    expect(spalle.slots[3]!.entries[0]).toMatchObject({
      exerciseId: 'bicep-curl',
      targetReps: '12-15',
      technique: 'myo-reps',
    })
  })
})

describe('import: dalla versione 2 a quella corrente', () => {
  /** Un archivio del piano attuale, con un esercizio di serie modificato. */
  const v2 = {
    schemaVersion: 2,
    planVersion: 2,
    muscles: DEFAULT_MUSCLES,
    exercises: [
      // Modificato a mano: la migrazione non ci mette le mani.
      {
        id: 'dip',
        name: 'Dip alle parallele',
        weights: { chest: 1 },
        variant: 'con zavorra',
        note: 'Cintura da 8 kg.',
        archived: true,
      },
      {
        id: 'lying-neck-curl',
        name: 'Lying neck curl',
        weights: {},
        variant: '',
        note: '',
        archived: false,
      },
    ],
    workouts: PLAN_2.workouts,
    cycle: { startDate: '2026-11-30', days: PLAN_2.cycleDays },
    sessions: [
      // Una Spinta fatta quando la Spinta c'era ancora.
      {
        id: 'ses-spinta',
        date: '2026-12-04',
        workoutId: 'spinta',
        workoutName: 'Spinta',
        status: 'closed',
        sets: [
          {
            id: 'set-1',
            slot: 1,
            position: 0,
            exerciseId: 'decline-push-up',
            exerciseName: 'Decline push-up',
            reps: 12,
          },
        ],
        createdAt: 1,
        updatedAt: 1,
      },
    ],
  }

  const migrated = parseDatabase(v2, '2026-12-03').database

  test('Push-up entra in libreria', () => {
    const pushUp = migrated.exercises.find((e) => e.id === 'push-up')!
    expect(pushUp.name).toBe('Push-up')
    expect(pushUp.weights).toEqual({ chest: 1, frontDelts: 0.5, triceps: 0.5 })
  })

  test('One arm pull-up entra in libreria', () => {
    const oneArm = migrated.exercises.find((e) => e.id === 'one-arm-pull-up')!
    expect(oneArm.name).toBe('One arm pull-up')
    expect(oneArm.weights).toEqual({ lats: 1, biceps: 0.5 })
  })

  test('Lunge entra in libreria', () => {
    const lunge = migrated.exercises.find((e) => e.id === 'lunge')!
    expect(lunge.name).toBe('Lunge')
    expect(lunge.weights).toEqual({ quads: 1, glutes: 0.5 })
  })

  test('la libreria torna quella del piano, ma l archiviazione e tua', () => {
    // Il passaggio di versione riporta gli esercizi del piano a come il piano
    // li vuole. Di quello che hai deciso tu resta l'archiviazione.
    expect(migrated.exercises.find((e) => e.id === 'dip')).toMatchObject({
      name: 'Dip',
      weights: { chest: 1, frontDelts: 0.5, triceps: 0.5 },
      archived: true,
    })
  })

  test('gli esercizi fatti a mano non si perdono', () => {
    expect(migrated.exercises.find((e) => e.id === 'lying-neck-curl')?.name).toBe(
      'Lying neck curl',
    )
  })

  test('la Spinta gia registrata resta, col piano con cui l hai fatta', () => {
    const session = migrated.sessions.find((item) => item.id === 'ses-spinta')!
    expect(session.workoutName).toBe('Spinta')
    expect(session.sets[0]).toMatchObject({ exerciseName: 'Decline push-up', reps: 12 })
    // Spinta e Tirata non esistono nel piano 3: il loro id vive nel 2.
    expect(planOfWorkout(session.workoutId!)?.version).toBe(2)
  })

  test('il piano passa alla versione nuova, il ciclo parte dove partiva', () => {
    expect(migrated.planVersion).toBe(3)
    expect(migrated.workouts.map((w) => w.id)).toEqual(CURRENT_PLAN.workouts.map((w) => w.id))
    expect(migrated.cycle.startDate).toBe('2026-11-30')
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

  test('una serie senza chili e a corpo libero, e i chili strani si sistemano', () => {
    const result = parseDatabase(
      {
        schemaVersion: SCHEMA_VERSION,
        sessions: [
          {
            id: 'a',
            date: '2026-11-28',
            sets: [
              { id: 's1', exerciseId: 'dip', reps: 8 },
              { id: 's2', exerciseId: 'dip', reps: 8, weight: 12 },
              { id: 's3', exerciseId: 'dip', reps: 8, weight: 'tanti' },
              { id: 's4', exerciseId: 'dip', reps: 8, weight: -5 },
            ],
          },
        ],
      },
      '2026-11-01',
    )
    expect(result.database.sessions[0]?.sets.map((s) => s.weight)).toEqual([null, 12, null, 0])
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
