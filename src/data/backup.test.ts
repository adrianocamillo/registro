import { describe, expect, test } from 'vitest'
import { BACKUP_STALE_DAYS, daysSinceBackup } from './backup'

describe('backup: quanto e vecchio', () => {
  const now = Date.UTC(2026, 10, 28)

  test('senza backup non c e un numero di giorni', () => {
    expect(daysSinceBackup(null, now)).toBeNull()
  })

  test('oggi sono zero giorni', () => {
    expect(daysSinceBackup(now, now)).toBe(0)
  })

  test('conta i giorni interi passati', () => {
    expect(daysSinceBackup(now - 13 * 86_400_000, now)).toBe(13)
    expect(daysSinceBackup(now - 14 * 86_400_000, now)).toBe(14)
  })

  test('il badge scatta a 14 giorni', () => {
    expect(daysSinceBackup(now - 13 * 86_400_000, now)! >= BACKUP_STALE_DAYS).toBe(false)
    expect(daysSinceBackup(now - 14 * 86_400_000, now)! >= BACKUP_STALE_DAYS).toBe(true)
  })
})
