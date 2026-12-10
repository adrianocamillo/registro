/* Impostazioni: aspetto, ciclo, volume, conteggio, backup, aggiornamenti, dati. */

import { useRef, useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { formatShort, isValidDate, today as localDateOf } from '@/domain/date'
import { ImportError, importFromJson } from '@/data/schema'
import { BACKUP_STALE_DAYS, daysSinceBackup, exportDatabase } from '@/data/backup'
import type { Appearance, Database, IndirectCounting } from '@/domain/types'
import { Screen, NavButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { ActionSheet } from '@/ui/components/Sheet'
import { Segmented, Switch } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'
import { UpdateRow } from '@/ui/components/UpdateRow'

export function SettingsScreen() {
  const database = useStore((state) => state.database)
  const demo = useStore((state) => state.demo)
  const persisted = useStore((state) => state.persisted)
  const updateSettings = useStore((state) => state.updateSettings)
  const setCycle = useStore((state) => state.setCycle)
  const importDatabase = useStore((state) => state.importDatabase)
  const clearAll = useStore((state) => state.clearAll)
  const back = useNavigation((state) => state.back)
  const push = useNavigation((state) => state.push)

  const fileInput = useRef<HTMLInputElement>(null)
  const [pendingImport, setPendingImport] = useState<{ database: Database; warnings: string[] } | null>(null)
  const [confirmClear, setConfirmClear] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const { settings } = database
  const since = daysSinceBackup(settings.lastBackupAt)
  const stale = since === null || since >= BACKUP_STALE_DAYS

  const onExport = async () => {
    try {
      await exportDatabase(database)
      await updateSettings({ lastBackupAt: Date.now() })
      setMessage(S.settings.exportDone)
    } catch {
      setMessage(S.settings.exportFailed)
    }
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const result = importFromJson(await file.text())
      setPendingImport(result)
    } catch (error) {
      setMessage(error instanceof ImportError ? error.message : S.settings.importFailed)
    }
  }

  return (
    <Screen
      id="settings"
      title={S.settings.title}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.plan.title}
        </NavButton>
      }
    >
      <Section tight>
        <List>
          <Row
            title={S.settings.appearance}
            accessory={
              <div style={{ width: 190 }}>
                <Segmented<Appearance>
                  label={S.settings.appearance}
                  value={settings.appearance}
                  onChange={(appearance) => void updateSettings({ appearance })}
                  options={[
                    { value: 'auto', label: S.settings.appearanceAuto },
                    { value: 'light', label: S.settings.appearanceLight },
                    { value: 'dark', label: S.settings.appearanceDark },
                  ]}
                />
              </div>
            }
          />
        </List>
      </Section>

      <Section header={S.settings.cycle}>
        <List>
          <div className="list__row">
            <span className="list__main">
              <span className="list__title">{S.settings.cycleStart}</span>
              <span className="list__subtitle">{formatShort(database.cycle.startDate)}</span>
            </span>
            <input
              className="field num"
              style={{ flex: 'none', textAlign: 'right' }}
              type="date"
              value={database.cycle.startDate}
              aria-label={S.settings.cycleStart}
              onChange={(event) => {
                if (isValidDate(event.target.value)) {
                  void setCycle({ ...database.cycle, startDate: event.target.value })
                }
              }}
            />
          </div>
        </List>
      </Section>

      <Section header={S.settings.volumeTargets} footer={S.settings.countingFooter}>
        <List>
          <Row
            title={S.settings.volumeTargets}
            chevron
            onClick={() => push({ name: 'settingsTargets' })}
          />
          <Row
            title={S.settings.counting}
            accessory={
              <div style={{ width: 150 }}>
                <Segmented<IndirectCounting>
                  label={S.settings.counting}
                  value={settings.indirectCounting}
                  onChange={(indirectCounting) => void updateSettings({ indirectCounting })}
                  options={[
                    { value: 'half', label: '½' },
                    { value: 'none', label: '0' },
                  ]}
                />
              </div>
            }
          />
          <Row
            title={S.settings.includeOptional}
            accessory={
              <Switch
                checked={settings.includeOptional}
                onChange={(includeOptional) => void updateSettings({ includeOptional })}
                label={S.settings.includeOptional}
              />
            }
          />
        </List>
      </Section>

      <Section header={S.settings.backup} footer={S.settings.backupFooter}>
        <List>
          <Row
            title={S.settings.export}
            subtitle={
              settings.lastBackupAt === null
                ? S.settings.neverBackedUp
                : S.settings.lastBackup(formatShort(localDateOf(new Date(settings.lastBackupAt))))
            }
            accessory={stale ? <span className="badge">{S.settings.backupOld}</span> : undefined}
            onClick={() => void onExport()}
            chevron
          />
          <Row
            title={S.settings.import}
            chevron
            onClick={() => fileInput.current?.click()}
          />
          <Row
            title={S.settings.storage}
            value={persisted ? S.settings.storagePersisted : S.settings.storageNotPersisted}
          />
        </List>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          aria-label={S.settings.import}
          onChange={(event) => {
            void onFile(event.target.files?.[0])
            event.target.value = ''
          }}
        />
      </Section>

      <Section header={S.settings.updates} footer={S.settings.updatesFooter}>
        <List>
          <UpdateRow />
          <Row title={S.settings.version} value={__APP_VERSION__} />
        </List>
      </Section>

      <Section header={S.settings.danger} footer={demo ? S.settings.demoFooter : undefined}>
        <List>
          <Row
            title={S.settings.clearAll}
            centered
            destructive
            onClick={() => setConfirmClear(true)}
          />
          {demo ? <Row title={S.settings.demo} value={S.settings.demoOn} /> : null}
        </List>
      </Section>

      {pendingImport ? (
        <ActionSheet
          message={[
            S.settings.importDone(pendingImport.database.sessions.length),
            `${S.settings.importMerge}: ${S.settings.importMergeBody}`,
            `${S.settings.importReplace}: ${S.settings.importReplaceBody}`,
            ...pendingImport.warnings,
          ].join(' ')}
          onCancel={() => setPendingImport(null)}
          actions={[
            {
              label: S.settings.importMerge,
              onClick: () => {
                void importDatabase(pendingImport.database, 'merge')
                setPendingImport(null)
                setMessage(S.settings.importDone(pendingImport.database.sessions.length))
              },
            },
            {
              label: S.settings.importReplace,
              destructive: true,
              onClick: () => {
                void importDatabase(pendingImport.database, 'replace')
                setPendingImport(null)
                setMessage(S.settings.importDone(pendingImport.database.sessions.length))
              },
            },
          ]}
        />
      ) : null}

      {confirmClear ? (
        <ActionSheet
          message={S.settings.clearAllConfirm}
          onCancel={() => setConfirmClear(false)}
          actions={[
            {
              label: S.settings.clearAll,
              destructive: true,
              onClick: () => {
                void clearAll()
                setConfirmClear(false)
                setMessage(S.settings.cleared)
              },
            },
          ]}
        />
      ) : null}

      {message ? (
        <ActionSheet
          message={message}
          onCancel={() => setMessage(null)}
          cancelLabel={S.actions.close}
          actions={[]}
        />
      ) : null}
    </Screen>
  )
}
