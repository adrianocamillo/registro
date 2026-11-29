/* ==========================================================================
   Calcolatore di volume. Risponde a: "se faccio questi allenamenti, dove
   cado rispetto all'ottimale?".
   E' una simulazione: niente viene salvato finche' non tocchi "Applica".
   ========================================================================== */

import { useMemo, useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { buildCycleDays, cycleLength, workoutCountsInCycle } from '@/domain/cycle'
import { plannedSets, volumeByMuscle } from '@/domain/volume'
import { Sheet, ActionSheet } from '@/ui/components/Sheet'
import { List, Row, Section } from '@/ui/components/List'
import { Stepper, Switch } from '@/ui/components/Controls'
import { VolumeList, VolumeSummaryLines } from '@/ui/components/VolumeList'

export function CalculatorSheet({ onClose }: { onClose: () => void }) {
  const database = useStore((state) => state.database)
  const setCycle = useStore((state) => state.setCycle)
  const pushSheet = useNavigation((state) => state.pushSheet)

  const [counts, setCounts] = useState<Record<string, number>>(() =>
    Object.fromEntries(
      database.workouts.map((w) => [w.id, workoutCountsInCycle(database.cycle)[w.id] ?? 0]),
    ),
  )
  const [days, setDays] = useState(() => cycleLength(database.cycle))
  const [includeOptional, setIncludeOptional] = useState(
    database.settings.includeOptional,
  )
  const [onlyOutOfRange, setOnlyOutOfRange] = useState(false)
  const [confirmApply, setConfirmApply] = useState(false)

  const volume = useMemo(
    () =>
      volumeByMuscle(
        plannedSets(database.workouts, counts, { includeOptional }),
        database.exercises,
        { indirectCounting: database.settings.indirectCounting, days },
      ),
    [counts, database.exercises, database.settings.indirectCounting, database.workouts, days, includeOptional],
  )

  const totalWorkouts = Object.values(counts).reduce((sum, n) => sum + n, 0)

  const apply = async () => {
    await setCycle({
      ...database.cycle,
      days: buildCycleDays(
        counts,
        days,
        database.workouts.map((w) => w.id),
      ),
    })
    setConfirmApply(false)
    onClose()
  }

  return (
    <Sheet
      title={S.calculator.title}
      onClose={onClose}
      footer={
        <button
          type="button"
          className="btn btn--filled btn--full"
          onClick={() => setConfirmApply(true)}
          disabled={totalWorkouts === 0}
        >
          {S.actions.apply}
        </button>
      }
    >
      <Section tight footer={S.calculator.simulation}>
        <List>
          {database.workouts.map((workout) => (
            <Row
              key={workout.id}
              title={workout.name}
              subtitle={S.calculator.timesPerCycle}
              accessory={
                <Stepper
                  compact
                  value={counts[workout.id] ?? 0}
                  min={0}
                  max={30}
                  label={`${workout.name}, ${S.calculator.timesPerCycle}`}
                  onChange={(value) =>
                    setCounts((prev) => ({ ...prev, [workout.id]: value ?? 0 }))
                  }
                />
              }
            />
          ))}
          {database.workouts.length === 0 ? <Row title={S.calculator.noWorkouts} /> : null}
          <Row
            title={S.calculator.cycleDays}
            subtitle={S.calculator.days}
            accessory={
              <Stepper
                compact
                value={days}
                min={1}
                max={60}
                label={S.calculator.cycleDays}
                onChange={(value) => setDays(Math.max(1, value ?? 1))}
              />
            }
          />
        </List>
      </Section>

      <Section>
        <List>
          <Row
            title={S.calculator.includeOptional}
            accessory={
              <Switch
                checked={includeOptional}
                onChange={setIncludeOptional}
                label={S.calculator.includeOptional}
              />
            }
          />
          <Row
            title={S.calculator.onlyOutOfRange}
            accessory={
              <Switch
                checked={onlyOutOfRange}
                onChange={setOnlyOutOfRange}
                label={S.calculator.onlyOutOfRange}
              />
            }
          />
        </List>
      </Section>

      {totalWorkouts === 0 ? (
        <Section>
          <p className="section__footer">{S.calculator.emptySim}</p>
        </Section>
      ) : (
        <Section
          header={S.stats.volume.title}
          footer={S.stats.volume.reference}
        >
          <div className="card" style={{ marginBottom: 'var(--sp-3)' }}>
            <VolumeSummaryLines
              muscles={database.muscles}
              value={(muscle) => volume[muscle.id].sets}
            />
          </div>
          <VolumeList
            muscles={database.muscles}
            value={(muscle) => volume[muscle.id].sets}
            onlyOutOfRange={onlyOutOfRange}
            onSelect={(muscleId) => pushSheet({ name: 'calculatorMuscle', muscleId })}
          />
        </Section>
      )}

      {confirmApply ? (
        <ActionSheet
          message={S.calculator.applyConfirm(days)}
          onCancel={() => setConfirmApply(false)}
          actions={[{ label: S.actions.apply, onClick: () => void apply() }]}
        />
      ) : null}
    </Sheet>
  )
}
