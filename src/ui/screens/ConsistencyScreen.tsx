/* Costanza: quanti allenamenti, quante serie completate, quali fastidi. */

import { useMemo } from 'react'
import { S } from '@/strings.it'
import { useNavigation } from '@/ui/navigation'
import { useStatsState } from '@/ui/statsState'
import { useStatsData } from '@/ui/useStatsData'
import { consistencyStats, percent } from '@/domain/stats'
import { capitalize, formatShort } from '@/domain/date'
import { DISCOMFORT_TAGS } from '@/data/schema'
import { Screen, NavButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { Empty, Progress } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'
import { PartialNote, PeriodPicker } from '@/ui/components/PeriodPicker'

export function ConsistencyScreen() {
  const back = useNavigation((state) => state.back)
  const period = useStatsState((state) => state.period)
  const data = useStatsData(period)

  const stats = useMemo(
    () => consistencyStats(data.sessions, data.window.days),
    [data.sessions, data.window.days],
  )

  const mainPercent = percent(stats.mainDone, stats.mainTotal)
  const optionalPercent = percent(stats.optionalDone, stats.optionalTotal)

  return (
    <Screen
      id="stats-consistency"
      title={S.stats.consistency.title}
      subtitle={S.stats.periodLabel[period]}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.stats.title}
        </NavButton>
      }
    >
      <PeriodPicker />

      {!data.hasData ? (
        <Empty title={S.stats.emptyTitle}>{S.stats.emptyBody}</Empty>
      ) : (
        <>
          <PartialNote covered={data.covered} days={data.window.days} />

          <Section tight>
            <div className="metric-block">
              <span className="metric num">
                {stats.sessions}
                <span className="metric__unit">{S.stats.consistency.sessions(stats.sessions)}</span>
              </span>
            </div>
          </Section>

          <Section header={S.stats.consistency.completed}>
            <List>
              <div className="list__row list__row--column">
                <span className="spread">
                  <span className="body">{S.stats.consistency.mainSlots}</span>
                  <span className="list__value num">
                    {mainPercent}% · {stats.mainDone}/{stats.mainTotal}
                  </span>
                </span>
                <Progress
                  value={stats.mainDone}
                  max={Math.max(1, stats.mainTotal)}
                  label={S.stats.consistency.mainSlots}
                />
              </div>
              <div className="list__row list__row--column">
                <span className="spread">
                  <span className="body">{S.stats.consistency.finalRound}</span>
                  <span className="list__value num">
                    {optionalPercent}% · {stats.optionalDone}/{stats.optionalTotal}
                  </span>
                </span>
                <Progress
                  value={stats.optionalDone}
                  max={Math.max(1, stats.optionalTotal)}
                  label={S.stats.consistency.finalRound}
                />
              </div>
            </List>
          </Section>

          <Section header={S.today.discomfort}>
            <List>
              {stats.discomfortDays.length === 0 ? (
                <Row title={S.stats.consistency.noDiscomfort} />
              ) : (
                <>
                  {DISCOMFORT_TAGS.filter((tag) => stats.tagCounts[tag] > 0).map((tag) => (
                    <Row key={tag} title={S.discomfort[tag]} value={stats.tagCounts[tag]} />
                  ))}
                  {stats.discomfortDays.map((day) => (
                    <Row
                      key={day.date}
                      title={capitalize(formatShort(day.date))}
                      subtitle={day.tags.map((tag) => S.discomfort[tag]).join(', ')}
                    />
                  ))}
                </>
              )}
            </List>
          </Section>
        </>
      )}
    </Screen>
  )
}
