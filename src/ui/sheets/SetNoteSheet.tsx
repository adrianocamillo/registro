/* Nota su una singola serie. */

import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { updateSet } from '@/domain/sessions'
import { Sheet } from '@/ui/components/Sheet'
import { List, Section } from '@/ui/components/List'

interface Props {
  sessionId: string
  setId: string
  onClose: () => void
}

export function SetNoteSheet({ sessionId, setId, onClose }: Props) {
  const session = useStore((state) => state.database.sessions.find((s) => s.id === sessionId))
  const putSession = useStore((state) => state.putSession)
  const set = session?.sets.find((item) => item.id === setId)

  if (!session || !set) {
    onClose()
    return null
  }

  return (
    <Sheet
      title={set.exerciseName}
      onClose={onClose}
      left={<span />}
      right={
        <button type="button" className="nav__action nav__action--strong pressable-fade" onClick={onClose}>
          {S.actions.done}
        </button>
      }
    >
      <Section tight>
        <List>
          <div className="list__row list__row--column">
            <textarea
              className="textarea"
              value={set.note}
              placeholder={S.today.notePlaceholder}
              aria-label={S.actions.note}
              autoFocus
              onChange={(event) =>
                void putSession(updateSet(session, setId, { note: event.target.value }))
              }
            />
          </div>
        </List>
      </Section>
    </Sheet>
  )
}
