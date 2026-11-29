/* ==========================================================================
   Modifica di un allenamento: slot, esercizi, riordino.
   In basso, mentre modifichi, una riga mostra solo i muscoli che cambiano.
   ========================================================================== */

import { useMemo, useRef, useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { workoutCountsInCycle, cycleLength } from '@/domain/cycle'
import { countsAsSet } from '@/domain/volume'
import { plannedSets, volumeByMuscle } from '@/domain/volume'
import { roundVolume, volumeStatus } from '@/domain/status'
import { newId } from '@/domain/sessions'
import type { Slot, SlotEntry, Workout } from '@/domain/types'
import { Screen, NavButton, NavIconButton } from '@/ui/components/Screen'
import { List, Row, Section } from '@/ui/components/List'
import { ActionSheet } from '@/ui/components/Sheet'
import { Switch } from '@/ui/components/Controls'
import { Icon } from '@/ui/components/Icon'
import { DragHandle, ReorderList } from '@/ui/components/ReorderList'
import { VolumeSummaryLines } from '@/ui/components/VolumeList'

const MAX_ENTRIES_NORMAL_SLOT = 2

function move<T>(list: T[], from: number, to: number): T[] {
  const copy = [...list]
  const [item] = copy.splice(from, 1)
  if (item === undefined) return list
  copy.splice(to, 0, item)
  return copy
}

function renumber(slots: Slot[]): Slot[] {
  return slots.map((slot, index) => ({ ...slot, number: index + 1 }))
}

export function WorkoutScreen({ workoutId }: { workoutId: string }) {
  const database = useStore((state) => state.database)
  const upsertWorkout = useStore((state) => state.upsertWorkout)
  const deleteWorkout = useStore((state) => state.deleteWorkout)
  const duplicateWorkout = useStore((state) => state.duplicateWorkout)
  const back = useNavigation((state) => state.back)
  const push = useNavigation((state) => state.push)
  const pushSheet = useNavigation((state) => state.pushSheet)

  const [picker, setPicker] = useState<{ slot: number; entryId?: string } | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [warning, setWarning] = useState<string | null>(null)

  const workout = database.workouts.find((w) => w.id === workoutId)
  const days = cycleLength(database.cycle)

  const volumeNow = useMemo(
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

  // Istantanea di partenza: serve solo per mostrare cosa cambia.
  const baseline = useRef(volumeNow)

  // Solo i muscoli che questo allenamento tocca: gli altri, qui, sono rumore.
  const touched = useMemo(() => {
    const workout = database.workouts.find((w) => w.id === workoutId)
    if (!workout) return []
    const byId = new Map(database.exercises.map((e) => [e.id, e]))
    const ids = new Set<string>()
    for (const slot of workout.slots) {
      if (slot.optional && !database.settings.includeOptional) continue
      for (const entry of slot.entries) {
        const weights = byId.get(entry.exerciseId)?.weights ?? {}
        for (const [muscleId, weight] of Object.entries(weights)) {
          if (countsAsSet(weight, database.settings.indirectCounting)) ids.add(muscleId)
        }
      }
    }
    return database.muscles.filter((muscle) => ids.has(muscle.id))
  }, [database.exercises, database.muscles, database.settings, database.workouts, workoutId])

  if (!workout) {
    back()
    return null
  }

  const save = (next: Workout) => void upsertWorkout(next)

  const times = workoutCountsInCycle(database.cycle)[workout.id] ?? 0

  const changes = database.muscles
    .map((muscle) => ({
      muscle,
      before: roundVolume(baseline.current[muscle.id].sets),
      after: roundVolume(volumeNow[muscle.id].sets),
    }))
    .filter((change) => change.before !== change.after)

  const addSlot = () => {
    save({
      ...workout,
      slots: renumber([
        ...workout.slots,
        { number: workout.slots.length + 1, optional: false, entries: [] },
      ]),
    })
  }

  const addEntry = (slotNumber: number, exerciseId: string) => {
    const slot = workout.slots.find((s) => s.number === slotNumber)
    if (slot && !slot.optional && slot.entries.length >= MAX_ENTRIES_NORMAL_SLOT) {
      setWarning(S.plan.tooManyExercises)
    }
    save({
      ...workout,
      slots: workout.slots.map((item) =>
        item.number === slotNumber
          ? {
              ...item,
              entries: [
                ...item.entries,
                { id: newId('en'), exerciseId, targetReps: '', technique: '' },
              ],
            }
          : item,
      ),
    })
  }

  const patchEntry = (slotNumber: number, entryId: string, patch: Partial<SlotEntry>) => {
    save({
      ...workout,
      slots: workout.slots.map((item) =>
        item.number === slotNumber
          ? {
              ...item,
              entries: item.entries.map((entry) =>
                entry.id === entryId ? { ...entry, ...patch } : entry,
              ),
            }
          : item,
      ),
    })
  }

  const removeEntry = (slotNumber: number, entryId: string) => {
    save({
      ...workout,
      slots: workout.slots.map((item) =>
        item.number === slotNumber
          ? { ...item, entries: item.entries.filter((entry) => entry.id !== entryId) }
          : item,
      ),
    })
  }

  const exerciseName = (id: string) =>
    database.exercises.find((e) => e.id === id)?.name ?? id

  return (
    <Screen
      id={`workout-${workoutId}`}
      title={workout.name}
      subtitle={workout.subtitle || undefined}
      left={
        <NavButton onClick={back} label={S.actions.back}>
          <Icon name="chevronLeft" size={17} strokeWidth={2.4} />
          {S.plan.title}
        </NavButton>
      }
      right={
        <NavIconButton onClick={() => setConfirmDelete(true)} label={S.actions.more}>
          <Icon name="more" size={20} strokeWidth={2.6} />
        </NavIconButton>
      }
      footer={
        changes.length > 0 ? (
          <div className="changes-bar" role="status">
            <span className="footnote">{S.plan.changes}:</span>
            {changes.map(({ muscle, before, after }) => {
              const tone = volumeStatus(after, muscle).tone
              return (
                <span key={muscle.id} className={`status status--${tone}`}>
                  {muscle.name} {before} → {after}
                </span>
              )
            })}
          </div>
        ) : undefined
      }
    >
      <Section tight>
        <List>
          <div className="list__row">
            <span className="list__main">
              <span className="list__subtitle">{S.plan.workoutName}</span>
            </span>
            <input
              className="field"
              style={{ textAlign: 'right' }}
              value={workout.name}
              aria-label={S.plan.workoutName}
              onChange={(event) => save({ ...workout, name: event.target.value })}
            />
          </div>
          <div className="list__row">
            <span className="list__main">
              <span className="list__subtitle">{S.plan.workoutSubtitle}</span>
            </span>
            <input
              className="field"
              style={{ textAlign: 'right' }}
              value={workout.subtitle}
              aria-label={S.plan.workoutSubtitle}
              onChange={(event) => save({ ...workout, subtitle: event.target.value })}
            />
          </div>
        </List>
      </Section>

      <Section tight>
        <button
          type="button"
          className="card card--button pressable"
          onClick={() => pushSheet({ name: 'calculator' })}
        >
          <div className="card__head">
            <span className="card__title">{S.plan.workoutVolume}</span>
            <span className="card__hint">
              <Icon name="chevronRight" size={14} strokeWidth={2.4} />
            </span>
          </div>
          <p className="card__line">
            {times > 0
              ? S.plan.workoutVolumeHow(workout.name, times, days)
              : S.plan.workoutVolumeUnused(workout.name)}
          </p>
          <div className="card__lines">
            {touched.length > 0 ? (
              <VolumeSummaryLines muscles={touched} value={(muscle) => volumeNow[muscle.id].sets} />
            ) : (
              <span className="footnote">{S.plan.workoutVolumeEmpty}</span>
            )}
          </div>
        </button>
      </Section>

      <Section header={S.plan.workouts} footer={warning ?? undefined}>
        <div className="list">
          <ReorderList
            items={workout.slots}
            keyOf={(slot) => `slot-${slot.number}`}
            label={(slot) => S.today.slot(slot.number)}
            onReorder={(from, to) => save({ ...workout, slots: renumber(move(workout.slots, from, to)) })}
          >
            {(slot, _index, handle) => (
              <div className="plan-slot">
                <div className="plan-slot__head">
                  <DragHandle {...handle} />
                  <span className="slot__title" style={{ flex: 1 }}>
                    {S.today.slot(slot.number)}
                  </span>
                  <span className="list__subtitle">{S.plan.optionalSlot}</span>
                  <Switch
                    checked={slot.optional}
                    label={`${S.today.slot(slot.number)}: ${S.plan.optionalSlot}`}
                    onChange={(optional) =>
                      save({
                        ...workout,
                        slots: workout.slots.map((item) =>
                          item.number === slot.number ? { ...item, optional } : item,
                        ),
                      })
                    }
                  />
                </div>

                <ReorderList
                  items={slot.entries}
                  keyOf={(entry) => entry.id}
                  label={(entry) => exerciseName(entry.exerciseId)}
                  onReorder={(from, to) =>
                    save({
                      ...workout,
                      slots: workout.slots.map((item) =>
                        item.number === slot.number
                          ? { ...item, entries: move(item.entries, from, to) }
                          : item,
                      ),
                    })
                  }
                >
                  {(entry, _entryIndex, entryHandle) => (
                    <div className="plan-entry">
                      <DragHandle {...entryHandle} />
                      <div className="plan-entry__body">
                        <button
                          type="button"
                          className="plan-entry__name pressable-fade"
                          onClick={() => setPicker({ slot: slot.number, entryId: entry.id })}
                        >
                          {exerciseName(entry.exerciseId)}
                        </button>
                        <div className="plan-entry__fields">
                          <input
                            className="plan-entry__field plan-entry__field--target"
                            value={entry.targetReps}
                            placeholder={S.plan.entryTargetPlaceholder}
                            inputMode="numeric"
                            aria-label={`${exerciseName(entry.exerciseId)}: ${S.plan.entryTarget}`}
                            onChange={(event) =>
                              patchEntry(slot.number, entry.id, { targetReps: event.target.value })
                            }
                          />
                          <input
                            className="plan-entry__field"
                            value={entry.technique}
                            placeholder={S.plan.entryTechniquePlaceholder}
                            aria-label={`${exerciseName(entry.exerciseId)}: ${S.plan.entryTechnique}`}
                            onChange={(event) =>
                              patchEntry(slot.number, entry.id, { technique: event.target.value })
                            }
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        className="nav__action nav__action--icon pressable-fade"
                        aria-label={`${S.actions.delete}: ${exerciseName(entry.exerciseId)}`}
                        onClick={() => removeEntry(slot.number, entry.id)}
                      >
                        <Icon name="close" size={16} strokeWidth={2.2} />
                      </button>
                    </div>
                  )}
                </ReorderList>

                <div className="inline">
                  <button
                    type="button"
                    className="btn btn--plain"
                    style={{ minHeight: 36, padding: 0 }}
                    onClick={() => setPicker({ slot: slot.number })}
                  >
                    {S.plan.addExercise}
                  </button>
                  <span style={{ flex: 1 }} />
                  <button
                    type="button"
                    className="btn btn--plain"
                    style={{ minHeight: 36, padding: 0, color: 'var(--destructive-text)' }}
                    onClick={() =>
                      save({
                        ...workout,
                        slots: renumber(workout.slots.filter((item) => item.number !== slot.number)),
                      })
                    }
                  >
                    {S.plan.removeSlot}
                  </button>
                </div>
              </div>
            )}
          </ReorderList>
          <Row title={S.plan.addSlot} centered onClick={addSlot} />
        </div>
      </Section>

      {picker ? (
        <ActionSheet
          message={S.replace.title}
          onCancel={() => setPicker(null)}
          actions={database.exercises
            .filter((exercise) => !exercise.archived)
            .map((exercise) => ({
              label: exercise.name,
              onClick: () => {
                if (picker.entryId) patchEntry(picker.slot, picker.entryId, { exerciseId: exercise.id })
                else addEntry(picker.slot, exercise.id)
                setPicker(null)
              },
            }))}
        />
      ) : null}

      {confirmDelete ? (
        <ActionSheet
          onCancel={() => setConfirmDelete(false)}
          actions={[
            {
              label: S.actions.duplicate,
              onClick: () => {
                void duplicateWorkout(workout.id).then((id) => {
                  setConfirmDelete(false)
                  if (id) push({ name: 'planWorkout', workoutId: id })
                })
              },
            },
            {
              label: S.plan.deleteWorkout,
              destructive: true,
              onClick: () => {
                void deleteWorkout(workout.id)
                setConfirmDelete(false)
                back()
              },
            },
          ]}
        />
      ) : null}
    </Screen>
  )
}
