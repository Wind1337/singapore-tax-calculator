import type { YearRules } from '../rules/types'

/**
 * Earned Income Relief: the amount for the age band (last band with `minAge <= age`; the youngest
 * band when the age is unknown), capped at earned income.
 */
export function earnedIncomeRelief(age: number | null, earnedIncome: number, rules: YearRules): number {
  const band =
    age === null ? rules.earnedIncomeRelief[0] : rules.earnedIncomeRelief.findLast((b) => b.minAge <= age)
  if (band === undefined) return 0
  return Math.max(0, Math.min(band.amount, earnedIncome))
}
