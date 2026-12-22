import { describe, expect, it } from 'vitest'
import { withCI } from '../optimizer/test-helpers'
import { defaultProfile } from '../profile'
import type { TaxProfile } from '../profile'
import { getRules } from '../rules'
import type { YearRules } from '../rules'
import { calculateTax } from './calculate'

const rules = getRules(2027)

/** Base profile: citizen / PR born June 1990, $8,000 × 12 + $20,000 bonus, YA2027. */
const P: TaxProfile = {
  ...defaultProfile,
  birthYear: 1990,
  birthMonth: 6,
  monthlySalary: 8_000,
  monthsEmployed: 12,
  annualBonus: 20_000,
  ya: 2027,
}

function profile(overrides: Partial<TaxProfile> = {}): TaxProfile {
  return { ...P, ...overrides }
}

const withPitRebate: YearRules = { ...rules, personalIncomeTaxRebate: { rate: 0.6, cap: 200 } }

const CPF_ESTIMATE =
  'Employee CPF is estimated from your salary, bonus and age, assuming your bonus is paid in your last month of work. Enter your actual CPF if you have it.'
const NEW_PR =
  'First- and second-year PRs pay lower CPF rates than estimated here. If that applies to you, enter your actual CPF above.'
const SALARY_ONLY =
  "Only employment income (salary and bonus) is counted. Rental, freelance or other taxable income isn't included."
const UNUSED_DONATIONS =
  "Your donation deduction exceeds your income. You can carry the unused portion forward for up to 5 years, though that isn't tracked here."
const REDUCED_CPF = "Lower CPF rates for monthly wages below $750 aren't included in this estimate."
const CHILDREN_SC =
  "Assumes your children are Singapore citizens, which is required for Working Mother's Child Relief."
const CHILD_YEAR_MISSING = "Enter each child's birth year to include their relief."
const AGE_UNKNOWN = "No birth year entered, so the youngest age group's rates are used."
const CPF_TOO_HIGH =
  "The CPF amount entered exceeds the maximum employee contribution for this income, so it's capped at $20,400. Enter only your own share, not your employer's."
const child = { birthYear: 2020, eligible: true, disabled: false, qcrSharePct: 0 }

/** Every number reachable from `value`, keyed by its path. */
function numericFields(value: unknown, path = 'breakdown'): [string, number][] {
  if (typeof value === 'number') return [[path, value]]
  if (Array.isArray(value)) return value.flatMap((v, i) => numericFields(v, `${path}[${i}]`))
  if (typeof value === 'object' && value !== null) {
    return Object.entries(value).flatMap(([k, v]) => numericFields(v, `${path}.${k}`))
  }
  return []
}

describe('calculateTax', () => {
  describe('base profile P', () => {
    const result = calculateTax(P, rules)

    it('reports the year of assessment', () => {
      expect(result.ya).toBe(2027)
    })

    it('computes income, CPF and reliefs', () => {
      expect(result.employmentIncome).toBe(116_000)
      expect(result.employeeCpf).toBe(20_400)
      expect(result.cpfIsEstimate).toBe(true)
      expect(result.donationsDeduction).toBe(0)
      expect(result.assessableIncome).toBe(116_000)
      expect(result.reliefs.total).toBe(21_400)
    })

    it('computes chargeable income and tax', () => {
      expect(result.chargeableIncome).toBe(94_600)
      expect(result.grossTax).toBe(5_029)
      expect(result.pitRebate).toBe(0)
      expect(result.parenthoodRebateUsed).toBe(0)
      expect(result.netTax).toBe(5_029)
    })

    it('computes the marginal and effective rates', () => {
      expect(result.marginalRate).toBe(0.115)
      expect(result.effectiveRate).toBeCloseTo(0.04335, 5)
    })
  })

  it('gives a foreigner no CPF or CPF relief, even with a CPF override', () => {
    const result = calculateTax(profile({ residency: 'foreigner', cpfOverride: 5_000 }), rules)
    expect(result.employeeCpf).toBe(0)
    expect(result.cpfIsEstimate).toBe(false)
    expect(result.chargeableIncome).toBe(115_000)
    expect(result.netTax).toBe(7_375)
  })

  it('deducts donations at the donation multiplier before reliefs', () => {
    const result = calculateTax(profile({ donations: 1_000 }), rules)
    expect(result.donationsDeduction).toBe(2_500)
    expect(result.assessableIncome).toBe(113_500)
    expect(result.chargeableIncome).toBe(92_100)
    expect(result.netTax).toBe(4_741.5)
  })

  it('keeps every step in whole cents, so the breakdown adds up', () => {
    // $1,000.01 x 2.5 = $2,500.025, and 15% of $116,000.50 = $17,400.075: both round up to a cent.
    const olderChild = { ...child, birthYear: 2018 }
    const result = calculateTax(
      profile({
        annualBonus: 20_000.5,
        donations: 1_000.01,
        isWorkingMother: true,
        children: [olderChild],
      }),
      rules,
    )
    expect(result.donationsDeduction).toBe(2_500.03)
    expect(result.assessableIncome).toBe(113_500.47)
    expect(result.reliefs.lines.find((line) => line.id === 'wmcr')?.amount).toBe(17_400.08)
    expect(result.reliefs.total).toBe(38_800.08)
    expect(result.chargeableIncome).toBe(74_700.39)
  })

  describe('Parenthood Tax Rebate', () => {
    it('uses the whole balance when it is below the tax', () => {
      const result = calculateTax(profile({ parenthoodTaxRebateBalance: 3_000 }), rules)
      expect(result.parenthoodRebateUsed).toBe(3_000)
      expect(result.netTax).toBe(2_029)
    })

    it('uses only as much balance as there is tax', () => {
      const result = calculateTax(profile({ parenthoodTaxRebateBalance: 10_000 }), rules)
      expect(result.parenthoodRebateUsed).toBe(5_029)
      expect(result.netTax).toBe(0)
    })

    it('applies after the PIT rebate', () => {
      const result = calculateTax(profile({ parenthoodTaxRebateBalance: 10_000 }), withPitRebate)
      expect(result.pitRebate).toBe(200)
      expect(result.parenthoodRebateUsed).toBe(4_829)
      expect(result.netTax).toBe(0)
    })
  })

  it('applies the PIT rebate when the year has one', () => {
    const result = calculateTax(P, withPitRebate)
    expect(result.grossTax).toBe(5_029)
    expect(result.pitRebate).toBe(200)
    expect(result.netTax).toBe(4_829)
  })

  it('uses the CPF override instead of the estimate', () => {
    const result = calculateTax(profile({ cpfOverride: 18_000 }), rules)
    expect(result.employeeCpf).toBe(18_000)
    expect(result.cpfIsEstimate).toBe(false)
    expect(result.reliefs.total).toBe(19_000)
  })

  it('treats extra relief as a planned relief line', () => {
    const result = calculateTax(P, rules, 10_000)
    expect(result.reliefs.lines.find((l) => l.id === 'planned')?.amount).toBe(10_000)
    expect(result.chargeableIncome).toBe(84_600)
    expect(result.netTax).toBe(3_879)
  })

  describe('no birth date entered', () => {
    const noBirth = profile({
      birthYear: null,
      birthMonth: null,
      monthlySalary: 5_000,
      monthsEmployed: 12,
      annualBonus: 0,
    })
    const result = calculateTax(noBirth, rules)

    it('estimates CPF at the youngest age group rate for every month', () => {
      expect(result.employeeCpf).toBe(12_000)
    })

    it('gives the youngest Earned Income Relief', () => {
      expect(result.reliefs.lines.find((l) => l.id === 'earned-income')?.amount).toBe(1_000)
    })

    it('says which age it assumed', () => {
      expect(result.assumptions).toContain(AGE_UNKNOWN)
    })
  })

  it("holds the CPF entered to what an employee can pay, so an employer's share gets no relief", () => {
    // $10,000 a month: 37% of 12 x $8,000 is $35,520 for both shares, of which $19,200 is the employee's.
    const p = { monthlySalary: 10_000, annualBonus: 0 }
    const both = calculateTax(profile({ ...p, cpfOverride: 35_520 }), rules)
    expect(both.employeeCpf).toBe(20_400)
    // $120,000 - $1,000 - $20,400 = $98,600: $3,350 on $80,000 and 11.5% of $18,600.
    expect(both.netTax).toBe(5_489)
    expect(both.assumptions).toEqual([SALARY_ONLY, CPF_TOO_HIGH])

    const own = calculateTax(profile({ ...p, cpfOverride: 19_200 }), rules)
    expect(own.netTax).toBe(5_627)
    expect(own.assumptions).toEqual([SALARY_ONLY])
  })

  it('treats months employed that are not entered as a full year', () => {
    const blank = calculateTax(profile({ monthsEmployed: null }), rules)
    expect(blank).toEqual(calculateTax(profile({ monthsEmployed: 12 }), rules))
    expect(blank.employmentIncome).toBe(116_000)
    expect(blank.employeeCpf).toBe(20_400)
  })

  it('counts only the months employed toward salary', () => {
    const result = calculateTax(profile({ monthsEmployed: 6 }), rules)
    expect(result.employmentIncome).toBe(68_000)
  })

  describe('a monthly salary that is a yearly amount divided over the months', () => {
    it('adds back up to the yearly amount, to the cent', () => {
      // 100,000 / 12 has no exact decimal form; the twelve months must not come back a few cents short.
      const twelve = calculateTax(
        profile({ monthlySalary: 100_000 / 12, monthsEmployed: null, annualBonus: 0 }),
        rules,
      )
      expect(twelve.employmentIncome).toBe(100_000)
      expect(Number.isInteger(twelve.employmentIncome * 100)).toBe(true)

      const seven = calculateTax(
        profile({ monthlySalary: 100_000 / 7, monthsEmployed: 7, annualBonus: 0 }),
        rules,
      )
      expect(seven.employmentIncome).toBe(100_000)
    })

    it('rounds employment income to the cent, bonus included', () => {
      const result = calculateTax(
        profile({ monthlySalary: 1_000.004, monthsEmployed: 1, annualBonus: 0.004 }),
        rules,
      )
      expect(result.employmentIncome).toBe(1_000.01)
    })

    it('still floors the CPF estimate by the dollar, month by month', () => {
      // 20% of 5,833.33... is 1,166.67: CPF takes the whole dollars, 1,166 a month.
      const result = calculateTax(
        profile({ monthlySalary: 70_000 / 12, monthsEmployed: null, annualBonus: 0 }),
        rules,
      )
      expect(result.employeeCpf).toBe(1_166 * 12)
    })
  })

  it('counts a PIT rebate that shrinks with the tax in the marginal rate, until the rebate is capped', () => {
    // $28,000 is in the 2% band. The 60% rebate is under its $200 cap, so only 40% of a saving is kept.
    expect(calculateTax(withCI(28_000), withPitRebate).marginalRate).toBeCloseTo(0.008, 10)
    // $94,600 is in the 11.5% band, with the rebate at its cap.
    expect(calculateTax(P, withPitRebate).marginalRate).toBe(0.115)
  })

  describe('zero income', () => {
    const zero = profile({ monthlySalary: 0, annualBonus: 0 })

    it('owes nothing at a zero rate', () => {
      const result = calculateTax(zero, rules)
      expect(result.employmentIncome).toBe(0)
      expect(result.chargeableIncome).toBe(0)
      expect(result.netTax).toBe(0)
      expect(result.effectiveRate).toBe(0)
      expect(result.marginalRate).toBe(0)
    })

    const withSpouse = { ...zero, spouse: { claim: true, disabled: false } }
    const withPtr = { ...zero, parenthoodTaxRebateBalance: 5_000 }

    it.each([
      ['no reliefs', zero, rules, 0],
      ['reliefs and extra relief', withSpouse, rules, 10_000],
      ['a PIT rebate and PTR balance', withPtr, withPitRebate, 0],
    ])('has only finite numbers with %s', (_, p, r, extra) => {
      const fields = numericFields(calculateTax(p, r, extra))
      expect(fields.map(([path]) => path)).toEqual(
        expect.arrayContaining([
          'breakdown.netTax',
          'breakdown.effectiveRate',
          'breakdown.reliefs.total',
          'breakdown.reliefs.totalBeforeCap',
        ]),
      )
      expect(fields.filter(([, n]) => !Number.isFinite(n))).toEqual([])
    })

    it('covers relief line amounts when there are lines', () => {
      const paths = numericFields(calculateTax(withSpouse, rules, 10_000)).map(([path]) => path)
      expect(paths).toContain('breakdown.reliefs.lines[0].amount')
    })
  })

  it('floors chargeable income at zero when reliefs exceed income', () => {
    const result = calculateTax(
      profile({ monthlySalary: 1_000, annualBonus: 0, otherReliefs: 20_000 }),
      rules,
    )
    expect(result.chargeableIncome).toBe(0)
    expect(result.netTax).toBe(0)
  })

  it('floors assessable income at zero when donations exceed income', () => {
    const result = calculateTax(
      profile({ monthlySalary: 1_000, annualBonus: 0, donations: 10_000 }),
      rules,
    )
    expect(result.assessableIncome).toBe(0)
    expect(result.chargeableIncome).toBe(0)
    expect(result.netTax).toBe(0)
  })

  describe('assumptions', () => {
    it('notes what is counted, and the CPF estimate and whom it does not suit, for the base profile', () => {
      expect(calculateTax(P, rules).assumptions).toEqual([SALARY_ONLY, CPF_ESTIMATE, NEW_PR])
    })

    it('notes nothing but the CPF estimate before there is any income', () => {
      const p = profile({ monthlySalary: 0, annualBonus: 0 })
      expect(calculateTax(p, rules).assumptions).toEqual([CPF_ESTIMATE])
    })

    it("says first when the year's rates and reliefs are carried over from the year before", () => {
      const carriedOver =
        "Tax rates, reliefs and top-up caps for YA2028 haven't been announced yet, so YA2027 figures are used for now. Budget 2027 may change them."
      expect(calculateTax(P, getRules(2028)).assumptions).toEqual([carriedOver, SALARY_ONLY, CPF_ESTIMATE, NEW_PR])
      expect(calculateTax(profile({ monthlySalary: 0, annualBonus: 0 }), getRules(2028)).assumptions).toEqual([
        CPF_ESTIMATE,
      ])
    })

    it('says the unused part of a donation deduction larger than the income can be carried forward', () => {
      // Income is $116,000, which $46,400 of donations uses up exactly at 2.5 times.
      expect(calculateTax(profile({ donations: 46_400 }), rules).assumptions).not.toContain(UNUSED_DONATIONS)
      expect(calculateTax(profile({ donations: 46_401 }), rules).assumptions).toContain(UNUSED_DONATIONS)
    })

    it('takes the years a donation can be carried forward from the rules', () => {
      const r: YearRules = { ...rules, donationCarryForwardYears: 3 }
      expect(calculateTax(profile({ donations: 50_000 }), r).assumptions).toContain(
        UNUSED_DONATIONS.replace('5 years', '3 years'),
      )
    })

    it('notes the age assumption only when there is income and no birth year', () => {
      const noBirth = { birthYear: null, birthMonth: null }
      expect(calculateTax(profile(noBirth), rules).assumptions).toContain(AGE_UNKNOWN)
      expect(calculateTax(profile({ ...noBirth, cpfOverride: 18_000 }), rules).assumptions).toEqual([
        SALARY_ONLY,
        AGE_UNKNOWN,
      ])
      expect(
        calculateTax(profile({ ...noBirth, monthlySalary: 0, annualBonus: 0 }), rules).assumptions,
      ).not.toContain(AGE_UNKNOWN)
      expect(calculateTax(profile({ birthMonth: null }), rules).assumptions).not.toContain(AGE_UNKNOWN)
    })

    it('notes the age assumption for a foreigner too, whose Earned Income Relief depends on it', () => {
      const p = profile({ residency: 'foreigner', birthYear: null, birthMonth: null })
      expect(calculateTax(p, rules).assumptions).toEqual([SALARY_ONLY, AGE_UNKNOWN])
    })

    it("asks for the birth year of a child who qualifies but has none, not one who doesn't", () => {
      const noCpf = { cpfOverride: 18_000 }
      const ineligible = { ...child, birthYear: null, eligible: false }
      expect(calculateTax(profile({ ...noCpf, children: [ineligible] }), rules).assumptions).toEqual([SALARY_ONLY])
      expect(
        calculateTax(profile({ ...noCpf, children: [ineligible, { ...ineligible, eligible: true }] }), rules)
          .assumptions,
      ).toEqual([SALARY_ONLY, CHILD_YEAR_MISSING])
    })

    it("asks for each child's birth year when any child has none", () => {
      const undated = { ...child, birthYear: null }
      const noCpf = { cpfOverride: 18_000 }
      expect(calculateTax(profile({ ...noCpf, children: [undated] }), rules).assumptions).toEqual([
        SALARY_ONLY,
        CHILD_YEAR_MISSING,
      ])
      expect(calculateTax(profile({ ...noCpf, children: [child, undated] }), rules).assumptions).toEqual([
        SALARY_ONLY,
        CHILD_YEAR_MISSING,
      ])
      expect(calculateTax(profile({ ...noCpf, children: [child] }), rules).assumptions).toEqual([SALARY_ONLY])
      expect(
        calculateTax(profile({ ...noCpf, isWorkingMother: true, children: [undated] }), rules).assumptions,
      ).toEqual([SALARY_ONLY, CHILDREN_SC, CHILD_YEAR_MISSING])
    })

    it('drops the CPF estimate notes when CPF is entered', () => {
      expect(calculateTax(profile({ cpfOverride: 18_000 }), rules).assumptions).toEqual([SALARY_ONLY])
    })

    it('notes nothing about CPF for a foreigner on a low salary', () => {
      const p = profile({ residency: 'foreigner', monthlySalary: 500 })
      expect(calculateTax(p, rules).assumptions).toEqual([SALARY_ONLY])
    })

    it('notes a part-year salary', () => {
      const p = profile({ monthsEmployed: 6, cpfOverride: 0 })
      expect(calculateTax(p, rules).assumptions).toEqual([
        SALARY_ONLY,
        'Assumes your salary was earned in the first 6 months of the year.',
      ])
    })

    it('notes no part-year salary when the months employed are blank or all twelve', () => {
      for (const monthsEmployed of [null, 12]) {
        const p = profile({ monthsEmployed, cpfOverride: 0 })
        expect(calculateTax(p, rules).assumptions).toEqual([SALARY_ONLY])
      }
    })

    it('notes a single month of salary in the singular', () => {
      const p = profile({ monthsEmployed: 1, cpfOverride: 0 })
      expect(calculateTax(p, rules).assumptions).toEqual([
        SALARY_ONLY,
        'Assumes your salary was earned in the first month of the year.',
      ])
    })

    it.each([
      [0, false],
      [500, true],
      [749.99, true],
      [750, false],
    ])('reduced CPF rates note at a monthly salary of %d: %s', (monthlySalary, expected) => {
      const assumptions = calculateTax(profile({ monthlySalary }), rules).assumptions
      expect(assumptions.includes(REDUCED_CPF)).toBe(expected)
    })

    it('drops the reduced CPF rates note when CPF is entered', () => {
      const p = profile({ monthlySalary: 500, cpfOverride: 1_200 })
      expect(calculateTax(p, rules).assumptions).not.toContain(REDUCED_CPF)
    })

    it('takes the reduced-rate wage threshold from the rules, formatted en-SG', () => {
      const r: YearRules = { ...rules, cpf: { ...rules.cpf, reducedRatesBelowMonthlyWage: 1_000 } }
      expect(calculateTax(profile({ monthlySalary: 900 }), r).assumptions).toContain(
        "Lower CPF rates for monthly wages below $1,000 aren't included in this estimate.",
      )
    })

    it.each([
      [true, [child], true],
      [true, [], false],
      [false, [child], false],
    ])('children note for working mother %s with %j: %s', (isWorkingMother, children, expected) => {
      const assumptions = calculateTax(profile({ isWorkingMother, children }), rules).assumptions
      expect(assumptions.includes(CHILDREN_SC)).toBe(expected)
    })

    it('lists every applicable note in a fixed order', () => {
      const p = profile({
        birthYear: null,
        birthMonth: null,
        monthlySalary: 500,
        monthsEmployed: 3,
        isWorkingMother: true,
        children: [child],
        donations: 50_000,
      })
      expect(calculateTax(p, rules).assumptions).toEqual([
        SALARY_ONLY,
        UNUSED_DONATIONS,
        CPF_ESTIMATE,
        NEW_PR,
        AGE_UNKNOWN,
        'Assumes your salary was earned in the first 3 months of the year.',
        REDUCED_CPF,
        CHILDREN_SC,
      ])
    })
  })
})
