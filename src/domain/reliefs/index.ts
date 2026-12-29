import { roundToCents } from '../money'
import { ageAtEndOfIncomeYear } from '../profile'
import type { TaxProfile } from '../profile'
import type { ReliefId, ReliefLine, ReliefSummary } from '../results'
import type { YearRules } from '../rules/types'
import { childReliefs } from './children'
import { earnedIncomeRelief } from './earned-income'
import { nsmanRelief } from './nsman'
import { grandparentCaregiverRelief, parentRelief } from './parents'
import { spouseRelief } from './spouse'

const LABELS: Record<ReliefId, string> = {
  'earned-income': 'Earned Income Relief',
  cpf: 'CPF Relief',
  spouse: 'Spouse Relief',
  qcr: 'Qualifying Child Relief',
  wmcr: "Working Mother's Child Relief",
  parent: 'Parent Relief',
  'grandparent-caregiver': 'Grandparent Caregiver Relief',
  nsman: 'NSman Relief',
  srs: 'SRS Relief (contributed so far)',
  'cpf-top-up-self': 'CPF Cash Top-up Relief (self, so far)',
  'cpf-top-up-family': 'CPF Cash Top-up Relief (family, so far)',
  other: 'Other reliefs',
  planned: 'Planned SRS / CPF top-up',
}

function labelFor(id: ReliefId, isCitizenPr: boolean): string {
  if (id === 'planned' && !isCitizenPr) return 'Planned SRS contribution'
  return LABELS[id]
}

export interface ComputeReliefsInput {
  profile: TaxProfile
  rules: YearRules
  employmentIncome: number
  employeeCpf: number
  /** Voluntary SRS / CPF top-up relief on top of what the profile already holds (the optimizer's lever). */
  extraRelief: number
}

/**
 * Itemises the personal reliefs (zero amounts omitted) and applies the overall relief cap.
 * CPF Relief and CPF cash top-up relief apply to citizens / PRs only; SRS and CPF top-ups made so
 * far count only up to their caps. Each amount is in whole cents, so the lines add up to the total.
 */
export function computeReliefs({
  profile,
  rules,
  employmentIncome,
  employeeCpf,
  extraRelief,
}: ComputeReliefsInput): ReliefSummary {
  const isCitizenPr = profile.residency === 'citizen-pr'
  const children = childReliefs(
    {
      children: profile.children,
      isWorkingMother: profile.isWorkingMother,
      motherEarnedIncome: employmentIncome,
    },
    rules,
  )
  const srsCap = isCitizenPr ? rules.srs.capCitizenPr : rules.srs.capForeigner

  const amounts: [ReliefId, number][] = [
    ['earned-income', earnedIncomeRelief(ageAtEndOfIncomeYear(profile, rules), employmentIncome, rules)],
    ['cpf', isCitizenPr ? employeeCpf : 0],
    ['spouse', spouseRelief(profile.spouse, rules)],
    ['qcr', children.qcr],
    ['wmcr', children.wmcr],
    ['parent', parentRelief(profile.parents, rules)],
    [
      'grandparent-caregiver',
      grandparentCaregiverRelief(profile.grandparentCaregiver, profile.isWorkingMother, rules),
    ],
    ['nsman', isCitizenPr ? nsmanRelief(profile.nsman, rules) : 0],
    ['srs', Math.min(profile.srsSoFar, srsCap)],
    ['cpf-top-up-self', isCitizenPr ? Math.min(profile.cpfTopUpSelfSoFar, rules.cpfTopUp.selfCap) : 0],
    [
      'cpf-top-up-family',
      isCitizenPr ? Math.min(profile.cpfTopUpFamilySoFar, rules.cpfTopUp.familyCap) : 0,
    ],
    ['other', profile.otherReliefs],
    ['planned', extraRelief],
  ]

  const lines: ReliefLine[] = amounts
    .map(([id, amount]) => ({ id, label: labelFor(id, isCitizenPr), amount: roundToCents(amount) }))
    .filter((line) => line.amount > 0)
  const totalBeforeCap = roundToCents(lines.reduce((sum, line) => sum + line.amount, 0))

  return {
    lines,
    totalBeforeCap,
    total: Math.min(totalBeforeCap, rules.reliefCap),
    capApplied: totalBeforeCap > rules.reliefCap,
  }
}
