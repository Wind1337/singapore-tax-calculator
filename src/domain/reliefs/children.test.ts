import { describe, expect, it } from 'vitest'
import type { Child } from '../profile'
import { getRules } from '../rules'
import { childReliefs } from './children'

const rules = getRules(2027)

function child(birthYear: number | null, overrides: Partial<Child> = {}): Child {
  return { birthYear, eligible: true, disabled: false, qcrSharePct: 100, ...overrides }
}

/** The reliefs of a working mother who earned this much. */
const mother = (children: Child[], motherEarnedIncome = 100_000) =>
  childReliefs({ children, isWorkingMother: true, motherEarnedIncome }, rules)

const qcr = (c: Child) =>
  childReliefs({ children: [c], isWorkingMother: false, motherEarnedIncome: 100_000 }, rules)

const olderIneligible = child(2015, { eligible: false })

describe('Qualifying Child Relief', () => {
  it.each<[string, Child, number]>([
    ['the full amount', child(2020), 4_000],
    ['the share claimed', child(2020, { qcrSharePct: 50 }), 2_000],
    ['the disability amount', child(2020, { disabled: true }), 7_500],
  ])('gives %s, and no WMCR to someone who is not a working mother', (_, c, amount) => {
    expect(qcr(c)).toEqual({ qcr: amount, wmcr: 0 })
  })

  it('is for a child who qualifies and was born by the end of the income year', () => {
    expect(mother([child(rules.incomeYear)])).toEqual({ qcr: 4_000, wmcr: 8_000 })
    expect(mother([child(rules.incomeYear + 1)])).toEqual({ qcr: 0, wmcr: 0 })
    expect(mother([child(2020, { eligible: false })])).toEqual({ qcr: 0, wmcr: 0 })
    expect(mother([child(null), child(null, { disabled: true })])).toEqual({ qcr: 0, wmcr: 0 })
  })
})

describe("Working Mother's Child Relief", () => {
  it('gives 15% of earned income for a 1st child born before 2024', () => {
    expect(mother([child(2018)]).wmcr).toBe(15_000)
  })

  it.each<[string, Child[]]>([
    ['counting one who does not qualify', [olderIneligible, child(2024)]],
    ['not by place in the list', [child(2024), olderIneligible]],
    ['with an undated child, first in the list, after the others', [child(null), child(2024), olderIneligible]],
    ['with an undated child between the others', [child(2024), child(null), olderIneligible]],
    ['with an undated child last', [child(2024), olderIneligible, child(null)]],
  ])('orders children by birth year, %s', (_, children) => {
    expect(mother(children)).toEqual({ qcr: 4_000, wmcr: 10_000 })
  })

  it('caps QCR plus WMCR per child, counting the full QCR whatever the share', () => {
    // 15% × 300,000 = 45,000 (under 50,000 − 4,000); 20% × 300,000 = 60,000 → 46,000
    const none = { qcrSharePct: 0 }
    expect(mother([child(2018, none), child(2020, none)], 300_000)).toEqual({ qcr: 0, wmcr: 91_000 })
  })

  it('uses the disability amount in the per-child cap for a disabled child', () => {
    // 20% × 300,000 = 60,000 → 50,000 − 7,500 = 42,500
    expect(mother([child(2016), child(2018, { disabled: true })], 300_000)).toEqual({
      qcr: 11_500,
      wmcr: 45_000 + 42_500,
    })
  })

  it('uses the 3rd-child amounts for the 4th child and later', () => {
    expect(mother([child(2024), child(2025), child(2026), child(2026)], 1_000_000).wmcr).toBe(
      8_000 + 10_000 + 12_000 + 12_000,
    )
  })

  it("caps total WMCR at the mother's earned income", () => {
    expect(mother([child(2024), child(2025), child(2026)], 10_000).wmcr).toBe(10_000)
  })
})
