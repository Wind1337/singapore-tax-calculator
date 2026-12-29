import { describe, expect, it } from 'vitest'
import { getRules } from '../rules'
import { employeeCpfRate, estimateEmployeeCpf, maxEmployeeCpf } from './contributions'
import type { EmployeeCpfInput } from './contributions'

const cpf2027 = getRules(2027).cpf

/** The estimate for a full year on $5,000 a month and no bonus, born June 1990, but for `input`. */
function estimate(input: Partial<EmployeeCpfInput>, ya: 2026 | 2027 = 2027) {
  const base = { monthlySalary: 5_000, monthsEmployed: 12, annualBonus: 0, birthYear: 1990, birthMonth: 6 }
  const { cpf, incomeYear } = getRules(ya)
  return estimateEmployeeCpf({ ...base, ...input }, cpf, incomeYear)
}

describe('employeeCpfRate', () => {
  it('uses the over-70 rate once the 70th-birthday month has passed', () => {
    expect(employeeCpfRate(cpf2027, { year: 1956, month: 1 }, 2026, 1)).toBe(0.075)
    expect(employeeCpfRate(cpf2027, { year: 1956, month: 1 }, 2026, 2)).toBe(0.05)
  })
})

describe('maxEmployeeCpf', () => {
  it('is the highest employee rate on the pay, up to the annual wage ceiling, in whole dollars', () => {
    expect(maxEmployeeCpf(60_000, cpf2027)).toBe(12_000)
    expect(maxEmployeeCpf(102_000, cpf2027)).toBe(20_400)
    expect(maxEmployeeCpf(500_000, cpf2027)).toBe(20_400)
    // 20% of $73,476 is $14,695.20.
    expect(maxEmployeeCpf(73_476, cpf2027)).toBe(14_695)
  })

  it("uses the taxpayer's January rate when birth year is known, and falls back to the table max otherwise", () => {
    // Born 1964: aged 60–65 throughout 2026 (12.5% employee rate).
    expect(maxEmployeeCpf(60_000, cpf2027, { birthYear: 1964, birthMonth: 6, incomeYear: 2026 })).toBe(7_500)
    // Born March 1971: still 54 in January 2026 (20% until March, 18% after), so cap keeps 20%.
    expect(maxEmployeeCpf(60_000, cpf2027, { birthYear: 1971, birthMonth: 3, incomeYear: 2026 })).toBe(12_000)
    // Unknown birth year uses the highest table rate.
    expect(maxEmployeeCpf(60_000, cpf2027, { birthYear: null, birthMonth: null, incomeYear: 2026 })).toBe(12_000)
  })
})

describe('estimateEmployeeCpf', () => {
  it.each<[string, 2026 | 2027, Partial<EmployeeCpfInput>, number, number]>([
    ['caps the bonus at the AW ceiling left', 2026, { monthlySalary: 5_500, annualBonus: 40_000 }, 13_200, 7_200],
    ['caps the salary, and takes a whole bonus', 2026, { monthlySalary: 7_600, annualBonus: 13_000 }, 17_760, 2_600],
    ['counts the months employed', 2026, { monthlySalary: 7_500, monthsEmployed: 11, annualBonus: 45_000 }, 16_280, 4_120],
    ['applies the 2026 ceilings', 2027, { monthlySalary: 8_000, annualBonus: 20_000 }, 19_200, 1_200],
    ['takes blank months as a full year', 2027, { monthlySalary: 8_000, monthsEmployed: null, annualBonus: 20_000 }, 19_200, 1_200],
    ['rounds each month down to the dollar', 2027, { monthlySalary: 6_123 }, 14_688, 0],
    ['is zero with no pay', 2027, { monthlySalary: 0 }, 0, 0],
    // Turns 55 in March: 3 × $1,000 at 20%, then 9 × $900 at 18%, and the bonus at the last month's rate.
    ['changes rate the month after a birthday', 2027, { annualBonus: 10_000, birthYear: 1971, birthMonth: 3 }, 11_100, 1_800],
    ['uses the youngest band with no birth year', 2027, { annualBonus: 10_000, birthYear: null, birthMonth: null }, 12_000, 2_000],
    ['ignores a month with no year', 2027, { birthYear: null, birthMonth: 3 }, 12_000, 0],
    // Turns 55 in 2026: with a December birthday the 55-60 rate would start only in 2027.
    ['takes a missing birth month as December', 2027, { birthYear: 1971, birthMonth: null }, 12_000, 0],
    // Turned 65 in 2025, so 7.5% throughout 2026 whatever the month.
    ['still goes by an older birth year', 2027, { birthYear: 1960, birthMonth: null }, 4_500, 0],
    // CPF's table, note 4: add up the shares on both, then round. 20% of $5,003 is $1,000.60, so the
    // last month is $2,001.20 rounded down to $2,001, not $1,000 twice.
    ['rounds salary and bonus together', 2027, { monthlySalary: 5_003, annualBonus: 5_003 }, 12_000, 1_001],
    // Aged 60-65 throughout, so 12.5%. AW ceiling = 102,000 − 11 × 1,367.20 = 86,960.80, and 12.5% of the
    // last month's 88,328 is 11,041 exactly, but summing the 11 months in floats lands just below it.
    [
      'loses no dollar to float noise',
      2027,
      { monthlySalary: 1_367.2, monthsEmployed: 11, annualBonus: 100_000, birthYear: 1963, birthMonth: 6 },
      1_870,
      10_871,
    ],
  ])('%s', (_, ya, input, ordinary, additional) => {
    expect(estimate(input, ya)).toEqual({ ordinary, additional, total: ordinary + additional })
  })
})
