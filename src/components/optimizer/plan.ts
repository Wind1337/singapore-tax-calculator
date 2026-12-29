import { roundToCents } from '@/domain/money'
import { getLeverCapacity } from '@/domain/optimizer/levers'
import { buildSavingsCurve } from '@/domain/optimizer/savings-curve'
import type { TaxProfile } from '@/domain/profile'
import type { LeverCapacity, SavingsCurve, TaxBreakdown } from '@/domain/results'
import type { YearRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import type { Plan } from '@/hooks/use-plan'
import { formatSGD } from '@/lib/format'
import { clampLevers, totalOf } from './lever-values'
import { accountFullNote, retirementAccountName } from './retirement-account'

/** The profile with the donations the person is weighing up on top of those they entered. */
export function withExtraDonation(profile: TaxProfile, extraDonation: number): TaxProfile {
  return extraDonation > 0
    ? { ...profile, donations: roundToCents(profile.donations + extraDonation) }
    : profile
}

const DONATION_CLEARS_TAX = 'Your extra donation already brings your tax down to $0.'

/** Why there is nothing to optimise, or null when there is. */
function nothingToSave(
  profile: TaxProfile,
  rules: YearRules,
  headline: TaxBreakdown,
  baseline: TaxBreakdown,
  extraDonation: number,
  capacity: LeverCapacity,
  curve: SavingsCurve,
): string | null {
  // The extra donation is what takes the tax to $0: say so, rather than blame the reliefs. While a
  // rebate still covers some tax there is something to keep, so the rebate copy and sliders stay.
  if (
    extraDonation > 0 &&
    headline.netTax > 0 &&
    baseline.netTax === 0 &&
    baseline.parenthoodRebateUsed === 0
  ) {
    return DONATION_CLEARS_TAX
  }
  if (curve.maxContribution === 0) {
    if (capacity.cpfSelfLimitedByFrs) {
      return `No remaining contribution room in the accounts calculated here. ${accountFullNote(retirementAccountName(profile, rules))}`
    }
    return profile.residency === 'citizen-pr'
      ? "You've already reached your SRS and CPF top-up limits for this year."
      : "You've already reached your SRS contribution limit for this year."
  }
  if (baseline.netTax === 0) {
    if (baseline.parenthoodRebateUsed === 0) {
      return "Your tax is already $0, so extra contributions won't save you any tax this year."
    }
    // With a rebate covering the tax there is still rebate to keep, while more relief can count.
    return capacity.reliefCapHeadroom > 0
      ? null
      : `Your Parenthood Tax Rebate covers this year's tax, and you've already reached the ${formatSGD(rules.reliefCap)} relief cap, so extra contributions won't leave any more of your rebate to carry forward.`
  }
  const maxSaved = Math.max(...curve.points.map((point) => point.taxSaved))
  if (maxSaved === 0) {
    return `You've already reached the ${formatSGD(rules.reliefCap)} personal relief cap, so extra contributions won't reduce your tax this year.`
  }
  return null
}

/** What the optimizer works from once an extra donation is counted in. */
export interface PlanBasis {
  /** The profile with the extra donation added. */
  profile: TaxProfile
  /** The tax on that profile, before any top-up. */
  baseline: TaxBreakdown
  /** The room each lever has left on that profile. */
  capacity: LeverCapacity
  curve: SavingsCurve
  /**
   * Why there is nothing to save, or null. While it says something the sliders are hidden, so the
   * top-ups are not part of the plan.
   */
  nothingToSave: string | null
}

/**
 * Everything the optimizer panel and the plan's tax both read: the profile with the extra
 * donation, its tax, lever room, savings curve and whether there is anything to save. One place,
 * so the panel never hides the sliders while the plan still counts their values.
 * `headline` is the profile's tax with no plan.
 */
export function planBasis(
  profile: TaxProfile,
  rules: YearRules,
  headline: TaxBreakdown,
  extraDonation: number,
): PlanBasis {
  const withDonation = withExtraDonation(profile, extraDonation)
  const baseline = withDonation === profile ? headline : calculateTax(withDonation, rules)
  const capacity = getLeverCapacity(withDonation, rules, baseline)
  const curve = buildSavingsCurve(withDonation, rules)
  return {
    profile: withDonation,
    baseline,
    capacity,
    curve,
    nothingToSave: nothingToSave(withDonation, rules, headline, baseline, extraDonation, capacity, curve),
  }
}

/**
 * The tax after the plan, computed from a precomputed `basis` so callers that already hold the
 * basis do not rebuild the savings curve a second time.
 */
export function plannedTaxFromBasis(
  basis: PlanBasis,
  rules: YearRules,
  { levers, extraDonation }: Plan,
): TaxBreakdown | null {
  const total = basis.nothingToSave === null ? totalOf(clampLevers(levers, basis.capacity)) : 0
  if (total === 0 && extraDonation === 0) return null
  return calculateTax(basis.profile, rules, total)
}

/**
 * The tax after the plan: the extra donation and the top-ups, each lever held to the room it has
 * left. Top-ups only count while the sliders are shown; the values the person set are kept, and
 * count again if there is something to save once more. Null when the plan comes to nothing, so
 * there is no plan to set beside the tax now. `breakdown` is the profile's tax with no plan.
 */
export function plannedTax(
  profile: TaxProfile,
  rules: YearRules,
  breakdown: TaxBreakdown,
  plan: Plan,
): TaxBreakdown | null {
  return plannedTaxFromBasis(planBasis(profile, rules, breakdown, plan.extraDonation), rules, plan)
}
