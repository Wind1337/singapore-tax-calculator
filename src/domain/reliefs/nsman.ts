import type { TaxProfile } from '../profile'
import type { YearRules } from '../rules/types'

type NsmanProfile = TaxProfile['nsman']

function selfAmount(nsman: NsmanProfile, rules: YearRules): number {
  if (nsman.status === 'none') return 0
  const amounts = nsman.status === 'key-appointment' ? rules.nsmanRelief.keyAppointment : rules.nsmanRelief.nsman
  return nsman.activeLastYear ? amounts.active : amounts.inactive
}

/**
 * NSman Relief. The parent amount never adds to another one: a parent of an NSman who is an NSman
 * too, or the wife of one, gets only the higher amount (the father-and-son and the mother examples
 * on IRAS's NSman Relief page). That page does not cover an NSman who is also the wife of one;
 * this takes only the highest single amount rather than stacking them.
 */
export function nsmanRelief(nsman: NsmanProfile, rules: YearRules): number {
  const wife = nsman.wife ? rules.nsmanRelief.wife : 0
  const parent = nsman.parent ? rules.nsmanRelief.parent : 0
  return Math.max(selfAmount(nsman, rules), wife, parent)
}
