import type { YearOfAssessment } from './rules'

export type ReliefId =
  | 'earned-income'
  | 'cpf'
  | 'spouse'
  | 'qcr'
  | 'wmcr'
  | 'parent'
  | 'grandparent-caregiver'
  | 'nsman'
  | 'srs'
  | 'cpf-top-up-self'
  | 'cpf-top-up-family'
  | 'other'
  | 'planned'

export interface ReliefLine {
  id: ReliefId
  label: string
  amount: number
}

export interface ReliefSummary {
  lines: ReliefLine[]
  totalBeforeCap: number
  total: number
  capApplied: boolean
}

export interface TaxBreakdown {
  ya: YearOfAssessment
  employmentIncome: number
  employeeCpf: number
  cpfIsEstimate: boolean
  donationsDeduction: number
  assessableIncome: number
  reliefs: ReliefSummary
  chargeableIncome: number
  grossTax: number
  pitRebate: number
  parenthoodRebateUsed: number
  netTax: number
  effectiveRate: number
  /** Tax saved by one more dollar of relief, before the relief cap and the Parenthood Tax Rebate are considered. */
  marginalRate: number
  assumptions: string[]
}

export interface LeverCapacity {
  srs: number
  cpfSelf: number
  cpfFamily: number
  cpfSelfLimitedByFrs: boolean
  reliefCapHeadroom: number
  total: number
}

export interface CurvePoint {
  contribution: number
  taxSaved: number
  netTax: number
}

export interface CurveSegment {
  from: number
  to: number
  savingPerDollar: number
}

export interface SavingsCurve {
  baselineNetTax: number
  maxContribution: number
  points: CurvePoint[]
  segments: CurveSegment[]
  noMoreSavingsAt: number | null
}
