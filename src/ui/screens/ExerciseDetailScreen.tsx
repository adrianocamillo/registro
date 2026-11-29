/* Dettaglio di un esercizio: migliore serie, media, totale, varianti. */

import { useMemo } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { useStatsState } from '@/ui/statsState'
import { useStatsData } from '@/ui/useStatsData'
import { exerciseStats } from '@/domain/stats'
import { formatDayNumeric, formatShort } from '@/domain/date'
import { Screen, NavButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { Empty } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'
import { BarChart } from '@/ui/components/Chart'

export function ExerciseDetailScreen({ exerciseId }: { exerciseId: string }) {
  const database = useStore((state) => state.database)
  const back = useNavigation((state) => state.back)
  const period = useStatsState((state) => state.period)
  const data = useStatsData(period)

  const name = database.exercises.find((e) => e.id === exerciseId)?.name ?? exerciseId

  const stats = useMemo(
    () => exerciseStats(data.sessions, exerciseId, name),
    [data.sessions, exerciseId, name],
  )
  const previous = useMemo(
    () => exerciseStats(data.previousSessions, exerciseId, name),
    [data.previousSessions, exerciseId, name],
  )

  const head = (
    <NavButton onClick={back} label={S.actions.back}>
      <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
      {S.stats.exercises.title}
    </NavButton>
  )

  if (!stats) {
    return (
      <Screen id={`exercise-stats-${exerciseId}`} title={name} left={head}>
        <Empty title={S.stats.emptyTitle}>{S.stats.emptyBody}</Empty>
      </Screen>
    )
  }

  const bars = stats.points.map((point) => ({
    label: formatDayNumeric(point.date),
    value: point.best,
    caption: `${formatShort(point.date)} · ${S.stats.exercises.average} ${point.average
      .toFixed(1)
      .replace('.', ',')}`,
  }))

  // Dove cambia la variante, una riga verticale: i numeri prima e dopo
  // non sono confrontabili fra loro.
  const variantMarkers = stats.points
    .map((point, index) =>
      index > 0 && point.variant !== stats.points[index - 1]?.variant ? index : -1,
    )
    .filter((index) => index >= 0)

  const summary = `${name}: migliore serie per seduta. ${stats.points
    .map((point) => `${formatShort(point.date)} ${point.best}`)
    .join(', ')}.${
    variantMarkers.length > 0 ? ` ${S.stats.exercises.variantChanged}.` : ''
  }`

  return (
    <Screen
      id={`exercise-stats-${exerciseId}`}
      title={name}
      subtitle={S.stats.periodLabel[period]}
      left={head}
    >
      <Section tight>
        <div className="metric-block">
          <span className="metric num">
            {stats.best}
            <span className="metric__unit">{S.stats.exercises.best}</span>
          </span>
          <span className="compare-line">
            <span>{S.stats.exercises.sessions(stats.sessions)}</span>
            <span>
              {S.stats.exercises.totalReps}{' '}
              {stats.points.reduce((sum, point) => sum + point.total, 0)}
            </span>
            {previous ? (
              <span>
                {S.common.previous} {previous.best}
              </span>
            ) : null}
          </span>
        </div>
      </Section>

      <Section header={S.stats.exercises.perSession}>
        <div className="card">
          {stats.points.length >= 2 ? (
            <BarChart
              bars={bars}
              summary={summary}
              unit={S.today.reps}
              markers={variantMarkers}
            />
          ) : (
            <p className="card__line">{S.stats.volume.notEnoughData}</p>
          )}
        </div>
      </Section>

      <Section header={S.stats.exercises.currentVariant}>
        <List>
          <Row
            title={stats.currentVariant || S.stats.exercises.noVariant}
            value={`${S.stats.exercises.record} ${stats.recordForVariant}`}
          />
          {stats.variantChanged ? <Row title={S.stats.exercises.variantChanged} /> : null}
        </List>
      </Section>

      <Section header={S.stats.exercises.sessionList}>
        <List>
          {[...stats.points].reverse().map((point) => (
            <Row
              key={point.sessionId}
              title={formatShort(point.date)}
              subtitle={[
                `${S.stats.exercises.average} ${point.average.toFixed(1).replace('.', ',')}`,
                `${S.stats.exercises.totalReps.toLowerCase()} ${point.total}`,
                point.variant || null,
              ]
                .filter(Boolean)
                .join(' · ')}
              value={point.best}
              accessory={
                point.best === stats.recordForVariant && point.variant === stats.currentVariant ? (
                  <span className="badge badge--accent">{S.stats.exercises.record}</span>
                ) : undefined
              }
            />
          ))}
        </List>
      </Section>
    </Screen>
  )
}
