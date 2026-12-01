/* ==========================================================================
   Oggi: l'allenamento del giorno, slot per slot.
   Ogni modifica viene salvata subito: iOS puo' chiudere la web app quando
   vuole e la bozza deve restare dov'era.
   ========================================================================== */

import { useMemo, useState } from 'react'
import { S } from '@/strings.it'
import { useStore } from '@/store/useStore'
import { useNavigation } from '@/ui/navigation'
import { useToday } from '@/ui/hooks'
import { capitalize, formatShort } from '@/domain/date'
import { cycleDayFor } from '@/domain/cycle'
import {
  createSessionFromWorkout,
  removeSet,
  sessionOfDay,
  sessionProgress,
  slotNumbers,
  updateSet,
} from '@/domain/sessions'
import type { Session, Workout } from '@/domain/types'
import { Screen, NavButton } from '@/ui/components/Screen'
import { Empty, Progress } from '@/ui/components/Controls'
import { List, Row, Section } from '@/ui/components/List'
import { ActionSheet } from '@/ui/components/Sheet'
import { Icon } from '@/ui/components/Icon'
import { SlotCard } from './today/SlotCard'

export function TodayScreen() {
  const date = useToday()
  const database = useStore((state) => state.database)
  const putSession = useStore((state) => state.putSession)
  const pushSheet = useNavigation((state) => state.pushSheet)
  const push = useNavigation((state) => state.push)

  const [menuSetId, setMenuSetId] = useState<string | null>(null)
  const [confirmFinish, setConfirmFinish] = useState(false)

  const session = useMemo(
    () => sessionOfDay(database.sessions, date),
    [database.sessions, date],
  )
  const cycleDay = cycleDayFor(database.cycle, date)
  const plannedWorkout =
    cycleDay.kind === 'workout'
      ? (database.workouts.find((w) => w.id === cycleDay.workoutId) ?? null)
      : null

  const start = async (workout: Workout) => {
    await putSession(createSessionFromWorkout(workout, database.exercises, date))
  }

  const save = async (next: Session) => {
    await putSession(next)
  }

  const subtitle = capitalize(formatShort(date))

  if (!session) {
    return (
      <Screen
        id="today"
        title={S.today.title}
        subtitle={subtitle}
        right={
          <NavButton
            onClick={() => pushSheet({ name: 'changeWorkout' })}
            label={S.today.changeWorkout}
          >
            <Icon name="swap" size={20} />
          </NavButton>
        }
      >
        {plannedWorkout ? (
          <Section>
            <div className="card">
              <div className="card__head">
                <span className="card__title">{plannedWorkout.name}</span>
                <span className="card__hint">
                  {S.plan.setsCount(
                    plannedWorkout.slots.reduce((sum, slot) => sum + slot.entries.length, 0),
                  )}
                </span>
              </div>
              <p className="card__line">{plannedWorkout.subtitle}</p>
              <button
                type="button"
                className="btn btn--filled btn--full"
                onClick={() => void start(plannedWorkout)}
              >
                {S.actions.start}
              </button>
            </div>
          </Section>
        ) : (
          <Section>
            <Empty title={S.today.restTitle}>{S.today.restBody}</Empty>
            <List>
              <Row
                title={S.today.startAnyway}
                centered
                onClick={() => pushSheet({ name: 'pickWorkout', purpose: 'today' })}
              />
            </List>
          </Section>
        )}

        <Section footer={S.today.otherDayFooter}>
          <List>
            <Row
              title={S.today.otherDay}
              chevron
              onClick={() => pushSheet({ name: 'addPastSession' })}
            />
          </List>
        </Section>
      </Screen>
    )
  }

  const progress = sessionProgress(session)
  const closed = session.status === 'closed'
  const menuSet = menuSetId ? session.sets.find((s) => s.id === menuSetId) : null

  return (
    <Screen
      id="today"
      title={S.today.title}
      subtitle={`${subtitle} · ${session.workoutName}`}
      right={
        <NavButton
          onClick={() => pushSheet({ name: 'sessionNote', sessionId: session.id })}
          label={S.today.sessionNote}
        >
          <Icon name="note" size={20} />
        </NavButton>
      }
      footer={
        <div className="btn-bar">
          {closed ? (
            <button
              type="button"
              className="btn btn--grey btn--full"
              onClick={() => void save({ ...session, status: 'draft' })}
            >
              {S.actions.reopen}
            </button>
          ) : (
            <button
              type="button"
              className="btn btn--filled btn--full"
              onClick={() => setConfirmFinish(true)}
            >
              {S.actions.finish}
            </button>
          )}
        </div>
      }
    >
      <Section tight>
        <div className="today-progress">
          <div className="today-progress__line">
            <span className="headline num">{S.today.progress(progress.done, progress.total)}</span>
            {closed ? <span className="badge badge--accent">{S.actions.done}</span> : null}
          </div>
          <Progress
            value={progress.done}
            max={progress.total}
            label={S.today.progress(progress.done, progress.total)}
          />
        </div>
      </Section>

      <div className="slots">
        {slotNumbers(session).map((slot) => (
          <SlotCard
            key={slot}
            session={session}
            allSessions={database.sessions}
            exercises={database.exercises}
            slot={slot}
            readOnly={closed}
            onReps={(setId, reps) => void save(updateSet(session, setId, { reps, skipped: false }))}
            onSetMenu={setMenuSetId}
          />
        ))}
      </div>

      {closed ? null : (
        <Section tight footer={S.today.addExerciseFooter}>
          <List>
            <Row
              title={S.today.addExercise}
              centered
              onClick={() => pushSheet({ name: 'addExercise', sessionId: session.id })}
            />
          </List>
        </Section>
      )}

      {session.discomfort.length > 0 || session.note ? (
        <Section header={S.today.sessionNote}>
          <List>
            {session.note ? <Row title={session.note} /> : null}
            {session.discomfort.length > 0 ? (
              <Row
                title={S.today.discomfort}
                value={session.discomfort.map((tag) => S.discomfort[tag]).join(', ')}
              />
            ) : null}
          </List>
        </Section>
      ) : null}

      <Section footer={S.today.otherDayFooter}>
        <List>
          <Row
            title={S.history.detailTitle}
            value={capitalize(formatShort(session.date))}
            chevron
            onClick={() => push({ name: 'sessionDetail', sessionId: session.id })}
          />
          <Row
            title={S.today.otherDay}
            chevron
            onClick={() => pushSheet({ name: 'addPastSession' })}
          />
        </List>
      </Section>

      {menuSet ? (
        <ActionSheet
          message={menuSet.exerciseName}
          onCancel={() => setMenuSetId(null)}
          actions={[
            {
              label: S.actions.replace,
              onClick: () => {
                setMenuSetId(null)
                pushSheet({ name: 'replaceExercise', sessionId: session.id, setId: menuSet.id })
              },
            },
            {
              label: menuSet.skipped ? S.actions.unskip : S.actions.skip,
              onClick: () => {
                void save(
                  updateSet(session, menuSet.id, {
                    skipped: !menuSet.skipped,
                    reps: menuSet.skipped ? menuSet.reps : null,
                  }),
                )
                setMenuSetId(null)
              },
            },
            {
              label: S.actions.note,
              onClick: () => {
                setMenuSetId(null)
                pushSheet({ name: 'setNote', sessionId: session.id, setId: menuSet.id })
              },
            },
            // Si puo' togliere quello che si e' aggiunto, non quello che il
            // piano prevede: per quello c'e' la schermata Piano.
            ...(menuSet.plannedExerciseId === null
              ? [
                  {
                    label: S.history.deleteSet,
                    destructive: true,
                    onClick: () => {
                      void save(removeSet(session, menuSet.id))
                      setMenuSetId(null)
                    },
                  },
                ]
              : []),
          ]}
        />
      ) : null}

      {confirmFinish ? (
        <ActionSheet
          message={
            progress.done < progress.total
              ? S.today.finishBodyPartial(progress.total - progress.done)
              : S.today.finishBodyFull
          }
          onCancel={() => setConfirmFinish(false)}
          actions={[
            {
              label: S.actions.finish,
              onClick: () => {
                void save({ ...session, status: 'closed' })
                setConfirmFinish(false)
              },
            },
          ]}
        />
      ) : null}
    </Screen>
  )
}
