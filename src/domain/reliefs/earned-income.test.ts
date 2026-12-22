import { describe, expect, it } from 'vitest'
import { getRules } from '../rules'
import { disabilityExtra, earnedIncomeRelief } from './earned-income'

const rules = getRules(2027)

describe('earnedIncomeRelief', () => {
  it('gives the below-55 amount', () => {
    expect(earnedIncomeRelief(30, 50_000, rules)).toBe(1_000)
  })

  it('gives the 55-59 amount', () => {
    expect(earnedIncomeRelief(57, 50_000, rules)).toBe(6_000)
  })

  it('gives the 60-and-above amount', () => {
    expect(earnedIncomeRelief(62, 50_000, rules)).toBe(8_000)
  })

  it('is capped at earned income', () => {
    expect(earnedIncomeRelief(62, 5_000, rules)).toBe(5_000)
  })

  it('switches band on the boundary age', () => {
    expect(earnedIncomeRelief(54, 50_000, rules)).toBe(1_000)
    expect(earnedIncomeRelief(55, 50_000, rules)).toBe(6_000)
    expect(earnedIncomeRelief(60, 50_000, rules)).toBe(8_000)
  })

  it('is zero with no earned income', () => {
    expect(earnedIncomeRelief(30, 0, rules)).toBe(0)
  })

  it('gives the youngest band when the age is unknown', () => {
    expect(earnedIncomeRelief(null, 50_000, rules)).toBe(1_000)
    expect(earnedIncomeRelief(null, 600, rules)).toBe(600)
  })
})

describe('disabilityExtra', () => {
  // IRAS: $4,000, $10,000 and $12,000 with a disability, against $1,000, $6,000 and $8,000.
  it.each([
    [null, 3_000],
    [54, 3_000],
    [55, 4_000],
    [60, 4_000],
  ])('at age %s is $%i', (age, extra) => {
    expect(disabilityExtra(age, getRules(2027))).toBe(extra)
  })
})
