import { roundToCents } from '../money'
import type { TaxProfile } from '../profile'
import type { LeverCapacity, TaxBreakdown } from '../results'
import type { YearRules } from '../rules/types'

/** How much goes into each voluntary lever, in SGD. */
export interface LeverValues {
  srs: number
  cpfSelf: number
  cpfFamily: number
}

export const NO_CONTRIBUTION: LeverValues = Object.freeze({ srs: 0, cpfSelf: 0, cpfFamily: 0 })

/**
 * Room left this year in each voluntary lever that earns relief dollar-for-dollar: SRS up to its
 * cap for the residency, and (citizens / PRs only) CPF cash top-ups for yourself and for family.
 * An own top-up also cannot take the retirement balance past the Full Retirement Sum, when the
 * balance is known. `reliefCapHeadroom` is how much more relief fits under the overall relief cap
 * on top of `baseline` (the profile's tax with no extra relief). Amounts are in whole cents.
 */
export function getLeverCapacity(
  profile: TaxProfile,
  rules: YearRules,
  baseline: TaxBreakdown,
): LeverCapacity {
  const isCitizenPr = profile.residency === 'citizen-pr'
  const srsCap = isCitizenPr ? rules.srs.capCitizenPr : rules.srs.capForeigner
  const srs = roundToCents(Math.max(0, srsCap - profile.srsSoFar))

  const selfRoom = Math.max(0, rules.cpfTopUp.selfCap - profile.cpfTopUpSelfSoFar)
  const frsRoom =
    profile.retirementBalance === null
      ? Infinity
      : Math.max(0, rules.cpfTopUp.fullRetirementSum - profile.retirementBalance)
  const cpfSelf = isCitizenPr ? roundToCents(Math.min(selfRoom, frsRoom)) : 0
  const cpfSelfLimitedByFrs = isCitizenPr && frsRoom < selfRoom
  const cpfFamily = isCitizenPr
    ? roundToCents(Math.max(0, rules.cpfTopUp.familyCap - profile.cpfTopUpFamilySoFar))
    : 0

  return {
    srs,
    cpfSelf,
    cpfFamily,
    cpfSelfLimitedByFrs,
    reliefCapHeadroom: roundToCents(Math.max(0, rules.reliefCap - baseline.reliefs.total)),
    total: roundToCents(srs + cpfSelf + cpfFamily),
  }
}
