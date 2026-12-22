import { estimateEmployeeCpf, maxEmployeeCpf } from '../cpf/contributions'
import { roundToCents } from '../money'
import { MONTHS_IN_YEAR, monthsWorked } from '../months'
import type { TaxProfile } from '../profile'
import { computeReliefs } from '../reliefs'
import type { TaxBreakdown } from '../results'
import { carriedOverNote } from '../rules/carried-over'
import type { YearRules } from '../rules/types'
import { marginalRate, taxOnChargeableIncome } from './progressive'
import { parenthoodRebateAmount, pitRebateAmount } from './rebates'

/**
 * The year's income tax in IRAS's computation order: employment income, less donations (at the
 * donation multiplier) = assessable income; less personal reliefs (capped) = chargeable income;
 * progressive tax on that, less the PIT rebate, less the Parenthood Tax Rebate = net tax (floor 0).
 * Every amount is in whole cents, so the steps add up as shown.
 *
 * `extraRelief` is voluntary SRS / CPF top-up relief on top of the profile (the optimizer's lever).
 * Pure and cheap: the optimizer calls it once per point on the savings curve.
 */
export function calculateTax(profile: TaxProfile, rules: YearRules, extraRelief = 0): TaxBreakdown {
  const isCitizenPr = profile.residency === 'citizen-pr'
  // A salary entered per year is held as that amount divided over the months, which need not be a
  // whole number of cents; rounding the sum puts the months back to the yearly amount.
  const employmentIncome = roundToCents(
    profile.monthlySalary * monthsWorked(profile.monthsEmployed) + profile.annualBonus,
  )

  const cpfIsEstimate = isCitizenPr && profile.cpfOverride === null
  // Only compulsory contributions are relieved, so an entry above what an employee can pay (one that
  // takes in the employer's share, say) counts up to that, and the notes say so.
  const employeeCpf = !isCitizenPr
    ? 0
    : profile.cpfOverride === null
      ? estimateEmployeeCpf(profile, rules.cpf, rules.incomeYear).total
      : Math.min(profile.cpfOverride, maxEmployeeCpf(employmentIncome, rules.cpf))

  const donationsDeduction = roundToCents(profile.donations * rules.donationMultiplier)
  const assessableIncome = roundToCents(Math.max(0, employmentIncome - donationsDeduction))
  const reliefs = computeReliefs({ profile, rules, employmentIncome, employeeCpf, extraRelief })
  const chargeableIncome = roundToCents(Math.max(0, assessableIncome - reliefs.total))

  const grossTax = taxOnChargeableIncome(chargeableIncome, rules.taxBrackets)
  const pitRebate = pitRebateAmount(grossTax, rules.personalIncomeTaxRebate)
  const taxAfterPit = roundToCents(grossTax - pitRebate)
  const parenthoodRebateUsed = parenthoodRebateAmount(
    taxAfterPit,
    profile.parenthoodTaxRebateBalance,
  )
  const netTax = roundToCents(Math.max(0, taxAfterPit - parenthoodRebateUsed))

  return {
    ya: rules.ya,
    employmentIncome,
    employeeCpf,
    cpfIsEstimate,
    donationsDeduction,
    assessableIncome,
    reliefs,
    chargeableIncome,
    grossTax,
    pitRebate,
    parenthoodRebateUsed,
    netTax,
    effectiveRate: employmentIncome > 0 ? netTax / employmentIncome : 0,
    marginalRate: marginalRate(chargeableIncome, rules.taxBrackets),
    assumptions: assumptions({
      profile,
      rules,
      cpfIsEstimate,
      employeeCpf,
      employmentIncome,
      donationsDeduction,
    }),
  }
}

/** Plain-language notes on what the estimate assumes, in a fixed order; only those that apply. */
function assumptions({
  profile,
  rules,
  cpfIsEstimate,
  employeeCpf,
  employmentIncome,
  donationsDeduction,
}: {
  profile: TaxProfile
  rules: YearRules
} & Pick<
  TaxBreakdown,
  'cpfIsEstimate' | 'employeeCpf' | 'employmentIncome' | 'donationsDeduction'
>): string[] {
  const notes: string[] = []
  const hasIncome = employmentIncome > 0
  const carriedOver = carriedOverNote(rules)
  if (hasIncome && carriedOver !== null) notes.push(carriedOver)
  if (hasIncome) {
    notes.push(
      'Only your salary and bonus are counted. Rental, freelance or other taxable income would add to your tax.',
    )
  }
  if (hasIncome && donationsDeduction > employmentIncome) {
    notes.push(
      `Your donation deduction is more than your income. The unused part can be carried forward for up to ${rules.donationCarryForwardYears} years, which isn't counted here.`,
    )
  }
  if (cpfIsEstimate) {
    notes.push(
      'Employee CPF is estimated from your salary, bonus and age (bonus assumed paid in your last month of work). Enter your actual CPF for an exact figure.',
    )
  }
  if (cpfIsEstimate && hasIncome) {
    notes.push(
      "First- and second-year PRs pay lower CPF rates than we used. If that's you, enter your actual CPF.",
    )
  }
  if (hasIncome && profile.residency === 'citizen-pr' && (profile.cpfOverride ?? 0) > employeeCpf) {
    notes.push(
      `The CPF you entered is more than an employee can pay on this income, so we counted $${employeeCpf.toLocaleString('en-SG')}. Enter your own share only, not your employer's.`,
    )
  }
  // Age sets the Earned Income Relief band (and the CPF rate), so it matters whenever there is income.
  if (profile.birthYear === null && hasIncome) {
    notes.push('Age not entered: we used the rates for the youngest age group.')
  }
  const months = monthsWorked(profile.monthsEmployed)
  if (months < MONTHS_IN_YEAR) {
    const period = months === 1 ? 'month' : `${months} months`
    notes.push(`Salary assumed earned in the first ${period} of the year.`)
  }
  const reducedRatesBelow = rules.cpf.reducedRatesBelowMonthlyWage
  if (cpfIsEstimate && profile.monthlySalary > 0 && profile.monthlySalary < reducedRatesBelow) {
    notes.push(
      `Reduced CPF rates for wages under $${reducedRatesBelow.toLocaleString('en-SG')}/month are not modelled.`,
    )
  }
  if (profile.isWorkingMother && profile.children.length > 0) {
    notes.push('Children are assumed to be Singapore Citizens (required for WMCR).')
  }
  // A child who does not qualify gets no relief whatever their birth year, so there is nothing to ask for.
  if (profile.children.some((child) => child.eligible && child.birthYear === null)) {
    notes.push("Enter each child's birth year to include their relief.")
  }
  return notes
}
