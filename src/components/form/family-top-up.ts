import type { YearRules } from '@/domain/rules'
import { formatSGD } from '@/lib/format'

/**
 * Whose CPF a family top-up can go to and still earn relief. The income test looks at the year
 * before the top-up.
 */
export function familyTopUpRule(rules: YearRules): string {
  return `your or your spouse's parents or grandparents, your spouse, or your siblings. A spouse or sibling must have had income of ${formatSGD(rules.dependantIncomeLimit)} or less in ${rules.incomeYear - 1}, unless they have a disability.`
}
