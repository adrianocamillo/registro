/* Volume registrato, muscolo per muscolo, con un solo confronto. */

import { useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { useStatsState, type CompareWith } from '@/ui/statsState'
import { useStatsData } from '@/ui/useStatsData'
import { Screen, NavButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { Empty, Segmented, Switch } from '@/ui/components/Controls'
import { ActionSheet } from '@/ui/components/Sheet'
import { Icon } from '@/ui/components/Icon'
import { PartialNote, PeriodPicker } from '@/ui/components/PeriodPicker'
import { VolumeList } from '@/ui/components/VolumeList'
import { CompareLegend } from '@/ui/components/Volume'

const COMPARE_LABELS: Record<CompareWith, string> = {
  none: S.stats.volume.compareNone,
  plan: S.stats.volume.comparePlan,
  previous: S.stats.volume.comparePrevious,
}

export function VolumeScreen() {
  const muscles = useStore((state) => state.database.muscles)
  const back = useNavigation((state) => state.back)
  const push = useNavigation((state) => state.push)

  const period = useStatsState((state) => state.period)
  const compareWith = useStatsState((state) => state.compareWith)
  const setCompareWith = useStatsState((state) => state.setCompareWith)
  const onlyOutOfRange = useStatsState((state) => state.onlyOutOfRange)
  const setOnlyOutOfRange = useStatsState((state) => state.setOnlyOutOfRange)
  const metric = useStatsState((state) => state.metric)
  const setMetric = useStatsState((state) => state.setMetric)

  const data = useStatsData(period)
  const [compareMenu, setCompareMenu] = useState(false)

  const compare =
    metric === 'reps' || compareWith === 'none'
      ? null
      : compareWith === 'plan'
        ? {
            label: S.common.plan,
            value: (muscle: (typeof muscles)[number]) => data.planned[muscle.id].sets,
          }
        : data.recordedPrevious
          ? {
              label: S.common.previous,
              value: (muscle: (typeof muscles)[number]) =>
                data.recordedPrevious![muscle.id].sets,
            }
          : null

  return (
    <Screen
      id="stats-volume"
      title={S.stats.volume.title}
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
            <Segmented
              label={S.stats.volume.metricSets}
              value={metric}
              onChange={setMetric}
              options={[
                { value: 'sets', label: S.stats.volume.metricSets },
                { value: 'reps', label: S.stats.volume.metricReps },
              ]}
            />
          </Section>

          <Section tight>
            <List>
              {metric === 'sets' ? (
                <Row
                  title={S.stats.volume.compareWith}
                  value={COMPARE_LABELS[compareWith]}
                  chevron
                  onClick={() => setCompareMenu(true)}
                />
              ) : null}
              {metric === 'sets' ? (
                <Row
                  title={S.stats.volume.onlyOutOfRange}
                  accessory={
                    <Switch
                      checked={onlyOutOfRange}
                      onChange={setOnlyOutOfRange}
                      label={S.stats.volume.onlyOutOfRange}
                    />
                  }
                />
              ) : null}
            </List>
          </Section>

          <Section
            header={metric === 'sets' ? S.stats.volume.unitSets : S.stats.volume.unitReps}
            footer={metric === 'sets' ? S.stats.volume.reference : undefined}
          >
            <VolumeList
              muscles={muscles}
              metric={metric}
              value={(muscle) =>
                metric === 'sets' ? data.recorded[muscle.id].sets : data.recorded[muscle.id].reps
              }
              compare={compare}
              onlyOutOfRange={onlyOutOfRange}
              onSelect={(muscleId) => push({ name: 'statsMuscle', muscleId })}
            />
            {compare ? (
              <p className="section__footer">
                <CompareLegend label={compare.label} />
              </p>
            ) : null}
          </Section>
        </>
      )}

      {compareMenu ? (
        <ActionSheet
          message={S.stats.volume.compareWith}
          onCancel={() => setCompareMenu(false)}
          actions={(['none', 'plan', 'previous'] as CompareWith[]).map((option) => ({
            label: COMPARE_LABELS[option],
            onClick: () => {
              setCompareWith(option)
              setCompareMenu(false)
            },
          }))}
        />
      ) : null}
    </Screen>
  )
}
