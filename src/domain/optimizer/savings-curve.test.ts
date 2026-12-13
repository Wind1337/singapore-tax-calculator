import { describe, expect, it } from 'vitest'
import { defaultProfile } from '../profile'
import type { TaxProfile } from '../profile'
import { getRules } from '../rules'
import type { YearRules } from '../rules'
import { calculateTax } from '../tax/calculate'
import { buildSavingsCurve, taxSavedAt } from './savings-curve'
import { withCI } from './test-helpers'

const rules = getRules(2027)
const withPitRebate: YearRules = { ...rules, personalIncomeTaxRebate: { rate: 0.6, cap: 200 } }

const reliefCapCase = withCI(0, { annualBonus: 300_000, otherReliefs: 70_000 })
const ptrCase = withCI(100_000, { parenthoodTaxRebateBalance: 5_000 })

describe('buildSavingsCurve', () => {
  it('saves 7% on SRS at CI $60,000', () => {
    expect(taxSavedAt(buildSavingsCurve(withCI(60_000), rules), 15_300)).toBe(1_071)
  })

  describe('CI $100,000', () => {
    const curve = buildSavingsCurve(withCI(100_000), rules)

    it('reports the baseline and the total lever capacity', () => {
      expect(curve.baselineNetTax).toBe(5_650)
      expect(curve.maxContribution).toBe(31_300)
    })

    it('saves $3,091 with every lever maxed', () => {
      expect(taxSavedAt(curve, 31_300)).toBe(3_091)
    })

    it('drops from 11.5¢ to 7¢ per dollar once CI falls below $80,000', () => {
      expect(curve.segments).toEqual([
        { from: 0, to: 20_000, savingPerDollar: 0.115 },
        { from: 20_000, to: 31_300, savingPerDollar: 0.07 },
      ])
      expect(curve.noMoreSavingsAt).toBeNull()
    })

    it('starts at no saving and ends at the total capacity', () => {
      expect(curve.points[0]).toEqual({ contribution: 0, taxSaved: 0, netTax: 5_650 })
      expect(curve.points.at(-1)?.contribution).toBe(31_300)
    })
  })

  it('stops saving once CI $30,000 falls to the zero-rate band', () => {
    const curve = buildSavingsCurve(withCI(30_000), rules)
    expect(curve.segments).toEqual([
      { from: 0, to: 10_000, savingPerDollar: 0.02 },
      { from: 10_000, to: 31_300, savingPerDollar: 0 },
    ])
    expect(curve.noMoreSavingsAt).toBe(10_000)
    expect(taxSavedAt(curve, 31_300)).toBe(200)
  })

  it('stops saving at the relief-cap headroom', () => {
    const curve = buildSavingsCurve(reliefCapCase, rules)
    expect(curve.noMoreSavingsAt).toBe(9_000)
    expect(taxSavedAt(curve, 9_000)).toBe(1_710)
  })

  it('stops saving where the Parenthood Tax Rebate wipes out the tax', () => {
    const curve = buildSavingsCurve(ptrCase, rules)
    expect(curve.baselineNetTax).toBe(650)
    expect(curve.noMoreSavingsAt).toBeCloseTo(5_652.17, 1)
    expect(taxSavedAt(curve, 31_300)).toBe(650)
  })

  it('kinks at the PIT rebate regime switch and each band edge', () => {
    const curve = buildSavingsCurve(withCI(35_000), withPitRebate)
    expect(curve.segments.map((s) => s.savingPerDollar)).toEqual([0.035, 0.014, 0.008, 0])
    expect(curve.segments.at(-1)?.from).toBe(15_000)
  })

  it('finds where PTR wipes out tax while the PIT rebate is still proportional', () => {
    // After-PIT tax $350 at CI $40,000; it falls to the $100 balance at gross tax $250 (CI 31,428.57).
    const p = withCI(40_000, { parenthoodTaxRebateBalance: 100 })
    expect(buildSavingsCurve(p, withPitRebate).noMoreSavingsAt).toBeCloseTo(8_571.43, 1)
  })

  it('finds where PTR wipes out tax while the PIT rebate is still capped', () => {
    // It falls to the $300 balance at gross tax $500 (CI 38,571.43), above the regime switch.
    const p = withCI(40_000, { parenthoodTaxRebateBalance: 300 })
    expect(buildSavingsCurve(p, withPitRebate).noMoreSavingsAt).toBeCloseTo(1_428.57, 1)
  })

  it('saves nothing when there is no income', () => {
    const curve = buildSavingsCurve({ ...defaultProfile, monthlySalary: 0, annualBonus: 0 }, rules)
    expect(curve.points.every((pt) => pt.taxSaved === 0)).toBe(true)
    expect(curve.noMoreSavingsAt).toBe(0)
  })

  it('has a single point and no segments when there is no room left', () => {
    const curve = buildSavingsCurve(
      { ...defaultProfile, residency: 'foreigner', srsSoFar: 35_700 },
      rules,
    )
    expect(curve.maxContribution).toBe(0)
    expect(curve.points).toHaveLength(1)
    expect(curve.segments).toEqual([])
    expect(curve.noMoreSavingsAt).toBeNull()
  })

  describe('band edges just past a lever capacity (cent rounding must not skew rates)', () => {
    it('keeps saving at CI $38,000.10 until CI falls to the zero-rate band', () => {
      const curve = buildSavingsCurve(withCI(38_000.1), rules)
      expect(curve.noMoreSavingsAt).toBeCloseTo(18_000.1, 2)
      expect(curve.segments.slice(0, -1).every((s) => s.savingPerDollar > 0)).toBe(true)
      expect(curve.segments).toEqual([
        { from: 0, to: 8_000.1, savingPerDollar: 0.035 },
        { from: 8_000.1, to: 18_000.1, savingPerDollar: 0.02 },
        { from: 18_000.1, to: 31_300, savingPerDollar: 0 },
      ])
    })

    it('reports only true band rates at CI $88,001', () => {
      const slopes = buildSavingsCurve(withCI(88_001), rules).segments.map((s) => s.savingPerDollar)
      expect(slopes.every((s) => s === 0.115 || s === 0.07)).toBe(true)
    })

    it('keeps saving at CI $28,000.30 until its last cent of tax is gone', () => {
      // At $8,000 in, CI is $20,000.30 and the tax still rounds to $0.01; it reaches $0 at $8,000.30.
      const curve = buildSavingsCurve(withCI(28_000.3), rules)
      expect(curve.noMoreSavingsAt).toBeCloseTo(8_000.3, 2)
      expect(curve.segments).toEqual([
        { from: 0, to: 8_000.3, savingPerDollar: 0.02 },
        { from: 8_000.3, to: 31_300, savingPerDollar: 0 },
      ])
    })

    it('saves the last cent at CI $20,000.40, whose tax rounds up to $0.01', () => {
      const curve = buildSavingsCurve(withCI(20_000.4), rules)
      expect(curve.baselineNetTax).toBe(0.01)
      expect(curve.noMoreSavingsAt).toBeCloseTo(0.4, 2)
      expect(taxSavedAt(curve, 31_300)).toBe(0.01)
    })

    it('merges into one segment per band at CI $88,011', () => {
      const curve = buildSavingsCurve(withCI(88_011), rules)
      expect(curve.segments).toEqual([
        { from: 0, to: 8_011, savingPerDollar: 0.115 },
        { from: 8_011, to: 31_300, savingPerDollar: 0.07 },
      ])
    })
  })
})

describe('taxSavedAt', () => {
  const curve = buildSavingsCurve(withCI(100_000), rules)

  it('clamps contributions to [0, maxContribution]', () => {
    expect(taxSavedAt(curve, -500)).toBe(0)
    expect(taxSavedAt(curve, 1_000_000)).toBe(3_091)
  })

  it('interpolates between points', () => {
    expect(taxSavedAt(curve, 10_000)).toBe(1_150)
    expect(taxSavedAt(curve, 25_000)).toBe(2_650)
  })
})

describe('the curve agrees with calculateTax at every contribution', () => {
  const STEP = 3.7

  /** Rates a segment may report: 0, or a band rate (times the PIT rebate's proportional share). */
  function possibleSlopes(r: YearRules): number[] {
    const pit = r.personalIncomeTaxRebate
    const factors = pit ? [1, 1 - pit.rate] : [1]
    return [0, ...r.taxBrackets.flatMap((b) => factors.map((f) => b.rate * f))]
  }

  it.each<[string, TaxProfile, YearRules]>([
    ['CI $38,000.10, a band edge just past the CPF self capacity', withCI(38_000.1), rules],
    ['CI $28,000.10, the zero-rate edge just past it', withCI(28_000.1), rules],
    ['CI $28,000.30, whose last cent of tax outlasts the CPF self capacity', withCI(28_000.3), rules],
    ['CI $20,000.40, a single cent of tax', withCI(20_000.4), rules],
    ['CI $88,001', withCI(88_001), rules],
    ['CI $88,011', withCI(88_011), rules],
    ['CI $100,000', withCI(100_000), rules],
    ['CI $35,000 with a PIT rebate', withCI(35_000), withPitRebate],
    ['CI $100,000 with a $5,000 Parenthood Tax Rebate', ptrCase, rules],
    ['relief cap binding after $9,000', reliefCapCase, rules],
    [
      'PIT rebate and PTR, proportional regime',
      withCI(40_000, { parenthoodTaxRebateBalance: 100 }),
      withPitRebate,
    ],
    [
      'PIT rebate and PTR, capped regime',
      withCI(40_000, { parenthoodTaxRebateBalance: 300 }),
      withPitRebate,
    ],
    ['foreigner across bands', withCI(60_000, { residency: 'foreigner' }), rules],
  ])('%s', (_, p, r) => {
    const curve = buildSavingsCurve(p, r)
    expect(curve.maxContribution).toBeGreaterThan(0)

    // Savings are concave, so once merged the rates strictly fall; each is a real marginal rate.
    const slopes = curve.segments.map((s) => s.savingPerDollar)
    slopes.slice(1).forEach((s, i) => {
      expect(s, `rate of segment ${i + 1} vs ${i}`).toBeLessThan(slopes[i])
    })
    const allowed = possibleSlopes(r)
    for (const s of slopes) {
      expect(allowed.some((a) => Math.abs(a - s) <= 5e-5), `rate ${s} is no band rate`).toBe(true)
    }
    const flatFrom = curve.noMoreSavingsAt
    const flatNetTax = flatFrom === null ? null : calculateTax(p, r, flatFrom).netTax

    let previousNetTax = Infinity
    const steps = Math.ceil(curve.maxContribution / STEP)
    for (let i = 0; i <= steps; i++) {
      const x = Math.min(i * STEP, curve.maxContribution)
      const { netTax } = calculateTax(p, r, x)
      expect(netTax, `net tax rises at x=${x}`).toBeLessThanOrEqual(previousNetTax)
      previousNetTax = netTax
      const gap = Math.abs(taxSavedAt(curve, x) - (curve.baselineNetTax - netTax))
      expect(gap, `curve is off by ${gap} at x=${x}`).toBeLessThanOrEqual(0.01 + 1e-9)
      if (flatFrom !== null && x >= flatFrom) {
        expect(netTax, `net tax still falls at x=${x} after ${flatFrom}`).toBe(flatNetTax)
      }
    }
  })
})
