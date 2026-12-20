import { describe, expect, it } from 'vitest'
import type { Child } from '../profile'
import { getRules } from '../rules'
import { childReliefs } from './children'

const rules = getRules(2027)

function child(birthYear: number | null, overrides: Partial<Child> = {}): Child {
  return { birthYear, eligible: true, disabled: false, qcrSharePct: 100, ...overrides }
}

describe('childReliefs', () => {
  describe('Qualifying Child Relief', () => {
    it('gives the full QCR for an eligible child claimed at 100%', () => {
      expect(
        childReliefs({ children: [child(2020)], isWorkingMother: false, motherEarnedIncome: 0 }, rules),
      ).toEqual({ qcr: 4_000, wmcr: 0 })
    })

    it('gives the claimed share of the QCR', () => {
      expect(
        childReliefs(
          { children: [child(2020, { qcrSharePct: 50 })], isWorkingMother: false, motherEarnedIncome: 0 },
          rules,
        ).qcr,
      ).toBe(2_000)
    })

    it('gives the disability amount for a disabled child', () => {
      expect(
        childReliefs(
          { children: [child(2020, { disabled: true })], isWorkingMother: false, motherEarnedIncome: 0 },
          rules,
        ).qcr,
      ).toBe(7_500)
    })

    it('gives nothing for a child born after the income year, and full relief for one born in it', () => {
      const claim = (birthYear: number) =>
        childReliefs(
          { children: [child(birthYear)], isWorkingMother: true, motherEarnedIncome: 100_000 },
          rules,
        )
      expect(claim(rules.incomeYear + 1)).toEqual({ qcr: 0, wmcr: 0 })
      expect(claim(rules.incomeYear)).toEqual({ qcr: 4_000, wmcr: 8_000 })
    })

    it('gives nothing for an ineligible child', () => {
      expect(
        childReliefs(
          { children: [child(2020, { eligible: false })], isWorkingMother: true, motherEarnedIncome: 100_000 },
          rules,
        ),
      ).toEqual({ qcr: 0, wmcr: 0 })
    })
  })

  describe("Working Mother's Child Relief", () => {
    it('gives 15% of earned income for a 1st child born before 2024', () => {
      expect(
        childReliefs({ children: [child(2018)], isWorkingMother: true, motherEarnedIncome: 100_000 }, rules)
          .wmcr,
      ).toBe(15_000)
    })

    it('is zero when the claimant is not a working mother', () => {
      expect(
        childReliefs({ children: [child(2018)], isWorkingMother: false, motherEarnedIncome: 100_000 }, rules)
          .wmcr,
      ).toBe(0)
    })

    it('counts ineligible children in the birth order', () => {
      expect(
        childReliefs(
          {
            children: [child(2015, { eligible: false }), child(2024)],
            isWorkingMother: true,
            motherEarnedIncome: 100_000,
          },
          rules,
        ),
      ).toEqual({ qcr: 4_000, wmcr: 10_000 })
    })

    it('orders children by birth year, not by list position', () => {
      expect(
        childReliefs(
          {
            children: [child(2024), child(2015, { eligible: false })],
            isWorkingMother: true,
            motherEarnedIncome: 100_000,
          },
          rules,
        ),
      ).toEqual({ qcr: 4_000, wmcr: 10_000 })
    })

    it('gives no relief to a child whose birth year is not entered', () => {
      expect(
        childReliefs(
          {
            children: [child(null), child(null, { disabled: true })],
            isWorkingMother: true,
            motherEarnedIncome: 100_000,
          },
          rules,
        ),
      ).toEqual({ qcr: 0, wmcr: 0 })
    })

    it('puts a child with no birth year after every child with one, leaving their order alone', () => {
      const withYears = [child(2024), child(2015, { eligible: false })]
      const expected = childReliefs(
        { children: withYears, isWorkingMother: true, motherEarnedIncome: 100_000 },
        rules,
      )
      expect(expected).toEqual({ qcr: 4_000, wmcr: 10_000 })

      // The undated child comes first in the list, and between the others, yet changes nothing.
      for (const children of [
        [child(null), ...withYears],
        [withYears[0], child(null), withYears[1]],
        [...withYears, child(null)],
      ]) {
        expect(
          childReliefs({ children, isWorkingMother: true, motherEarnedIncome: 100_000 }, rules),
        ).toEqual(expected)
      }
    })

    it('caps QCR plus WMCR per child, counting the full QCR whatever the share', () => {
      // 15% × 300,000 = 45,000 (under 50,000 − 4,000); 20% × 300,000 = 60,000 → 46,000
      expect(
        childReliefs(
          {
            children: [child(2018, { qcrSharePct: 0 }), child(2020, { qcrSharePct: 0 })],
            isWorkingMother: true,
            motherEarnedIncome: 300_000,
          },
          rules,
        ),
      ).toEqual({ qcr: 0, wmcr: 91_000 })
    })

    it('uses the disability amount in the per-child cap for a disabled child', () => {
      // 20% × 300,000 = 60,000 → 50,000 − 7,500 = 42,500
      expect(
        childReliefs(
          {
            children: [child(2016), child(2018, { disabled: true })],
            isWorkingMother: true,
            motherEarnedIncome: 300_000,
          },
          rules,
        ),
      ).toEqual({ qcr: 11_500, wmcr: 45_000 + 42_500 })
    })

    it('uses the 3rd-child amounts for the 4th child and later', () => {
      expect(
        childReliefs(
          {
            children: [child(2024), child(2025), child(2026), child(2026)],
            isWorkingMother: true,
            motherEarnedIncome: 1_000_000,
          },
          rules,
        ).wmcr,
      ).toBe(8_000 + 10_000 + 12_000 + 12_000)
    })

    it("caps total WMCR at the mother's earned income", () => {
      expect(
        childReliefs(
          {
            children: [child(2024), child(2025), child(2026)],
            isWorkingMother: true,
            motherEarnedIncome: 10_000,
          },
          rules,
        ).wmcr,
      ).toBe(10_000)
    })
  })
})
