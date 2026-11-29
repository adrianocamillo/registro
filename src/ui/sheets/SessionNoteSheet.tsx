/* Nota della seduta e tag fastidio. */

import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { DISCOMFORT_TAGS } from '@/data/schema'
import type { DiscomfortTag } from '@/domain/types'
import { Sheet } from '@/ui/components/Sheet'
import { List, Section } from '@/ui/components/List'

export function SessionNoteSheet({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const session = useStore((state) => state.database.sessions.find((s) => s.id === sessionId))
  const putSession = useStore((state) => state.putSession)

  if (!session) {
    onClose()
    return null
  }

  const toggle = (tag: DiscomfortTag) => {
    const has = session.discomfort.includes(tag)
    void putSession({
      ...session,
      discomfort: has
        ? session.discomfort.filter((t) => t !== tag)
        : [...session.discomfort, tag],
    })
  }

  return (
    <Sheet
      title={S.today.sessionNote}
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
              value={session.note}
              placeholder={S.today.notePlaceholder}
              aria-label={S.today.sessionNote}
              onChange={(event) => void putSession({ ...session, note: event.target.value })}
            />
          </div>
        </List>
      </Section>

      <Section header={S.today.discomfort} footer={S.today.discomfortFooter}>
        <div className="row-of-chips">
          {DISCOMFORT_TAGS.map((tag) => {
            const active = session.discomfort.includes(tag)
            return (
              <button
                key={tag}
                type="button"
                aria-pressed={active}
                className={`chip chip--tap${active ? ' chip--selected' : ''}`}
                onClick={() => toggle(tag)}
              >
                {S.discomfort[tag]}
              </button>
            )
          })}
        </div>
      </Section>
    </Sheet>
  )
}
