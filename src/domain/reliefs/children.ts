import type { Child } from '../profile'
import type { YearRules } from '../rules/types'

export interface ChildReliefsInput {
  children: Child[]
  isWorkingMother: boolean
  /** The mother's earned income: the base for percentage WMCR and the cap on total WMCR. */
  motherEarnedIncome: number
}

/**
 * Qualifying Child Relief (or Child Relief (Disability)) claimed, and Working Mother's Child Relief.
 *
 * Birth order is a stable sort by `birthYear` over all children; ineligible children take a place
 * in the order but get no relief. A child whose birth year is not entered sorts after all the
 * others, so it cannot change their places, and gets no relief. Nor does one born after the income
 * year (a birth year entered for one year can be too late for the year before). QCR claimed is the
 * child's amount × `qcrSharePct`. WMCR (working mothers only) uses the 1st / 2nd / 3rd-and-later
 * amount: fixed for children born from `fixedForBornFromYear`, otherwise a rate of the mother's
 * earned income. Per child, WMCR is limited so that the full QCR (whoever claims it) plus WMCR
 * stays within `perChildCapWithWmcr`; total WMCR is limited to the mother's earned income.
 */
export function childReliefs(
  { children, isWorkingMother, motherEarnedIncome }: ChildReliefsInput,
  rules: YearRules,
): { qcr: number; wmcr: number } {
  const { childRelief, wmcr: wmcrRules } = rules
  const byBirthOrder = children.toSorted((a, b) => {
    if (a.birthYear === null || b.birthYear === null) {
      return a.birthYear === b.birthYear ? 0 : a.birthYear === null ? 1 : -1
    }
    return a.birthYear - b.birthYear
  })

  let qcr = 0
  let wmcr = 0
  byBirthOrder.forEach((child, position) => {
    if (!child.eligible || child.birthYear === null || child.birthYear > rules.incomeYear) return
    const fullQcr = child.disabled ? childRelief.disabled : childRelief.qcr
    qcr += (fullQcr * child.qcrSharePct) / 100

    if (!isWorkingMother) return
    const order = Math.min(position, wmcrRules.fixedByOrder.length - 1)
    const amount =
      child.birthYear >= wmcrRules.fixedForBornFromYear
        ? wmcrRules.fixedByOrder[order]
        : wmcrRules.rateByOrder[order] * motherEarnedIncome
    wmcr += Math.max(0, Math.min(amount, childRelief.perChildCapWithWmcr - fullQcr))
  })

  return { qcr, wmcr: Math.max(0, Math.min(wmcr, motherEarnedIncome)) }
}
