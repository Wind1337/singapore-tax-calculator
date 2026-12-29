import { describe, expect, it } from 'vitest'
import { parenthoodRebateAmount, pitRebateAmount } from './rebates'

describe('pitRebateAmount', () => {
  it('caps the rebate', () => {
    expect(pitRebateAmount(5029, { rate: 0.6, cap: 200 })).toBe(200)
  })

  it('uses the rate when below the cap', () => {
    expect(pitRebateAmount(100, { rate: 0.6, cap: 200 })).toBe(60)
  })

  it('is 0 when the year has no rebate', () => {
    expect(pitRebateAmount(5029, null)).toBe(0)
  })

  it('rounds to cents half-up', () => {
    expect(pitRebateAmount(0.025, { rate: 0.6, cap: 200 })).toBe(0.02)
    expect(pitRebateAmount(100.0083, { rate: 0.5, cap: 200 })).toBe(50)
  })

  it('is 0 for no tax', () => {
    expect(pitRebateAmount(0, { rate: 0.6, cap: 200 })).toBe(0)
  })
})

describe('parenthoodRebateAmount', () => {
  it('uses the whole balance when tax exceeds it', () => {
    expect(parenthoodRebateAmount(5029, 3000)).toBe(3000)
  })

  it('is limited to the tax payable', () => {
    expect(parenthoodRebateAmount(5029, 10_000)).toBe(5029)
  })

  it('is 0 when there is no tax', () => {
    expect(parenthoodRebateAmount(0, 5000)).toBe(0)
  })

  it('is never negative', () => {
    expect(parenthoodRebateAmount(-10, 5000)).toBe(0)
    expect(parenthoodRebateAmount(5000, -10)).toBe(0)
  })

  it('rounds fractional balances to cents half-up', () => {
    expect(parenthoodRebateAmount(5029, 100.005)).toBe(100.01)
  })
})
