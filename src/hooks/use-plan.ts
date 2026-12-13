import { useCallback, useState } from 'react'
import { NO_CONTRIBUTION } from '@/domain/optimizer/levers'
import type { LeverValues } from '@/domain/optimizer/levers'

/** What the person is weighing up: top-ups for each lever, and donations on top of those entered. */
export interface Plan {
  levers: LeverValues
  extraDonation: number
}

const NO_PLAN: Plan = { levers: NO_CONTRIBUTION, extraDonation: 0 }

/**
 * The plan, held in memory only: nothing is stored or sent, so closing the tab forgets it. It
 * lives above the optimizer so the tax breakdown can set "now" beside "with your plan".
 */
export function usePlan() {
  const [plan, setPlan] = useState<Plan>(NO_PLAN)

  const setLevers = useCallback((levers: LeverValues) => {
    setPlan((current) => ({ ...current, levers }))
  }, [])

  const setExtraDonation = useCallback((extraDonation: number) => {
    setPlan((current) => ({ ...current, extraDonation }))
  }, [])

  const resetPlan = useCallback(() => {
    setPlan(NO_PLAN)
  }, [])

  return { plan, setLevers, setExtraDonation, resetPlan }
}
