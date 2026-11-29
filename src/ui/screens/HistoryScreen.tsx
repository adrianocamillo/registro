/* Storico: le sedute per mese. */

import { useMemo, useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { capitalize, formatDayMonth, formatMonthYear, formatShort, monthKey } from '@/domain/date'
import { sessionProgress, sortSessions } from '@/domain/sessions'
import type { Session } from '@/domain/types'
import { Screen, NavIconButton } from '@/ui/components/Screen'
import { Section } from '@/ui/components/List'
import { Empty } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'
import { SwipeRow } from '@/ui/components/SwipeRow'
import { ActionSheet } from '@/ui/components/Sheet'

export function HistoryScreen() {
  const sessions = useStore((state) => state.database.sessions)
  const deleteSession = useStore((state) => state.deleteSession)
  const [toDelete, setToDelete] = useState<Session | null>(null)
  const push = useNavigation((state) => state.push)
  const pushSheet = useNavigation((state) => state.pushSheet)

  const months = useMemo(() => {
    const grouped = new Map<string, Session[]>()
    for (const session of sortSessions(sessions).reverse()) {
      const key = monthKey(session.date)
      const list = grouped.get(key)
      if (list) list.push(session)
      else grouped.set(key, [session])
    }
    return [...grouped.entries()]
  }, [sessions])

  return (
    <Screen
      id="history"
      title={S.history.title}
      right={
        <NavIconButton
          onClick={() => pushSheet({ name: 'addPastSession' })}
          label={S.history.addPast}
        >
          <Icon name="plus" size={20} strokeWidth={2.2} />
        </NavIconButton>
      }
    >
      {months.length === 0 ? (
        <Empty title={S.history.emptyTitle}>{S.history.emptyBody}</Empty>
      ) : null}

      {months.map(([key, list]) => (
        <Section key={key} header={capitalize(formatMonthYear(`${key}-01`))}>
          <div className="list">
            {list.map((session) => {
              const progress = sessionProgress(session)
              return (
                <SwipeRow
                  key={session.id}
                  actionLabel={S.actions.delete}
                  onAction={() => setToDelete(session)}
                >
                <button
                  type="button"
                  className="history-row pressable"
                  onClick={() => push({ name: 'sessionDetail', sessionId: session.id })}
                >
                  <span className="history-row__main">
                    <span className="list__title">{session.workoutName}</span>
                    <span className="list__subtitle">{capitalize(formatShort(session.date))}</span>
                    {session.discomfort.length > 0 ? (
                      <span className="history-row__tags">
                        {session.discomfort.map((tag) => (
                          <span key={tag} className="badge">
                            {S.discomfort[tag]}
                          </span>
                        ))}
                      </span>
                    ) : null}
                  </span>
                  {session.status === 'draft' ? (
                    <span className="badge badge--accent">{S.history.draft}</span>
                  ) : null}
                  <span className="list__value num">
                    {S.history.setsOf(progress.done, progress.total)}
                  </span>
                  <span className="list__chevron">
                    <Icon name="chevronRight" size={15} strokeWidth={2.4} />
                  </span>
                </button>
                </SwipeRow>
              )
            })}
          </div>
        </Section>
      ))}

      {toDelete ? (
        <ActionSheet
          message={S.history.deleteConfirm(formatDayMonth(toDelete.date))}
          onCancel={() => setToDelete(null)}
          actions={[
            {
              label: S.actions.delete,
              destructive: true,
              onClick: () => {
                void deleteSession(toDelete.id)
                setToDelete(null)
              },
            },
          ]}
        />
      ) : null}
    </Screen>
  )
}
