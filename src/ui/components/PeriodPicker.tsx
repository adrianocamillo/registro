/* Selettore del periodo, in cima alle Statistiche. */

import { PERIODS } from '@/domain/periods'
import { S } from '@/strings.it'
import { useStatsState } from '@/ui/statsState'
import { Segmented } from './Controls'

export function PeriodPicker() {
  const period = useStatsState((state) => state.period)
  const setPeriod = useStatsState((state) => state.setPeriod)

  return (
    <div className="period-bar">
      <Segmented
        label={S.stats.title}
        value={period}
        onChange={setPeriod}
        options={PERIODS.map((item) => ({ value: item, label: S.stats.periodLabel[item] }))}
      />
    </div>
  )
}

export function PartialNote({ covered, days }: { covered: number; days: number }) {
  if (covered >= days) return null
  return (
    <p className="footnote" style={{ padding: '0 var(--sp-1) var(--sp-2)' }}>
      {S.stats.partial} · {S.stats.partialNote(covered, days)}
    </p>
  )
}
