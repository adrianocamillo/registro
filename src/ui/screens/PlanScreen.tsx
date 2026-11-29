/* Piano: allenamenti, ciclo, libreria, calcolatore. */

import { useMemo, useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { cycleLength, workoutCountsInCycle } from '@/domain/cycle'
import { plannedSets, volumeByMuscle } from '@/domain/volume'
import { Screen, NavIconButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { ActionSheet } from '@/ui/components/Sheet'
import { Icon } from '@/ui/components/Icon'
import { VolumeSummaryLines } from '@/ui/components/VolumeList'
import { newId } from '@/domain/sessions'

export function PlanScreen() {
  const database = useStore((state) => state.database)
  const upsertWorkout = useStore((state) => state.upsertWorkout)
  const restorePlan = useStore((state) => state.restorePlan)
  const push = useNavigation((state) => state.push)
  const pushSheet = useNavigation((state) => state.pushSheet)
  const [confirmRestore, setConfirmRestore] = useState(false)

  const days = cycleLength(database.cycle)

  const volume = useMemo(
    () =>
      volumeByMuscle(
        plannedSets(database.workouts, workoutCountsInCycle(database.cycle), {
          includeOptional: database.settings.includeOptional,
        }),
        database.exercises,
        { indirectCounting: database.settings.indirectCounting, days },
      ),
    [database.cycle, database.exercises, database.settings, database.workouts, days],
  )

  const createWorkout = async () => {
    const id = newId('wk')
    await upsertWorkout({
      id,
      name: S.plan.newWorkout,
      subtitle: '',
      slots: [{ number: 1, optional: false, entries: [] }],
    })
    push({ name: 'planWorkout', workoutId: id })
  }

  const activeExercises = database.exercises.filter((e) => !e.archived)

  return (
    <Screen
      id="plan"
      title={S.plan.title}
      right={
        <NavIconButton onClick={() => push({ name: 'settings' })} label={S.settings.title}>
          <Icon name="gear" size={21} strokeWidth={1.5} />
        </NavIconButton>
      }
    >
      <Section tight>
        <button
          type="button"
          className="card card--button pressable"
          onClick={() => pushSheet({ name: 'calculator' })}
        >
          <div className="card__head">
            <span className="card__title">{S.plan.planVolume}</span>
            <span className="card__hint">
              <Icon name="chevronRight" size={14} strokeWidth={2.4} />
            </span>
          </div>
          <div className="card__lines">
            <VolumeSummaryLines
              muscles={database.muscles}
              value={(muscle) => volume[muscle.id].sets}
            />
          </div>
        </button>
      </Section>

      <Section header={S.plan.workouts}>
        <List>
          {database.workouts.map((workout) => {
            const sets = workout.slots.reduce((sum, slot) => sum + slot.entries.length, 0)
            return (
              <Row
                key={workout.id}
                title={workout.name}
                subtitle={`${S.plan.slotsCount(workout.slots.length)} · ${S.plan.setsCount(sets)}`}
                chevron
                onClick={() => push({ name: 'planWorkout', workoutId: workout.id })}
              />
            )
          })}
          <Row title={S.plan.newWorkout} centered onClick={() => void createWorkout()} />
        </List>
      </Section>

      <Section>
        <List>
          <Row
            title={S.plan.cycle}
            value={S.plan.cycleLength(days)}
            chevron
            onClick={() => push({ name: 'planCycle' })}
          />
          <Row
            title={S.plan.library}
            value={String(activeExercises.length)}
            chevron
            onClick={() => push({ name: 'planLibrary' })}
          />
          <Row
            title={S.plan.calculator}
            chevron
            onClick={() => pushSheet({ name: 'calculator' })}
          />
        </List>
      </Section>

      <Section>
        <List>
          <Row title={S.plan.restore} centered onClick={() => setConfirmRestore(true)} />
        </List>
      </Section>

      {confirmRestore ? (
        <ActionSheet
          message={S.plan.restoreConfirm}
          onCancel={() => setConfirmRestore(false)}
          actions={[
            {
              label: S.actions.restore,
              destructive: true,
              onClick: () => {
                void restorePlan()
                setConfirmRestore(false)
              },
            },
          ]}
        />
      ) : null}
    </Screen>
  )
}
