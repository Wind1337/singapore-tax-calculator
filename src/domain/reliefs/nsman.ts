import type { TaxProfile } from '../profile'
import type { YearRules } from '../rules/types'

type NsmanProfile = TaxProfile['nsman']

function selfAmount(nsman: NsmanProfile, rules: YearRules): number {
  if (nsman.status === 'none') return 0
  const amounts = nsman.status === 'key-appointment' ? rules.nsmanRelief.keyAppointment : rules.nsmanRelief.nsman
  return nsman.activeLastYear ? amounts.active : amounts.inactive
}

/**
 * NSman Relief: the self amount by status and activity, plus the wife amount. An NSman who is also
 * a parent of an NSman gets only the higher of the self and parent amounts (IRAS father-and-son rule).
 */
export function nsmanRelief(nsman: NsmanProfile, rules: YearRules): number {
  const self = selfAmount(nsman, rules)
  const parent = nsman.parent ? rules.nsmanRelief.parent : 0
  const selfAndParent = nsman.status !== 'none' && nsman.parent ? Math.max(self, parent) : self + parent
  const wife = nsman.wife ? rules.nsmanRelief.wife : 0
  return selfAndParent + wife
}
