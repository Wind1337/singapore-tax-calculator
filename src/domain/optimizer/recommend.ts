import { roundToCents } from '../money'
import type { LeverCapacity, SavingsCurve } from '../results'
import type { LeverValues } from './levers'

export interface RecommendOptions {
  /**
   * `most-saved`: put in as much as still lowers the tax. `best-rate`: stop where the saving per
   * dollar first drops (the end of the curve's first segment).
   */
  goal: 'most-saved' | 'best-rate'
  /** Which of your own levers to fill first. */
  priority: 'cpf-first' | 'srs-first'
  /**
   * A family top-up already chosen (default 0). It counts towards the goal's target, so the whole
   * contribution, family included, stops where the goal does; the own levers get the rest.
   */
  familyAmount?: number
}

/**
 * A suggested contribution for the person's own levers (SRS and their own CPF top-up). Family
 * top-ups are never suggested, because the money goes to someone else. The amount is the goal's
 * target on `curve` less any `familyAmount` already chosen (not below 0), limited to the own-lever
 * room in `capacity`, filled in `priority` order. Amounts are in whole cents.
 */
export function recommendContributions(
  curve: SavingsCurve,
  capacity: LeverCapacity,
  options: RecommendOptions,
): LeverValues {
  const wanted = Math.max(0, roundToCents(target(curve, options.goal) - (options.familyAmount ?? 0)))
  const amount = roundToCents(Math.min(wanted, capacity.srs + capacity.cpfSelf))

  const [firstRoom, secondRoom] =
    options.priority === 'cpf-first'
      ? [capacity.cpfSelf, capacity.srs]
      : [capacity.srs, capacity.cpfSelf]
  const first = roundToCents(Math.min(amount, firstRoom))
  const second = roundToCents(Math.min(amount - first, secondRoom))

  return options.priority === 'cpf-first'
    ? { srs: second, cpfSelf: first, cpfFamily: 0 }
    : { srs: first, cpfSelf: second, cpfFamily: 0 }
}

/** Total contribution the goal aims for, before the levers' room is taken into account. */
function target(curve: SavingsCurve, goal: RecommendOptions['goal']): number {
  if (goal === 'most-saved') return curve.noMoreSavingsAt ?? curve.maxContribution
  const first = curve.segments[0]
  return first !== undefined && first.savingPerDollar > 0 ? first.to : 0
}
