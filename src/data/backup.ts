/* ==========================================================================
   Backup: esporta e importa l'archivio come file JSON.
   Su iPhone si passa dal foglio di condivisione quando c'e'; altrimenti
   si scarica il file.
   ========================================================================== */

import { exportToJson } from './schema'
import type { Database } from '@/domain/types'

function fileName(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `registro-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`
}

export type ExportResult = 'shared' | 'downloaded'

/** Restituisce come e' stato consegnato il file, o lancia. */
export async function exportDatabase(
  database: Database,
  now: Date = new Date(),
): Promise<ExportResult> {
  const json = exportToJson(database, now)
  const name = fileName(now)
  const file = new File([json], name, { type: 'application/json' })

  if (navigator.canShare?.({ files: [file] }) && navigator.share) {
    try {
      await navigator.share({ files: [file], title: name })
      return 'shared'
    } catch (error) {
      // L'utente ha annullato: non e' un errore da mostrare.
      if (error instanceof DOMException && error.name === 'AbortError') return 'shared'
      // Qualsiasi altro intoppo: si ripiega sul download.
    }
  }

  const url = URL.createObjectURL(file)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = name
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
  return 'downloaded'
}

/** Giorni passati dall'ultimo backup, o null se non ce n'e' mai stato uno. */
export function daysSinceBackup(lastBackupAt: number | null, now: number = Date.now()): number | null {
  if (lastBackupAt === null) return null
  return Math.floor((now - lastBackupAt) / 86_400_000)
}

export const BACKUP_STALE_DAYS = 14
