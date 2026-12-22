import { describe, expect, it } from 'vitest'
import {
  LATEST_YEAR,
  SUPPORTED_YEARS,
  getRules,
  isSupportedYear,
  offeredYears,
  taxRulesDiffer,
  yearFor,
} from './index'
import type { YearRules } from './types'

describe('rules registry', () => {
  it('supports YA2026 to YA2028, the latest being 2028', () => {
    expect(SUPPORTED_YEARS).toEqual([2026, 2027, 2028])
    expect(LATEST_YEAR).toBe(2028)
  })

  it('narrows supported years only', () => {
    expect(isSupportedYear(2026)).toBe(true)
    expect(isSupportedYear(2027)).toBe(true)
    expect(isSupportedYear(2028)).toBe(true)
    expect(isSupportedYear(2025)).toBe(false)
    expect(isSupportedYear(2030)).toBe(false)
  })
})

describe.each(SUPPORTED_YEARS)('YA%i rules', (ya) => {
  const rules = getRules(ya)

  it('is labelled with its own year', () => {
    expect(rules.ya).toBe(ya)
    expect(rules.incomeYear).toBe(ya - 1)
  })

  it('closes for top-ups at the end of the income year, and for filing on 18 April after it', () => {
    expect(rules.contributionDeadline).toBe(`${ya - 1}-12-31`)
    expect(rules.filingDeadline).toBe(`${ya}-04-18`)
  })

  it('carries figures over only from the year before, and only while its tax rules are the same', () => {
    if (rules.carriedOver === null) return
    expect(rules.carriedOver.from).toBe(ya - 1)
    expect(taxRulesDiffer(rules, getRules(rules.carriedOver.from))).toBe(false)
  })

  it('has 13 ascending resident brackets ending open', () => {
    const { taxBrackets } = rules
    expect(taxBrackets).toHaveLength(13)
    const bounded = taxBrackets.slice(0, -1).map((b) => b.upTo as number)
    expect(bounded.every((n) => typeof n === 'number')).toBe(true)
    expect([...bounded].sort((a, b) => a - b)).toEqual(bounded)
    expect(taxBrackets.at(-1)?.upTo).toBeNull()
  })

  it('reproduces the published cumulative tax at each band ceiling', () => {
    const published = [0, 200, 550, 3350, 7950, 13950, 21150, 28750, 36550, 44550, 84150, 199150]
    let lower = 0
    let cumulative = 0
    const computed = rules.taxBrackets.slice(0, -1).map((b) => {
      cumulative += ((b.upTo as number) - lower) * b.rate
      lower = b.upTo as number
      return Math.round(cumulative)
    })
    expect(computed).toEqual(published)
    expect(rules.taxBrackets.map((b) => b.rate).at(-1)).toBe(0.24)
  })

  it('stores WMCR percentages for older children as fractions', () => {
    expect(rules.wmcr.rateByOrder).toEqual([0.15, 0.2, 0.25])
    expect(rules.wmcr.fixedByOrder).toEqual([8000, 10000, 12000])
  })

  it('has no personal income tax rebate', () => {
    expect(rules.personalIncomeTaxRebate).toBeNull()
  })

  it('has ascending age bands starting at age 0', () => {
    const ages = rules.earnedIncomeRelief.map((b) => b.minAge)
    expect(ages[0]).toBe(0)
    expect([...ages].sort((a, b) => a - b)).toEqual(ages)
    const cpfAges = rules.cpf.employeeRates.map((b) => b.aboveAge)
    expect(cpfAges).toEqual([0, 55, 60, 65, 70])
  })
})

describe('YA2028 specifics', () => {
  const rules = getRules(2028)

  it('uses the 2027 CPF ceiling and rates', () => {
    expect(rules.cpf.owCeilingMonthly).toBe(8000)
    expect(rules.cpf.employeeRates.map((b) => b.rate)).toEqual([0.2, 0.19, 0.13, 0.075, 0.05])
  })

  it('has the 2027 full retirement sum', () => {
    expect(rules.cpfTopUp.fullRetirementSum).toBe(228200)
  })
})

describe('YA2027 specifics', () => {
  const rules = getRules(2027)

  it('uses the 2026 CPF ceiling and rates', () => {
    expect(rules.cpf.owCeilingMonthly).toBe(8000)
    expect(rules.cpf.employeeRates.map((b) => b.rate)).toEqual([0.2, 0.18, 0.125, 0.075, 0.05])
  })

  it('has the 2026 full retirement sum', () => {
    expect(rules.cpfTopUp.fullRetirementSum).toBe(220400)
  })
})

describe('YA2026 specifics', () => {
  const rules = getRules(2026)

  it('uses the 2025 CPF ceiling and rates', () => {
    expect(rules.cpf.owCeilingMonthly).toBe(7400)
    expect(rules.cpf.employeeRates.map((b) => b.rate)).toEqual([0.2, 0.17, 0.115, 0.075, 0.05])
  })

  it('has the 2025 full retirement sum', () => {
    expect(rules.cpfTopUp.fullRetirementSum).toBe(213000)
  })
})

describe('rules shared by every year', () => {
  const normalise = (r: YearRules): YearRules => ({
    ...r,
    ya: 2026,
    incomeYear: 0,
    contributionDeadline: '',
    filingDeadline: '',
    rulesCheckedOn: '',
    carriedOver: null,
    cpf: { ...r.cpf, owCeilingMonthly: 0, employeeRates: [] },
    cpfTopUp: { ...r.cpfTopUp, fullRetirementSum: 0 },
  })

  it.each([2027, 2028] as const)(
    'YA%i differs from YA2026 only in year, dates, carried-over mark, CPF ceiling and rates, and full retirement sum',
    (ya) => {
      expect(normalise(getRules(ya))).toEqual(normalise(getRules(2026)))
    },
  )

  describe.each(SUPPORTED_YEARS)('YA%i pinned values', (ya) => {
    const rules = getRules(ya)

    it('pins caps and relief amounts', () => {
      expect(rules.reliefCap).toBe(80000)
      expect(rules.taxResidentMinDays).toBe(183)
      expect(rules.donationMultiplier).toBe(2.5)
      expect(rules.donationCarryForwardYears).toBe(5)
      expect(rules.srs).toEqual({ capCitizenPr: 15300, capForeigner: 35700 })
      expect(rules.cpfTopUp.selfCap).toBe(8000)
      expect(rules.cpfTopUp.familyCap).toBe(8000)
      expect(rules.cpfTopUp.retirementAccountFromAge).toBe(55)
      expect(rules.spouseRelief).toEqual({ normal: 2000, disabled: 5500 })
      expect(rules.parentRelief).toMatchObject({
        livingTogether: 9000,
        notLivingTogether: 5500,
        disabledLivingTogether: 14000,
        disabledNotLivingTogether: 10000,
        minAge: 55,
        minSupportIfNotLivingTogether: 2000,
      })
      expect(rules.childRelief.qualifyingUnderAge).toBe(16)
      expect(rules.grandparentCaregiverChildMaxAge).toBe(12)
      expect(rules.nsmanRelief).toEqual({
        nsman: { inactive: 1500, active: 3000 },
        keyAppointment: { inactive: 3500, active: 5000 },
        wife: 750,
        parent: 750,
      })
      expect(rules.earnedIncomeRelief.map((b) => b.amount)).toEqual([1000, 6000, 8000])
      expect(rules.earnedIncomeRelief.map((b) => b.disabledAmount)).toEqual([4000, 10000, 12000])
    })

    it('pins the retirement trade-off facts, with the SRS retirement age set by first contribution date', () => {
      expect(rules.retirementFacts).toEqual({
        cpfInterestFloorPct: 4,
        cpfInterestFloorUntil: '2027-12-31',
        srsRetirementAgeSchedule: [
          { firstContributionFrom: null, age: 62 },
          { firstContributionFrom: '2022-07-01', age: 63 },
          { firstContributionFrom: '2026-07-01', age: 64 },
        ],
        srsEarlyPenaltyPct: 5,
        srsTaxablePct: 50,
        srsWithdrawalYears: 10,
        srsTaxFreeWithdrawalPerYear: 40000,
      })
    })
  })
})

describe('rules immutability', () => {
  it.each(SUPPORTED_YEARS)('YA%i rules cannot be mutated', (ya) => {
    const rules = getRules(ya)
    expect(() => {
      rules.reliefCap = 1
    }).toThrow(TypeError)
    expect(() => {
      rules.taxBrackets[0].rate = 1
    }).toThrow(TypeError)
    expect(() => {
      rules.taxBrackets.push({ upTo: null, rate: 1 })
    }).toThrow(TypeError)
    expect(() => {
      rules.cpf.employeeRates[0].rate = 1
    }).toThrow(TypeError)
    expect(() => {
      rules.wmcr.rateByOrder[0] = 1
    }).toThrow(TypeError)
    expect(rules.reliefCap).toBe(80000)
  })
})

describe('taxRulesDiffer', () => {
  const r = getRules(2027)

  it('finds no tax difference between the years so far', () => {
    expect(taxRulesDiffer(getRules(2026), getRules(2027))).toBe(false)
    expect(taxRulesDiffer(getRules(2027), getRules(2026))).toBe(false)
    expect(taxRulesDiffer(getRules(2027), getRules(2028))).toBe(false)
  })

  it('treats a year as the same as itself', () => {
    expect(taxRulesDiffer(r, r)).toBe(false)
  })

  it('compares the rules by value, not by identity', () => {
    expect(taxRulesDiffer(r, structuredClone(r))).toBe(false)
  })

  it.each<[string, YearRules]>([
    [
      'one bracket rate',
      { ...r, taxBrackets: r.taxBrackets.map((b, i) => (i === 1 ? { ...b, rate: 0.025 } : b)) },
    ],
    [
      'one bracket ceiling',
      { ...r, taxBrackets: r.taxBrackets.map((b, i) => (i === 0 ? { ...b, upTo: 22_000 } : b)) },
    ],
    ['an extra bracket', { ...r, taxBrackets: [...r.taxBrackets, { upTo: null, rate: 0.25 }] }],
    ['the PIT rebate', { ...r, personalIncomeTaxRebate: { rate: 0.6, cap: 200 } }],
    ['the relief cap', { ...r, reliefCap: 90_000 }],
    ['the donation multiplier', { ...r, donationMultiplier: 3 }],
    ['the dependant income limit', { ...r, dependantIncomeLimit: 9_000 }],
    [
      'Earned Income Relief',
      { ...r, earnedIncomeRelief: r.earnedIncomeRelief.map((b) => ({ ...b, amount: b.amount + 1 })) },
    ],
    ['Spouse Relief', { ...r, spouseRelief: { ...r.spouseRelief, normal: 2_500 } }],
    ['Qualifying Child Relief', { ...r, childRelief: { ...r.childRelief, qcr: 4_500 } }],
    ['WMCR', { ...r, wmcr: { ...r.wmcr, fixedForBornFromYear: 2025 } }],
    ['Parent Relief', { ...r, parentRelief: { ...r.parentRelief, livingTogether: 9_500 } }],
    ['Grandparent Caregiver Relief', { ...r, grandparentCaregiverRelief: 3_500 }],
    ["the grandparent caregiver child's age", { ...r, grandparentCaregiverChildMaxAge: 13 }],
    ['NSman Relief', { ...r, nsmanRelief: { ...r.nsmanRelief, wife: 1_000 } }],
    ['the SRS cap', { ...r, srs: { ...r.srs, capCitizenPr: 16_000 } }],
    ['the CPF top-up cap for yourself', { ...r, cpfTopUp: { ...r.cpfTopUp, selfCap: 9_000 } }],
    ['the CPF top-up cap for family', { ...r, cpfTopUp: { ...r.cpfTopUp, familyCap: 9_000 } }],
  ])('differs when %s changes', (_, changed) => {
    expect(taxRulesDiffer(r, changed)).toBe(true)
    expect(taxRulesDiffer(changed, r)).toBe(true)
  })

  it.each<[string, YearRules]>([
    ['the CPF ordinary wage ceiling', { ...r, cpf: { ...r.cpf, owCeilingMonthly: 9_000 } }],
    ['the CPF employee rates', { ...r, cpf: { ...r.cpf, employeeRates: [] } }],
    ['the Full Retirement Sum', { ...r, cpfTopUp: { ...r.cpfTopUp, fullRetirementSum: 1 } }],
    [
      'the Retirement Account age',
      { ...r, cpfTopUp: { ...r.cpfTopUp, retirementAccountFromAge: 60 } },
    ],
    ['the days that make a tax resident', { ...r, taxResidentMinDays: 200 }],
    ['how long a donation carries forward', { ...r, donationCarryForwardYears: 3 }],
    ['the contribution deadline', { ...r, contributionDeadline: '2099-12-31' }],
    ['the filing deadline', { ...r, filingDeadline: '2099-04-18' }],
    ['the retirement facts', { ...r, retirementFacts: { ...r.retirementFacts, srsEarlyPenaltyPct: 10 } }],
    ['the year labels', { ...r, ya: 2026, incomeYear: 2025, rulesCheckedOn: '2000-01-01' }],
  ])('ignores %s', (_, changed) => {
    expect(taxRulesDiffer(r, changed)).toBe(false)
  })
})

describe('yearFor', () => {
  it.each([
    ['2025-12-31', 2026],
    ['2026-01-01', 2027],
    ['2026-12-21', 2027],
    ['2026-12-31', 2027],
    ['2027-01-01', 2028],
    ['2027-12-31', 2028],
  ])('on %s is the year top-ups made that day count for: YA%i', (today, ya) => {
    expect(yearFor(today)).toBe(ya)
  })

  it('stays on the latest year once every deadline has passed', () => {
    expect(yearFor('2031-06-01')).toBe(LATEST_YEAR)
  })
})

describe('offeredYears, while the years have the same tax rules', () => {
  it('offers the previous year too until it can no longer be filed', () => {
    expect(offeredYears(2028, '2027-01-01')).toEqual([2027, 2028])
    expect(offeredYears(2028, '2027-04-18')).toEqual([2027, 2028])
    expect(offeredYears(2028, '2027-04-19')).toEqual([2028])
  })

  it('offers only the current year in December, when the previous one was filed long ago', () => {
    expect(offeredYears(2027, '2026-12-21')).toEqual([2027])
  })

  it('offers only the given year when the year before it is not supported', () => {
    expect(offeredYears(2026, '2025-01-01')).toEqual([2026])
  })
})
