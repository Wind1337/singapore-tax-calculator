import { describe, expect, it } from 'vitest'
import { getRules } from '../rules'
import { employeeCpfRate, estimateEmployeeCpf, maxEmployeeCpf } from './contributions'

const cpf2026 = getRules(2026).cpf
const cpf2027 = getRules(2027).cpf
const incomeYear2026 = getRules(2026).incomeYear
const incomeYear2027 = getRules(2027).incomeYear

const bornJune1990 = { birthYear: 1990, birthMonth: 6 }

describe('employeeCpfRate', () => {
  it('keeps the lower-age rate in the 55th-birthday month', () => {
    expect(employeeCpfRate(cpf2027, { year: 1971, month: 3 }, 2026, 3)).toBe(0.2)
  })

  it('switches band from the month after the 55th-birthday month', () => {
    expect(employeeCpfRate(cpf2027, { year: 1971, month: 3 }, 2026, 4)).toBe(0.18)
  })

  it('uses the over-70 rate once the 70th-birthday month has passed', () => {
    expect(employeeCpfRate(cpf2027, { year: 1956, month: 1 }, 2026, 6)).toBe(0.05)
  })

  it('uses the youngest band when the birth date is unknown', () => {
    expect(employeeCpfRate(cpf2027, null, 2026, 6)).toBe(0.2)
  })
})

describe('maxEmployeeCpf', () => {
  it('is the highest employee rate on the pay, up to the annual wage ceiling', () => {
    expect(maxEmployeeCpf(60_000, cpf2027)).toBe(12_000)
    expect(maxEmployeeCpf(102_000, cpf2027)).toBe(20_400)
    expect(maxEmployeeCpf(500_000, cpf2027)).toBe(20_400)
  })

  it('is in whole dollars, as contributions are', () => {
    // 20% of $73,476 is $14,695.20.
    expect(maxEmployeeCpf(73_476, cpf2027)).toBe(14_695)
  })
})

describe('estimateEmployeeCpf', () => {
  describe('YA2026 rules (OW ceiling 7,400)', () => {
    it('caps the bonus at the AW ceiling left after ordinary wages', () => {
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 5_500, monthsEmployed: 12, annualBonus: 40_000, ...bornJune1990 },
          cpf2026,
          incomeYear2026,
        ),
      ).toEqual({ ordinary: 13_200, additional: 7_200, total: 20_400 })
    })

    it('caps the monthly salary at the OW ceiling and charges the whole bonus when under the AW ceiling', () => {
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 7_600, monthsEmployed: 12, annualBonus: 13_000, ...bornJune1990 },
          cpf2026,
          incomeYear2026,
        ).total,
      ).toBe(20_360)
    })

    it('counts only the months employed', () => {
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 7_500, monthsEmployed: 11, annualBonus: 45_000, ...bornJune1990 },
          cpf2026,
          incomeYear2026,
        ),
      ).toEqual({ ordinary: 16_280, additional: 4_120, total: 20_400 })
    })
  })

  describe('YA2027 rules (OW ceiling 8,000)', () => {
    it('applies the OW and AW ceilings', () => {
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 8_000, monthsEmployed: 12, annualBonus: 20_000, ...bornJune1990 },
          cpf2027,
          incomeYear2027,
        ),
      ).toEqual({ ordinary: 19_200, additional: 1_200, total: 20_400 })
    })

    it('rounds each month down to the whole dollar', () => {
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 6_123, monthsEmployed: 12, annualBonus: 0, ...bornJune1990 },
          cpf2027,
          incomeYear2027,
        ).ordinary,
      ).toBe(14_688)
    })
  })

  describe('age bands', () => {
    const turns55InMarch2026 = { birthYear: 1971, birthMonth: 3 }

    it('changes the rate from the month after the 55th birthday', () => {
      // Jan–Mar at 20% (3 × 1,000) + Apr–Dec at 18% (9 × 900)
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 5_000, monthsEmployed: 12, annualBonus: 0, ...turns55InMarch2026 },
          cpf2027,
          incomeYear2027,
        ).total,
      ).toBe(11_100)
    })

    it('charges the bonus at the rate of the last month employed', () => {
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 5_000, monthsEmployed: 12, annualBonus: 10_000, ...turns55InMarch2026 },
          cpf2027,
          incomeYear2027,
        ).additional,
      ).toBe(1_800)
    })
  })

  describe('months employed not entered', () => {
    it('estimates a full year, exactly as for twelve months', () => {
      const input = { monthlySalary: 7_500, annualBonus: 45_000, ...bornJune1990 }
      const blank = estimateEmployeeCpf({ ...input, monthsEmployed: null }, cpf2027, incomeYear2027)
      expect(blank).toEqual(estimateEmployeeCpf({ ...input, monthsEmployed: 12 }, cpf2027, incomeYear2027))
      expect(blank.ordinary).toBeGreaterThan(0)
    })
  })

  describe('unknown birth date', () => {
    it('uses the youngest band for every month and the bonus when no birth year is entered', () => {
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 5_000, monthsEmployed: 12, annualBonus: 10_000, birthYear: null, birthMonth: null },
          cpf2027,
          incomeYear2027,
        ),
      ).toEqual({ ordinary: 12_000, additional: 2_000, total: 14_000 })
    })

    it('ignores a birth month entered without a birth year', () => {
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 5_000, monthsEmployed: 12, annualBonus: 0, birthYear: null, birthMonth: 3 },
          cpf2027,
          incomeYear2027,
        ).total,
      ).toBe(12_000)
    })

    it('takes a missing birth month as December, the youngest band the birth year allows', () => {
      // Turns 55 in 2026: with a December birthday the 55-60 rate would start only in 2027.
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 5_000, monthsEmployed: 12, annualBonus: 0, birthYear: 1971, birthMonth: null },
          cpf2027,
          incomeYear2027,
        ).total,
      ).toBe(12_000)
    })

    it('still uses the band of an older person whose birth month is missing', () => {
      // Turned 65 in 2025, so 7.5% throughout 2026 whatever the month.
      expect(
        estimateEmployeeCpf(
          { monthlySalary: 5_000, monthsEmployed: 12, annualBonus: 0, birthYear: 1960, birthMonth: null },
          cpf2027,
          incomeYear2027,
        ).total,
      ).toBe(4_500)
    })
  })

  it('is all zeros with no salary and no bonus', () => {
    expect(
      estimateEmployeeCpf(
        { monthlySalary: 0, monthsEmployed: 12, annualBonus: 0, ...bornJune1990 },
        cpf2027,
        incomeYear2027,
      ),
    ).toEqual({ ordinary: 0, additional: 0, total: 0 })
  })

  it('rounds salary and bonus down together in the month the bonus is paid', () => {
    // CPF's table, note 4: add up the shares on both, then round. 20% of $5,003 is $1,000.60, so the
    // last month is $2,001.20 rounded down to $2,001, not $1,000 twice.
    expect(
      estimateEmployeeCpf(
        { monthlySalary: 5_003, monthsEmployed: 12, annualBonus: 5_003, ...bornJune1990 },
        cpf2027,
        incomeYear2027,
      ),
    ).toEqual({ ordinary: 12_000, additional: 1_001, total: 13_001 })
  })

  it('does not lose a dollar to float noise when the exact share is a whole dollar', () => {
    // Born 1963-06: aged 60–65 throughout 2026, so 12.5%. AW ceiling = 102,000 − 11 × 1,367.20 = 86,960.80,
    // and 12.5% of the last month's 88,328 is 11,041 exactly, but summing the 11 months in floats lands just
    // below it.
    expect(
      estimateEmployeeCpf(
        { monthlySalary: 1_367.2, monthsEmployed: 11, annualBonus: 100_000, birthYear: 1963, birthMonth: 6 },
        cpf2027,
        incomeYear2027,
      ),
    ).toEqual({ ordinary: 1_870, additional: 10_871, total: 12_741 })
  })
})
