import type { YearRules } from '@/domain/rules'
import { formatSGD } from '@/lib/format'

/**
 * Whose CPF a family top-up can go to and still earn relief. The income test looks at the year
 * before the top-up.
 */
export function familyTopUpRule(rules: YearRules): string {
  return `parents, parents-in-law, grandparents, grandparents-in-law, spouse or siblings. For a spouse or sibling, their ${rules.incomeYear - 1} income must be ${formatSGD(rules.dependantIncomeLimit)} or less (unless they have a disability).`
}
