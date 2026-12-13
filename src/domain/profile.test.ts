import { describe, expect, it } from 'vitest'
import { DEFAULT_YEAR, getRules } from './rules'
import { defaultProfile, isInScope, ageAtEndOfIncomeYear } from './profile'

describe('defaultProfile', () => {
  it('starts blank: no salary, no bonus and no birth date', () => {
    expect(defaultProfile.monthlySalary).toBe(0)
    expect(defaultProfile.annualBonus).toBe(0)
    expect(defaultProfile.birthYear).toBeNull()
    expect(defaultProfile.birthMonth).toBeNull()
  })

  it('is deeply frozen, so reset() cannot hand out a shared object someone can change', () => {
    expect(() => {
      defaultProfile.monthlySalary = 1
    }).toThrow(TypeError)
    expect(() => {
      defaultProfile.spouse.claim = true
    }).toThrow(TypeError)
    expect(() => {
      defaultProfile.nsman.status = 'nsman'
    }).toThrow(TypeError)
    expect(() => {
      defaultProfile.children.push({ birthYear: 2020, eligible: true, disabled: false, qcrSharePct: 100 })
    }).toThrow(TypeError)
    expect(() => {
      defaultProfile.parents.push({ livingTogether: false, disabled: false, sharePct: 100 })
    }).toThrow(TypeError)
  })

  it('leaves the months employed blank (a full year) in the default year of assessment', () => {
    expect(defaultProfile.monthsEmployed).toBeNull()
    expect(defaultProfile.ya).toBe(DEFAULT_YEAR)
  })
})

describe('isInScope', () => {
  it('is out of scope only for non-resident foreigners', () => {
    expect(isInScope({ ...defaultProfile, residency: 'foreigner', isTaxResident: false })).toBe(false)
    expect(isInScope({ ...defaultProfile, residency: 'foreigner', isTaxResident: true })).toBe(true)
    expect(isInScope(defaultProfile)).toBe(true)
  })
})

describe('ageAtEndOfIncomeYear', () => {
  it('is income year minus birth year', () => {
    const p = { ...defaultProfile, birthYear: 1995, birthMonth: 1 }
    expect(ageAtEndOfIncomeYear(p, getRules(2027))).toBe(2026 - 1995)
    expect(ageAtEndOfIncomeYear(p, getRules(2026))).toBe(2025 - 1995)
  })

  it('is unknown when no birth year is entered', () => {
    expect(ageAtEndOfIncomeYear({ ...defaultProfile, birthYear: null }, getRules(2027))).toBeNull()
    expect(
      ageAtEndOfIncomeYear({ ...defaultProfile, birthYear: null, birthMonth: 6 }, getRules(2027)),
    ).toBeNull()
  })
})
