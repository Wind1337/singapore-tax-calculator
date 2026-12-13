import type { Parent } from '../profile'
import type { YearRules } from '../rules/types'

/** Parent Relief over the first `maxDependants` parents: the amount for (disabled, living together) × `sharePct`. */
export function parentRelief(parents: Parent[], rules: YearRules): number {
  const r = rules.parentRelief
  return parents.slice(0, r.maxDependants).reduce((sum, p) => {
    const amount = p.disabled
      ? p.livingTogether
        ? r.disabledLivingTogether
        : r.disabledNotLivingTogether
      : p.livingTogether
        ? r.livingTogether
        : r.notLivingTogether
    return sum + (amount * p.sharePct) / 100
  }, 0)
}

/** Grandparent Caregiver Relief: only a working mother can claim it. */
export function grandparentCaregiverRelief(
  claim: boolean,
  isWorkingMother: boolean,
  rules: YearRules,
): number {
  return claim && isWorkingMother ? rules.grandparentCaregiverRelief : 0
}
