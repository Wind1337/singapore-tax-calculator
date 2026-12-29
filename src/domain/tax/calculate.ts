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
      : roundToCents(
          Math.min(
            profile.cpfOverride,
            maxEmployeeCpf(employmentIncome, rules.cpf, {
              birthYear: profile.birthYear,
              birthMonth: profile.birthMonth,
              incomeYear: rules.incomeYear,
            }),
          ),
        )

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

  // While the PIT rebate is proportional (including at its exact cap edge, since extra relief
  // lowers gross tax into the proportional range) it shrinks with gross tax, so only (1 - rate) of
  // each dollar of gross tax saved reaches net tax.
  const pit = rules.personalIncomeTaxRebate
  const keptAfterPit =
    pit !== null && pit.cap > 0 && pit.rate * grossTax <= pit.cap ? 1 - pit.rate : 1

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
    marginalRate: marginalRate(chargeableIncome, rules.taxBrackets) * keptAfterPit,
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

const wholeSgd = new Intl.NumberFormat('en-SG', {
  style: 'currency',
  currency: 'SGD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const centsSgd = new Intl.NumberFormat('en-SG', {
  style: 'currency',
  currency: 'SGD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

function formatSgd(amount: number): string {
  return (Math.round(amount * 100) % 100 === 0 ? wholeSgd : centsSgd).format(amount)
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
      "Only employment income (salary and bonus) is counted. Rental, freelance or other taxable income isn't included.",
    )
  }
  if (hasIncome && donationsDeduction > employmentIncome) {
    notes.push(
      `Your donation deduction exceeds your income. You can carry the unused portion forward for up to ${rules.donationCarryForwardYears} years, though that isn't tracked here.`,
    )
  }
  if (cpfIsEstimate) {
    notes.push(
      'Employee CPF is estimated from your salary, bonus and age, assuming your bonus is paid in your last month of work. Enter your actual CPF if you have it.',
    )
  }
  if (cpfIsEstimate && hasIncome) {
    notes.push(
      'First- and second-year PRs pay lower CPF rates than estimated here. If that applies to you, enter your actual CPF above.',
    )
  }
  if (hasIncome && profile.residency === 'citizen-pr' && (profile.cpfOverride ?? 0) > employeeCpf) {
    notes.push(
      `The CPF amount entered exceeds the maximum employee contribution for this income, so it's capped at ${formatSgd(employeeCpf)}. Enter only your own share, not your employer's.`,
    )
  }
  // Age sets the Earned Income Relief band (and the CPF rate), so it matters whenever there is income.
  if (profile.birthYear === null && hasIncome) {
    notes.push("No birth year entered, so the youngest age group's rates are used.")
  }
  const months = monthsWorked(profile.monthsEmployed)
  if (months < MONTHS_IN_YEAR) {
    const period = months === 1 ? 'month' : `${months} months`
    notes.push(`Assumes your salary was earned in the first ${period} of the year.`)
  }
  const reducedRatesBelow = rules.cpf.reducedRatesBelowMonthlyWage
  const lowMonthlyWage =
    (profile.monthlySalary > 0 && profile.monthlySalary < reducedRatesBelow) ||
    (profile.monthlySalary === 0 && profile.annualBonus > 0 && profile.annualBonus < reducedRatesBelow)
  if (cpfIsEstimate && lowMonthlyWage) {
    notes.push(
      `Lower CPF rates for monthly wages below ${formatSgd(reducedRatesBelow)} aren't included in this estimate.`,
    )
  }
  if (profile.isWorkingMother && profile.children.length > 0) {
    notes.push(
      "Assumes your children are Singapore citizens, which is required for Working Mother's Child Relief.",
    )
  }
  // A child who does not qualify gets no relief whatever their birth year, so there is nothing to ask for.
  if (profile.children.some((child) => child.eligible && child.birthYear === null)) {
    notes.push("Enter each child's birth year to include their relief.")
  }
  return notes
}
