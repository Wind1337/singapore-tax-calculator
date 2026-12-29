import { describe, expect, it } from 'vitest'
import { getRules } from '../rules'
import { disabilityExtra, earnedIncomeRelief } from './earned-income'

const rules = getRules(2027)

describe('earnedIncomeRelief', () => {
  it.each([
    [54, 50_000, 1_000],
    [55, 50_000, 6_000],
    [59, 50_000, 6_000],
    [60, 50_000, 8_000],
    // Never more than the earned income.
    [62, 5_000, 5_000],
    [30, 0, 0],
    // An age that is not known (or negative after switching to an earlier YA) counts as the youngest band.
    [null, 50_000, 1_000],
    [null, 600, 600],
    [-1, 50_000, 1_000],
  ])('at age %s with $%i earned is $%i', (age, earned, relief) => {
    expect(earnedIncomeRelief(age, earned, rules)).toBe(relief)
  })
})

describe('disabilityExtra', () => {
  // IRAS: $4,000, $10,000 and $12,000 with a disability, against $1,000, $6,000 and $8,000.
  it.each([
    [null, 3_000],
    [-1, 3_000],
    [54, 3_000],
    [55, 4_000],
    [60, 4_000],
  ])('at age %s is $%i', (age, extra) => {
    expect(disabilityExtra(age, rules)).toBe(extra)
  })
})
