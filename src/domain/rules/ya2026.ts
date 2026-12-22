import type { YearRules } from './types'

/*
 * Year of Assessment 2026 (income year 2025). Figures researched 12 Dec 2026.
 *
 * Sources:
 * - IRAS tax rates: https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-residency-and-tax-rates/individual-income-tax-rates
 * - IRAS reliefs, rebates and deductions: https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-reliefs-rebates-and-deductions/tax-reliefs
 * - IRAS tax on SRS withdrawals: https://www.iras.gov.sg/taxes/individual-income-tax/special-tax-schemes/tax-on-srs-withdrawals
 * - IRAS donations: https://www.iras.gov.sg/taxes/other-taxes/charities/donations-tax-deductions
 * - CPF contribution rates: https://www.cpf.gov.sg/content/dam/web/employer/employer-obligations/documents/CPF_contribution_rates_from_1_Jan_2025.pdf
 * - CPF OW ceiling: https://www.cpf.gov.sg/service/article/what-is-the-ordinary-wage-ow-ceiling
 * - CPF AW ceiling: https://www.cpf.gov.sg/service/article/what-is-the-additional-wage-aw-ceiling
 * - CPF 4% interest floor: https://www.cpf.gov.sg/member/infohub/news/news-releases/government-extends-4-per-cent-interest-rate-floor-on-special-medisave-and-retirement-account-monies-until-31-december-2027
 */
export const ya2026: YearRules = {
  ya: 2026,
  incomeYear: 2025,
  contributionDeadline: '2025-12-31',
  filingDeadline: '2026-04-18',
  rulesCheckedOn: '2026-12-12',
  carriedOver: null,
  taxResidentMinDays: 183,
  taxBrackets: [
    { upTo: 20_000, rate: 0 },
    { upTo: 30_000, rate: 0.02 },
    { upTo: 40_000, rate: 0.035 },
    { upTo: 80_000, rate: 0.07 },
    { upTo: 120_000, rate: 0.115 },
    { upTo: 160_000, rate: 0.15 },
    { upTo: 200_000, rate: 0.18 },
    { upTo: 240_000, rate: 0.19 },
    { upTo: 280_000, rate: 0.195 },
    { upTo: 320_000, rate: 0.2 },
    { upTo: 500_000, rate: 0.22 },
    { upTo: 1_000_000, rate: 0.23 },
    { upTo: null, rate: 0.24 },
  ],
  personalIncomeTaxRebate: null,
  reliefCap: 80_000,
  donationMultiplier: 2.5,
  donationCarryForwardYears: 5,
  dependantIncomeLimit: 8_000,
  earnedIncomeRelief: [
    { minAge: 0, amount: 1_000, disabledAmount: 4_000 },
    { minAge: 55, amount: 6_000, disabledAmount: 10_000 },
    { minAge: 60, amount: 8_000, disabledAmount: 12_000 },
  ],
  spouseRelief: { normal: 2_000, disabled: 5_500 },
  childRelief: {
    qcr: 4_000,
    disabled: 7_500,
    perChildCapWithWmcr: 50_000,
    qualifyingUnderAge: 16,
  },
  wmcr: {
    fixedByOrder: [8_000, 10_000, 12_000],
    rateByOrder: [0.15, 0.2, 0.25],
    fixedForBornFromYear: 2024,
  },
  parentRelief: {
    livingTogether: 9_000,
    notLivingTogether: 5_500,
    disabledLivingTogether: 14_000,
    disabledNotLivingTogether: 10_000,
    maxDependants: 2,
    minAge: 55,
    minSupportIfNotLivingTogether: 2_000,
  },
  grandparentCaregiverRelief: 3_000,
  grandparentCaregiverChildMaxAge: 12,
  nsmanRelief: {
    nsman: { inactive: 1_500, active: 3_000 },
    keyAppointment: { inactive: 3_500, active: 5_000 },
    wife: 750,
    parent: 750,
  },
  cpf: {
    owCeilingMonthly: 7_400,
    annualWageCeiling: 102_000,
    reducedRatesBelowMonthlyWage: 750,
    employeeRates: [
      { aboveAge: 0, rate: 0.2 },
      { aboveAge: 55, rate: 0.17 },
      { aboveAge: 60, rate: 0.115 },
      { aboveAge: 65, rate: 0.075 },
      { aboveAge: 70, rate: 0.05 },
    ],
  },
  srs: { capCitizenPr: 15_300, capForeigner: 35_700 },
  cpfTopUp: {
    selfCap: 8_000,
    familyCap: 8_000,
    fullRetirementSum: 213_000,
    retirementAccountFromAge: 55,
  },
  retirementFacts: {
    cpfInterestFloorPct: 4,
    cpfInterestFloorUntil: '2027-12-31',
    srsRetirementAgeSchedule: [
      { firstContributionFrom: null, age: 62 },
      { firstContributionFrom: '2022-07-01', age: 63 },
      { firstContributionFrom: '2026-07-01', age: 64 },
    ],
    srsEarlyPenaltyPct: 5,
    srsTaxablePct: 50,
    srsWithdrawalYears: 10,
    srsTaxFreeWithdrawalPerYear: 40_000,
  },
}
