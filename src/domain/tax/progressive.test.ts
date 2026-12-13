import { describe, expect, it } from 'vitest'
import { getRules } from '../rules'
import { roundToCents } from '../money'
import { chargeableIncomeForTax, marginalRate, taxByBand, taxOnChargeableIncome } from './progressive'

const brackets = getRules(2027).taxBrackets

describe('taxOnChargeableIncome', () => {
  it.each([
    [0, 0],
    [20_000, 0],
    [30_000, 200],
    [70_000, 2650],
    [100_000, 5650],
    [234_100, 27_629],
    [1_000_000, 199_150],
    [1_200_000, 247_150],
    [92_100, 4741.5],
  ])('tax on %d is %d', (ci, tax) => {
    expect(taxOnChargeableIncome(ci, brackets)).toBe(tax)
  })

  it('returns 0 for negative chargeable income', () => {
    expect(taxOnChargeableIncome(-5000, brackets)).toBe(0)
  })

  it('rounds the exact gross tax once, to cents', () => {
    // 10_000.01 into the 2% band is 200.0002 exactly, so rounds down to 200
    expect(taxOnChargeableIncome(30_000.01, brackets)).toBe(200)
    // 0.5 into the 7% band above 70k is 2650.035 exactly, so rounds half-up to 2650.04
    expect(taxOnChargeableIncome(70_000.5, brackets)).toBe(2650.04)
  })
})

describe('marginalRate', () => {
  it.each([
    [0, 0],
    [-1, 0],
    [20_000, 0],
    [20_000.01, 0.02],
    [80_000, 0.07],
    [80_001, 0.115],
    [2_000_000, 0.24],
  ])('marginal rate at %d is %d', (ci, rate) => {
    expect(marginalRate(ci, brackets)).toBe(rate)
  })
})

describe('chargeableIncomeForTax', () => {
  it.each([
    [0, 20_000],
    [200, 30_000],
    [5650, 100_000],
    [27_629, 234_100],
    [247_150, 1_200_000],
  ])('tax %d allows chargeable income %d', (tax, ci) => {
    expect(chargeableIncomeForTax(tax, brackets)).toBe(ci)
  })

  it('inverts inside a band', () => {
    // 400 = 200 (to 30k) + 200 at 3.5% => 30k + 200 / 0.035
    expect(chargeableIncomeForTax(400, brackets)).toBeCloseTo(30_000 + 200 / 0.035, 6)
    expect(chargeableIncomeForTax(400 / 1.2, brackets)).toBeCloseTo(33_809.52, 2)
  })

  it('extrapolates on the open top band', () => {
    expect(chargeableIncomeForTax(247_150 + 2400, brackets)).toBeCloseTo(1_210_000, 6)
  })

  it('returns 0 for negative tax', () => {
    expect(chargeableIncomeForTax(-1, brackets)).toBe(0)
  })

  it('is the inverse of taxOnChargeableIncome across the range', () => {
    for (const ci of [20_000, 25_000, 33_333, 64_000, 92_100, 150_000, 310_000, 750_000, 1_500_000]) {
      const tax = taxOnChargeableIncome(ci, brackets)
      const back = chargeableIncomeForTax(tax, brackets)
      // rounding the tax to cents loses at most half a cent / rate of income
      expect(Math.abs(taxOnChargeableIncome(back, brackets) - tax)).toBeLessThanOrEqual(0.01)
      expect(back).toBeGreaterThanOrEqual(ci - 0.01 / 0.035)
    }
  })
})

describe('taxByBand', () => {
  const sumOf = (ci: number) =>
    roundToCents(taxByBand(ci, brackets).reduce((sum, band) => sum + band.tax, 0))

  it('splits CI $94,600 into the bands it reaches, the 0% band included', () => {
    expect(taxByBand(94_600, brackets)).toEqual([
      { from: 0, to: 20_000, rate: 0, tax: 0 },
      { from: 20_000, to: 30_000, rate: 0.02, tax: 200 },
      { from: 30_000, to: 40_000, rate: 0.035, tax: 350 },
      { from: 40_000, to: 80_000, rate: 0.07, tax: 2_800 },
      { from: 80_000, to: 94_600, rate: 0.115, tax: 1_679 },
    ])
    expect(sumOf(94_600)).toBe(taxOnChargeableIncome(94_600, brackets))
  })

  it('has no bands with no chargeable income', () => {
    expect(taxByBand(0, brackets)).toEqual([])
    expect(taxByBand(-5_000, brackets)).toEqual([])
  })

  it('stops inside the 0% band', () => {
    expect(taxByBand(15_000, brackets)).toEqual([{ from: 0, to: 15_000, rate: 0, tax: 0 }])
  })

  it('ends exactly on a band edge without an empty band after it', () => {
    expect(taxByBand(30_000, brackets).at(-1)).toEqual({ from: 20_000, to: 30_000, rate: 0.02, tax: 200 })
  })

  it('runs into the open top band', () => {
    expect(taxByBand(1_200_000, brackets).at(-1)).toEqual({
      from: 1_000_000,
      to: 1_200_000,
      rate: 0.24,
      tax: 48_000,
    })
  })

  it('rounds each band to cents', () => {
    // 0.50 into the 7% band above 40k is 0.035 of tax, half-up to 0.04
    expect(taxByBand(40_000.5, brackets).at(-1)?.tax).toBe(0.04)
  })

  it('adds up to the total tax for every whole-dollar CI sampled', () => {
    for (let ci = 20_001; ci <= 1_200_000; ci += 997) {
      expect(sumOf(ci), `CI ${ci}`).toBe(taxOnChargeableIncome(ci, brackets))
    }
  })

  it('adds up to the total tax with cents in the CI', () => {
    for (const ci of [20_000.01, 30_000.5, 40_000.25, 80_000.99, 92_100.37, 1_000_000.01]) {
      expect(sumOf(ci), `CI ${ci}`).toBe(taxOnChargeableIncome(ci, brackets))
    }
  })

  it('does not lose a cent to float noise in the slice (CI 120,000.90)', () => {
    // 120_000.90 - 120_000 is 0.8999999999941792 in floats, so 15% of it is just under 0.135.
    // Snapping the slice to cents first keeps the half-up 0.14.
    expect(taxByBand(120_000.9, brackets).at(-1)).toEqual({
      from: 120_000,
      to: 120_000.9,
      rate: 0.15,
      tax: 0.14,
    })
    expect(sumOf(120_000.9)).toBe(taxOnChargeableIncome(120_000.9, brackets))
  })
})
