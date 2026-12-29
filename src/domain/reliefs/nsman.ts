import type { TaxProfile } from '../profile'
import type { YearRules } from '../rules/types'

type NsmanProfile = TaxProfile['nsman']

function selfAmount(nsman: NsmanProfile, rules: YearRules): number {
  if (nsman.status === 'none') return 0
  const amounts = nsman.status === 'key-appointment' ? rules.nsmanRelief.keyAppointment : rules.nsmanRelief.nsman
  return nsman.activeLastYear ? amounts.active : amounts.inactive
}

/**
 * NSman Relief. Overlapping categories never stack: a person who qualifies under more than one
 * (self, wife or parent of an NSman) receives only the highest single amount.
 */
export function nsmanRelief(nsman: NsmanProfile, rules: YearRules): number {
  const wife = nsman.wife ? rules.nsmanRelief.wife : 0
  const parent = nsman.parent ? rules.nsmanRelief.parent : 0
  return Math.max(selfAmount(nsman, rules), wife, parent)
}
