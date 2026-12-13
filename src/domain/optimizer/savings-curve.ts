import { roundToCents } from '../money'
import type { TaxProfile } from '../profile'
import type { CurvePoint, CurveSegment, LeverCapacity, SavingsCurve } from '../results'
import type { YearRules } from '../rules/types'
import { calculateTax } from '../tax/calculate'
import { chargeableIncomeForTax } from '../tax/progressive'
import { getLeverCapacity } from './levers'

/** Saving per dollar is reported to 4 decimal places (0.05 = 5 cents per dollar). */
const SLOPE_DECIMALS = 4

/**
 * Tax saved by every extra voluntary contribution `x` from 0 up to the total lever capacity
 * (SRS + CPF cash top-ups, each relieved dollar-for-dollar).
 *
 * Net tax is piecewise linear in `x`, so the curve is exact from its breakpoints alone: where
 * chargeable income crosses a band edge below it, where the relief cap is reached, where the PIT
 * rebate switches from proportional to capped, where the Parenthood Tax Rebate wipes out the
 * tax, and at each lever's cumulative capacity (CPF self, then CPF family, then SRS up to the
 * total). Each breakpoint is evaluated with `calculateTax`; nothing is sampled. A segment saves
 * nothing once the net tax at its start is $0; otherwise its saving per dollar is the rate at its
 * midpoint (see `savingPerDollarAt`).
 */
export function buildSavingsCurve(profile: TaxProfile, rules: YearRules): SavingsCurve {
  const baseline = calculateTax(profile, rules)
  const levers = getLeverCapacity(profile, rules, baseline)

  const points: CurvePoint[] = breakpoints(profile, rules, baseline.chargeableIncome, levers).map(
    (x) => {
      const { netTax } = calculateTax(profile, rules, x)
      return { contribution: x, taxSaved: roundToCents(baseline.netTax - netTax), netTax }
    },
  )
  const segments = segmentsBetween(points, (start, mid) =>
    // Net tax never rises, so once it is $0 at a segment's start nothing more is saved. (Testing
    // the cent-rounded tax at the midpoint instead would drop a last cent still owed at the start.)
    start.netTax === 0 ? 0 : savingPerDollarAt(mid, profile, rules, levers.reliefCapHeadroom),
  )
  // Equal neighbours are merged, so the trailing run of zero-rate segments is the last segment.
  const last = segments.at(-1)

  return {
    baselineNetTax: baseline.netTax,
    maxContribution: levers.total,
    points,
    segments,
    noMoreSavingsAt: last !== undefined && last.savingPerDollar === 0 ? last.from : null,
  }
}

/**
 * Tax saved by contributing `contribution` (clamped to `[0, maxContribution]`), interpolated
 * linearly between the curve's points and rounded to cents.
 */
export function taxSavedAt(curve: SavingsCurve, contribution: number): number {
  const x = Math.min(Math.max(contribution, 0), curve.maxContribution)
  const { points } = curve
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1]
    const b = points[i]
    if (x <= b.contribution) {
      const t = (x - a.contribution) / (b.contribution - a.contribution)
      return roundToCents(a.taxSaved + (b.taxSaved - a.taxSaved) * t)
    }
  }
  return points[points.length - 1].taxSaved
}

/**
 * Every contribution in `[0, levers.total]` where the slope of net tax can change, rounded to
 * whole cents (stripping float noise) and ascending. Always starts at 0 and ends at the total
 * capacity, which `getLeverCapacity` gives in whole cents. `ci0` is the baseline chargeable
 * income; a contribution of `x` lowers it to `ci0 - x` until the relief cap is reached.
 */
function breakpoints(
  profile: TaxProfile,
  rules: YearRules,
  ci0: number,
  levers: LeverCapacity,
): number[] {
  const max = levers.total
  const candidates = [levers.reliefCapHeadroom, levers.cpfSelf, levers.cpfSelf + levers.cpfFamily]

  // Chargeable income falling to each band edge below it (0 being where it bottoms out).
  for (const edge of [0, ...rules.taxBrackets.map((b) => b.upTo)]) {
    if (edge !== null && edge < ci0) candidates.push(ci0 - edge)
  }

  const rebate = rules.personalIncomeTaxRebate
  if (rebate) {
    // Gross tax above cap / rate earns the capped rebate; below it, the proportional one.
    candidates.push(ci0 - chargeableIncomeForTax(rebate.cap / rebate.rate, rules.taxBrackets))
  }

  const ptrBalance = profile.parenthoodTaxRebateBalance
  if (ptrBalance > 0) {
    const grossTax = grossTaxLeavingAfterPit(ptrBalance, rebate)
    candidates.push(ci0 - chargeableIncomeForTax(grossTax, rules.taxBrackets))
  }

  const interior = new Set(
    candidates
      .filter((x) => Number.isFinite(x))
      .map((x) => roundToCents(x))
      .filter((x) => x > 0 && x < max),
  )
  const xs = [0, ...[...interior].sort((a, b) => a - b)]
  if (max > 0) xs.push(max)
  return xs
}

/**
 * Gross tax that the PIT rebate reduces to exactly `afterPit`. The rebate is `rate` of gross tax
 * up to `cap / rate` of gross tax, and a flat `cap` above that.
 */
function grossTaxLeavingAfterPit(
  afterPit: number,
  rebate: YearRules['personalIncomeTaxRebate'],
): number {
  if (rebate === null) return afterPit
  const proportional = afterPit / (1 - rebate.rate)
  return proportional <= rebate.cap / rebate.rate ? proportional : afterPit + rebate.cap
}

/**
 * Tax saved per extra dollar at contribution `m`, read from the tax rules rather than from
 * differences of cent-rounded points (which skew short segments). Net tax is linear between
 * breakpoints, so the rate at a segment's midpoint holds across the whole segment. Only called
 * while there is still net tax to save (the caller handles a $0 tax).
 */
function savingPerDollarAt(
  m: number,
  profile: TaxProfile,
  rules: YearRules,
  reliefCapHeadroom: number,
): number {
  // Past the relief cap, more contributions earn no relief.
  if (m >= reliefCapHeadroom) return 0
  const at = calculateTax(profile, rules, m)
  // No chargeable income left.
  if (at.chargeableIncome <= 0) return 0
  // While the PIT rebate is proportional it shrinks with gross tax, so only (1 - rate) of each
  // dollar of gross tax saved reaches net tax.
  const pit = rules.personalIncomeTaxRebate
  const keptAfterPit = pit !== null && pit.rate * at.grossTax < pit.cap ? 1 - pit.rate : 1
  return roundSlope(at.marginalRate * keptAfterPit)
}

/**
 * One segment per pair of neighbouring points, its saving per dollar given its start point and
 * midpoint contribution; neighbours with the same saving per dollar merge.
 */
function segmentsBetween(
  points: CurvePoint[],
  savingPerDollarOf: (start: CurvePoint, mid: number) => number,
): CurveSegment[] {
  const segments: CurveSegment[] = []
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1].contribution
    const b = points[i].contribution
    const savingPerDollar = savingPerDollarOf(points[i - 1], (a + b) / 2)
    const last = segments.at(-1)
    if (last && last.savingPerDollar === savingPerDollar) {
      last.to = b
    } else {
      segments.push({ from: a, to: b, savingPerDollar })
    }
  }
  return segments
}

function roundSlope(slope: number): number {
  const scale = 10 ** SLOPE_DECIMALS
  const rounded = Math.round(slope * scale) / scale
  return rounded === 0 ? 0 : rounded // no -0
}
