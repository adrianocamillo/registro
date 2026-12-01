/* Un solo sheet alla volta, in cima alla pila. */

import { useNavigation } from '@/ui/navigation'
import { AddExerciseSheet } from './AddExerciseSheet'
import { ReplaceExerciseSheet } from './ReplaceExerciseSheet'
import { NewExerciseSheet } from './NewExerciseSheet'
import { SessionNoteSheet } from './SessionNoteSheet'
import { SetNoteSheet } from './SetNoteSheet'
import { ChangeWorkoutSheet } from './ChangeWorkoutSheet'
import { PickWorkoutSheet } from './PickWorkoutSheet'
import { AddPastSessionSheet } from './AddPastSessionSheet'
import { EditSetSheet } from './EditSetSheet'
import { CalculatorSheet } from './CalculatorSheet'
import { CalculatorMuscleSheet } from './CalculatorMuscleSheet'

export function Sheets() {
  const sheets = useNavigation((state) => state.sheets)
  const back = useNavigation((state) => state.back)
  const sheet = sheets[sheets.length - 1]
  if (!sheet) return null

  switch (sheet.name) {
    case 'replaceExercise':
      return (
        <ReplaceExerciseSheet sessionId={sheet.sessionId} setId={sheet.setId} onClose={back} />
      )
    case 'addExercise':
      return <AddExerciseSheet sessionId={sheet.sessionId} onClose={back} />
    case 'newExercise':
      return (
        <NewExerciseSheet forSetId={sheet.forSetId} sessionId={sheet.sessionId} onClose={back} />
      )
    case 'sessionNote':
      return <SessionNoteSheet sessionId={sheet.sessionId} onClose={back} />
    case 'setNote':
      return <SetNoteSheet sessionId={sheet.sessionId} setId={sheet.setId} onClose={back} />
    case 'changeWorkout':
      return <ChangeWorkoutSheet onClose={back} />
    case 'pickWorkout':
      return (
        <PickWorkoutSheet purpose={sheet.purpose} dayIndex={sheet.dayIndex} onClose={back} />
      )
    case 'addPastSession':
      return <AddPastSessionSheet onClose={back} />
    case 'editSet':
      return <EditSetSheet sessionId={sheet.sessionId} setId={sheet.setId} onClose={back} />
    case 'calculator':
      return <CalculatorSheet onClose={back} />
    case 'calculatorMuscle':
      return <CalculatorMuscleSheet muscleId={sheet.muscleId} onClose={back} />
  }
}
