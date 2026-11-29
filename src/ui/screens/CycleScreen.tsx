/* Il ciclo: data di inizio e sequenza dei giorni, riposi compresi. */

import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { useToday } from '@/ui/hooks'
import { addDays, capitalize, formatShort, isValidDate } from '@/domain/date'
import { cycleIndexFor } from '@/domain/cycle'
import { Screen, NavButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { Icon } from '@/ui/components/Icon'

export function CycleScreen() {
  const database = useStore((state) => state.database)
  const setCycle = useStore((state) => state.setCycle)
  const back = useNavigation((state) => state.back)
  const pushSheet = useNavigation((state) => state.pushSheet)
  const today = useToday()

  const { cycle, workouts } = database
  const currentIndex = cycleIndexFor(cycle, today)

  return (
    <Screen
      id="cycle"
      title={S.plan.cycle}
      subtitle={S.plan.cycleLength(cycle.days.length)}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.plan.title}
        </NavButton>
      }
    >
      <Section tight>
        <List>
          <div className="list__row">
            <span className="list__main">
              <span className="list__title">{S.plan.cycleStart}</span>
            </span>
            <input
              className="field num"
              style={{ flex: 'none', textAlign: 'right' }}
              type="date"
              value={cycle.startDate}
              aria-label={S.plan.cycleStart}
              onChange={(event) => {
                if (isValidDate(event.target.value)) {
                  void setCycle({ ...cycle, startDate: event.target.value })
                }
              }}
            />
          </div>
        </List>
      </Section>

      <Section header={S.plan.cycle}>
        <List>
          {cycle.days.map((day, index) => {
            const workout =
              day.kind === 'workout' ? workouts.find((w) => w.id === day.workoutId) : null
            const date = addDays(cycle.startDate, index)
            return (
              <Row
                key={index}
                title={day.kind === 'rest' ? S.plan.rest : (workout?.name ?? S.plan.rest)}
                subtitle={`${S.plan.cycleDay(index + 1)} · ${capitalize(formatShort(date))}`}
                value={index === currentIndex ? S.actions.today : undefined}
                strong={index === currentIndex}
                chevron
                onClick={() => pushSheet({ name: 'pickWorkout', purpose: 'cycle', dayIndex: index })}
              />
            )
          })}
          <Row
            title={S.plan.addCycleDay}
            centered
            onClick={() => void setCycle({ ...cycle, days: [...cycle.days, { kind: 'rest' }] })}
          />
          <Row
            title={S.plan.removeCycleDay}
            centered
            destructive
            disabled={cycle.days.length <= 1}
            onClick={() => void setCycle({ ...cycle, days: cycle.days.slice(0, -1) })}
          />
        </List>
      </Section>
    </Screen>
  )
}
