import { hasRetirementAccount } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import type { YearRules } from '@/domain/rules'

/** The account a person's own retirement top-up goes to, by their age. */
export function retirementAccountName(profile: TaxProfile, rules: YearRules): string {
  return hasRetirementAccount(profile, rules) ? 'Retirement Account (RA)' : 'Special Account (SA)'
}

/**
 * What to say when that account is at the Full Retirement Sum. A MediSave top-up shares the same
 * limit and still gets relief, but its room depends on a balance the page does not ask for, so the
 * page says so rather than claim there is nothing left to do.
 */
export function accountFullNote(accountName: string): string {
  return `Your ${accountName} has reached the Full Retirement Sum, so topping it up won't qualify for tax relief. You can still get relief from cash top-ups to your own MediSave up to the Basic Healthcare Sum, though MediSave room isn't calculated here.`
}
