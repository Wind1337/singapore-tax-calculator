import { roundToCents } from '../money'
import type { YearRules } from '../rules/types'

/** Personal Income Tax rebate: `rate` of the gross tax, up to `cap`; nothing when the year has none. */
export function pitRebateAmount(
  grossTax: number,
  rebate: YearRules['personalIncomeTaxRebate'],
): number {
  if (rebate === null) return 0
  return roundToCents(Math.min(rebate.rate * grossTax, rebate.cap))
}

/** Parenthood Tax Rebate used this year: the remaining balance, limited to the tax still payable. */
export function parenthoodRebateAmount(taxAfterPit: number, balance: number): number {
  return roundToCents(Math.max(0, Math.min(taxAfterPit, balance)))
}
