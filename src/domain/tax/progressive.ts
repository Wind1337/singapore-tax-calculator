import { roundToCents } from '../money'
import type { TaxBracket } from '../rules/types'

/**
 * Resident tax on `ci` (chargeable income): each band charges its rate on the slice of `ci`
 * that falls in `(lower, upTo]`. Computed exactly, then rounded once to cents half-up.
 * `ci <= 0` owes nothing.
 */
export function taxOnChargeableIncome(ci: number, brackets: TaxBracket[]): number {
  let tax = 0
  let lower = 0
  for (const { upTo, rate } of brackets) {
    if (ci <= lower) break
    const top = upTo === null ? ci : Math.min(ci, upTo)
    tax += (top - lower) * rate
    if (upTo === null) break
    lower = upTo
  }
  return roundToCents(tax)
}

/** The tax charged in one band: on chargeable income from `from` up to `to`, at `rate`. */
export interface BandTax {
  from: number
  to: number
  rate: number
  tax: number
}

/**
 * `taxOnChargeableIncome` itemised: one entry per band that `ci` reaches (the 0% band included),
 * the last ending at `ci`. Each band's tax is its slice of income, snapped to whole cents (the
 * subtraction leaves float noise otherwise), times the rate, then rounded to cents. Full bands
 * come to whole dollars, so the entries add up to the total. `ci <= 0` reaches no band.
 */
export function taxByBand(ci: number, brackets: TaxBracket[]): BandTax[] {
  const bands: BandTax[] = []
  let lower = 0
  for (const { upTo, rate } of brackets) {
    if (ci <= lower) break
    const to = upTo === null ? ci : Math.min(ci, upTo)
    bands.push({ from: lower, to, rate, tax: roundToCents(roundToCents(to - lower) * rate) })
    if (upTo === null) break
    lower = upTo
  }
  return bands
}

/** Rate of the band whose `(lower, upTo]` range contains `ci`; 0 for `ci <= 0`. */
export function marginalRate(ci: number, brackets: TaxBracket[]): number {
  if (ci <= 0) return 0
  for (const { upTo, rate } of brackets) {
    if (upTo === null || ci <= upTo) return rate
  }
  return 0
}

/**
 * Largest chargeable income whose tax is at most `tax` (the unrounded inverse of
 * `taxOnChargeableIncome`). Where a zero-rate band ends exactly at the tax level, the top of that
 * band is returned (tax 0 -> the zero-rate ceiling). A tax beyond the last finite band
 * extrapolates along the open top band. Negative tax returns 0.
 */
export function chargeableIncomeForTax(tax: number, brackets: TaxBracket[]): number {
  if (tax < 0) return 0
  let lower = 0
  let taxBelow = 0 // cumulative tax at `lower`
  for (const { upTo, rate } of brackets) {
    if (upTo === null) return lower + (tax - taxBelow) / rate
    const taxAtTop = taxBelow + (upTo - lower) * rate
    if (tax < taxAtTop) return lower + (tax - taxBelow) / rate
    lower = upTo
    taxBelow = taxAtTop
  }
  return lower
}
