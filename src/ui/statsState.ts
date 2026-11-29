/* Le scelte delle Statistiche restano fra una schermata e l'altra. */

import { create } from 'zustand'
import type { Period } from '@/domain/periods'
import type { VolumeMetric } from '@/ui/components/Volume'

export type CompareWith = 'none' | 'plan' | 'previous'

interface StatsState {
  period: Period
  compareWith: CompareWith
  onlyOutOfRange: boolean
  metric: VolumeMetric
  setPeriod: (period: Period) => void
  setCompareWith: (compareWith: CompareWith) => void
  setOnlyOutOfRange: (value: boolean) => void
  setMetric: (metric: VolumeMetric) => void
}

export const useStatsState = create<StatsState>((set) => ({
  period: 'cycle',
  compareWith: 'none',
  onlyOutOfRange: false,
  metric: 'sets',
  setPeriod: (period) => set({ period }),
  setCompareWith: (compareWith) => set({ compareWith }),
  setOnlyOutOfRange: (onlyOutOfRange) => set({ onlyOutOfRange }),
  setMetric: (metric) => set({ metric }),
}))
