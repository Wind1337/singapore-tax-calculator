import { describe, expect, it } from 'vitest'
import { formatCentsPerDollar, formatPercent, formatSGD, formatSGDAuto } from './format'

describe('formatSGD', () => {
  it('formats whole dollars with a $ sign and thousands separators', () => {
    expect(formatSGD(5029)).toBe('$5,029')
    expect(formatSGD(0)).toBe('$0')
    expect(formatSGD(1_250_000)).toBe('$1,250,000')
  })

  it('rounds to whole dollars unless cents are requested', () => {
    expect(formatSGD(4741.5)).toBe('$4,742')
    expect(formatSGD(4741.4)).toBe('$4,741')
  })

  it('shows two decimals with the cents option', () => {
    expect(formatSGD(4741.5, { cents: true })).toBe('$4,741.50')
    expect(formatSGD(0, { cents: true })).toBe('$0.00')
  })
})

describe('formatSGDAuto', () => {
  it('shows whole dollars when there are no cents', () => {
    expect(formatSGDAuto(14_600)).toBe('$14,600')
    expect(formatSGDAuto(0)).toBe('$0')
  })

  it('shows cents when the amount has any', () => {
    expect(formatSGDAuto(1000.5)).toBe('$1,000.50')
    expect(formatSGDAuto(0.01)).toBe('$0.01')
  })

  it('ignores float noise below a cent', () => {
    expect(formatSGDAuto(120_000.9 - 120_000)).toBe('$0.90')
    expect(formatSGDAuto(14_600.000000000002)).toBe('$14,600')
  })
})

describe('formatPercent', () => {
  it('formats a rate as a percentage with at most one decimal', () => {
    expect(formatPercent(0.115)).toBe('11.5%')
    expect(formatPercent(0.07)).toBe('7%')
    expect(formatPercent(0.043)).toBe('4.3%')
    expect(formatPercent(0)).toBe('0%')
  })

  it('rounds half-up despite float noise in the scaling', () => {
    expect(0.2875 * 100).toBeLessThan(28.75) // the noise this guards against
    expect(formatPercent(0.2875)).toBe('28.8%')
  })
})

describe('formatCentsPerDollar', () => {
  it('formats a rate as cents saved per dollar', () => {
    expect(formatCentsPerDollar(0.115)).toBe('11.5¢')
    expect(formatCentsPerDollar(0.07)).toBe('7¢')
    expect(formatCentsPerDollar(0.108)).toBe('10.8¢')
    expect(formatCentsPerDollar(0)).toBe('0¢')
  })

  it('rounds half-up despite float noise in the scaling', () => {
    expect(formatCentsPerDollar(0.2875)).toBe('28.8¢')
  })
})
