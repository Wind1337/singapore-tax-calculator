import { deepFreeze } from './deep-freeze'
import { LATEST_YEAR } from './rules'
import type { YearOfAssessment, YearRules } from './rules'

export interface Child {
  /** Null until entered; a child with no birth year gets no relief. */
  birthYear: number | null
  eligible: boolean
  disabled: boolean
  /** Your share of the child's QCR, 0–100. */
  qcrSharePct: number
}

export interface Parent {
  livingTogether: boolean
  disabled: boolean
  /** Your share of the parent's relief, 0–100. */
  sharePct: number
}

/**
 * Everything the person has entered. Kept in memory only: nothing is stored or parsed from
 * storage, so the form controls are what keep the values in range. Money is SGD, never negative.
 */
export interface TaxProfile {
  ya: YearOfAssessment
  residency: 'citizen-pr' | 'foreigner'
  isTaxResident: boolean
  /** Null until entered; an unknown age uses the youngest age group's rates. */
  birthYear: number | null
  /** 1–12; null until entered. */
  birthMonth: number | null
  /** A salary entered per year is held as the yearly amount over the months, so it may have more than 2 decimals. */
  monthlySalary: number
  /** 1–12, counted from January; null until entered, which means the whole year. */
  monthsEmployed: number | null
  annualBonus: number
  /** Employee CPF actually paid, which counts up to the most an employee can pay; null = estimate it. */
  cpfOverride: number | null
  spouse: { claim: boolean; disabled: boolean }
  isWorkingMother: boolean
  children: Child[]
  parents: Parent[]
  grandparentCaregiver: boolean
  nsman: {
    status: 'none' | 'nsman' | 'key-appointment'
    activeLastYear: boolean
    wife: boolean
    parent: boolean
  }
  otherReliefs: number
  donations: number
  parenthoodTaxRebateBalance: number
  srsSoFar: number
  cpfTopUpSelfSoFar: number
  cpfTopUpFamilySoFar: number
  /** SA (or, from the RA age, RA) balance; null = not entered. */
  retirementBalance: number | null
}

/**
 * A blank form: no income and no birth date until the person enters them. The page sets its own
 * `ya`, by the date (`yearFor`). Deeply frozen: every blank form shares what is inside it, so
 * nothing may be able to change it.
 */
export const defaultProfile: TaxProfile = deepFreeze({
  ya: LATEST_YEAR,
  residency: 'citizen-pr',
  isTaxResident: true,
  birthYear: null,
  birthMonth: null,
  monthlySalary: 0,
  monthsEmployed: null,
  annualBonus: 0,
  cpfOverride: null,
  spouse: { claim: false, disabled: false },
  isWorkingMother: false,
  children: [],
  parents: [],
  grandparentCaregiver: false,
  nsman: { status: 'none', activeLastYear: false, wife: false, parent: false },
  otherReliefs: 0,
  donations: 0,
  parenthoodTaxRebateBalance: 0,
  srsSoFar: 0,
  cpfTopUpSelfSoFar: 0,
  cpfTopUpFamilySoFar: 0,
  retirementBalance: null,
})

/** Non-resident foreigners are taxed on a different basis, which the calculator does not model. */
export function isInScope(p: TaxProfile): boolean {
  return !(p.residency === 'foreigner' && !p.isTaxResident)
}

/** Age reached in the income year; null when no birth year is entered. */
export function ageAtEndOfIncomeYear(p: TaxProfile, rules: YearRules): number | null {
  return p.birthYear === null ? null : rules.incomeYear - p.birthYear
}

/**
 * Whether Special Account money has moved to the Retirement Account by the end of the income year.
 * An unknown age is taken as the youngest group, which is under the Retirement Account age.
 */
export function hasRetirementAccount(p: TaxProfile, rules: YearRules): boolean {
  const age = ageAtEndOfIncomeYear(p, rules)
  return age !== null && age >= rules.cpfTopUp.retirementAccountFromAge
}
