import type { TaxProfile } from '../profile'
import type { YearRules } from '../rules/types'

/** Spouse Relief, or Spouse Relief (Disability) for a disabled spouse; nothing when not claimed. */
export function spouseRelief(spouse: TaxProfile['spouse'], rules: YearRules): number {
  if (!spouse.claim) return 0
  return spouse.disabled ? rules.spouseRelief.disabled : rules.spouseRelief.normal
}
