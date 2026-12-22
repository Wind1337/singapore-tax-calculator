import { deepFreeze } from '../deep-freeze'
import type { YearOfAssessment, YearRules } from './types'
import { ya2026 } from './ya2026'
import { ya2027 } from './ya2027'
import { ya2028 } from './ya2028'

export { carriedOverNote } from './carried-over'
export type { AgeBandAmount, CpfRateBand, TaxBracket, YearOfAssessment, YearRules } from './types'

/** Oldest first. */
export const SUPPORTED_YEARS: readonly YearOfAssessment[] = [2026, 2027, 2028]
export const LATEST_YEAR: YearOfAssessment = 2028

const RULES_BY_YEAR: Record<YearOfAssessment, YearRules> = {
  2026: deepFreeze(ya2026),
  2027: deepFreeze(ya2027),
  2028: deepFreeze(ya2028),
}

export function isSupportedYear(n: number): n is YearOfAssessment {
  return (SUPPORTED_YEARS as readonly number[]).includes(n)
}

export function getRules(ya: YearOfAssessment): YearRules {
  return RULES_BY_YEAR[ya]
}

/**
 * The year to open on: the one that top-ups made `today` (an ISO date) count for, so it moves on by
 * itself on 1 January. Once every deadline has passed, the latest year there are rules for.
 */
export function yearFor(today: string): YearOfAssessment {
  return SUPPORTED_YEARS.find((ya) => getRules(ya).contributionDeadline >= today) ?? LATEST_YEAR
}

/**
 * The parts of a year's rules worth switching years to compare: tax rates, the PIT rebate,
 * reliefs and the SRS / CPF top-up caps. CPF contribution rates and ceilings, the Full Retirement
 * Sum, the deadlines, the retirement facts, the days that make a tax resident and how long a
 * donation carries forward are left out.
 */
function taxRulesOf(r: YearRules) {
  return {
    taxBrackets: r.taxBrackets,
    personalIncomeTaxRebate: r.personalIncomeTaxRebate,
    reliefCap: r.reliefCap,
    donationMultiplier: r.donationMultiplier,
    dependantIncomeLimit: r.dependantIncomeLimit,
    earnedIncomeRelief: r.earnedIncomeRelief,
    spouseRelief: r.spouseRelief,
    childRelief: r.childRelief,
    wmcr: r.wmcr,
    parentRelief: r.parentRelief,
    grandparentCaregiverRelief: r.grandparentCaregiverRelief,
    grandparentCaregiverChildMaxAge: r.grandparentCaregiverChildMaxAge,
    nsmanRelief: r.nsmanRelief,
    srs: r.srs,
    cpfTopUpSelfCap: r.cpfTopUp.selfCap,
    cpfTopUpFamilyCap: r.cpfTopUp.familyCap,
  }
}

/**
 * Whether two years differ in their tax rates, rebate, reliefs or caps (see `taxRulesOf`).
 * shortcut: compares the rules as text, so the order of the keys counts; compare key by key if a year's
 * file ever stops being a copy of the one before.
 */
export function taxRulesDiffer(a: YearRules, b: YearRules): boolean {
  return JSON.stringify(taxRulesOf(a)) !== JSON.stringify(taxRulesOf(b))
}

/**
 * Years to offer in the year switch on `today` (an ISO date), oldest first: `current`, plus the year
 * before it while that one can still be filed, or when its tax rules differ (`taxRulesDiffer`) and
 * so are worth comparing.
 */
export function offeredYears(current: YearOfAssessment, today: string): YearOfAssessment[] {
  const previous = current - 1
  if (!isSupportedYear(previous)) return [current]
  const rules = getRules(previous)
  const canStillFile = rules.filingDeadline >= today
  return canStillFile || taxRulesDiffer(rules, getRules(current)) ? [previous, current] : [current]
}
