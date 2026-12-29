import type { AgeBandAmount, YearRules } from '../rules/types'

/** The age band: the last one with `minAge <= age`; the youngest when the age is unknown or negative. */
function bandFor(age: number | null, rules: YearRules): AgeBandAmount | undefined {
  return rules.earnedIncomeRelief.findLast((b) => age !== null && b.minAge <= age) ?? rules.earnedIncomeRelief[0]
}

/** Earned Income Relief: the amount for the age band, capped at earned income. */
export function earnedIncomeRelief(age: number | null, earnedIncome: number, rules: YearRules): number {
  const band = bandFor(age, rules)
  if (band === undefined) return 0
  return Math.max(0, Math.min(band.amount, earnedIncome))
}

/**
 * How much more Earned Income Relief a person with a disability gets at this age. The calculation
 * does not ask about that, so the form says how much to add under other reliefs.
 */
export function disabilityExtra(age: number | null, rules: YearRules): number {
  const band = bandFor(age, rules)
  return band === undefined ? 0 : band.disabledAmount - band.amount
}
