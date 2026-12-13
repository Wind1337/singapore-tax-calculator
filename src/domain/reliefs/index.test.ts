import { describe, expect, it } from 'vitest'
import { defaultProfile } from '../profile'
import type { TaxProfile } from '../profile'
import { getRules } from '../rules'
import { computeReliefs } from './index'

const rules2027 = getRules(2027)

function profile(overrides: Partial<TaxProfile> = {}): TaxProfile {
  return { ...defaultProfile, birthYear: 1990, ...overrides }
}

const base = { employmentIncome: 100_000, employeeCpf: 0, extraRelief: 0 }

function lineAmount(summary: ReturnType<typeof computeReliefs>, id: string): number | undefined {
  return summary.lines.find((l) => l.id === id)?.amount
}

describe('computeReliefs', () => {
  describe('IRAS "Mrs Chua" example (YA2026)', () => {
    const mrsChua = profile({
      ya: 2026,
      birthYear: 1990,
      monthlySalary: 10_000,
      monthsEmployed: 12,
      annualBonus: 30_000,
      isWorkingMother: true,
      children: [
        { birthYear: 2018, eligible: true, disabled: false, qcrSharePct: 0 },
        { birthYear: 2020, eligible: true, disabled: false, qcrSharePct: 0 },
        { birthYear: 2024, eligible: true, disabled: false, qcrSharePct: 0 },
      ],
      nsman: { ...defaultProfile.nsman, wife: true },
    })
    const summary = computeReliefs({
      profile: mrsChua,
      rules: getRules(2026),
      employmentIncome: 150_000,
      employeeCpf: 20_400,
      extraRelief: 0,
    })

    it('itemises EIR, CPF, WMCR and NSman (wife), with no QCR line', () => {
      expect(summary.lines).toEqual([
        { id: 'earned-income', label: 'Earned Income Relief', amount: 1_000 },
        { id: 'cpf', label: 'CPF Relief', amount: 20_400 },
        { id: 'wmcr', label: "Working Mother's Child Relief", amount: 64_500 },
        { id: 'nsman', label: 'NSman Relief', amount: 750 },
      ])
    })

    it('caps the total at 80,000', () => {
      expect(summary.totalBeforeCap).toBe(86_650)
      expect(summary.total).toBe(80_000)
      expect(summary.capApplied).toBe(true)
    })
  })

  it('itemises every relief in order with its label', () => {
    const summary = computeReliefs({
      profile: profile({
        spouse: { claim: true, disabled: false },
        isWorkingMother: true,
        children: [{ birthYear: 2024, eligible: true, disabled: false, qcrSharePct: 100 }],
        parents: [{ livingTogether: true, disabled: false, sharePct: 100 }],
        grandparentCaregiver: true,
        nsman: { status: 'nsman', activeLastYear: false, wife: false, parent: false },
        srsSoFar: 1_000,
        cpfTopUpSelfSoFar: 2_000,
        cpfTopUpFamilySoFar: 3_000,
        otherReliefs: 500,
      }),
      rules: rules2027,
      employmentIncome: 100_000,
      employeeCpf: 10_000,
      extraRelief: 250,
    })
    expect(summary.lines).toEqual([
      { id: 'earned-income', label: 'Earned Income Relief', amount: 1_000 },
      { id: 'cpf', label: 'CPF Relief', amount: 10_000 },
      { id: 'spouse', label: 'Spouse Relief', amount: 2_000 },
      { id: 'qcr', label: 'Qualifying Child Relief', amount: 4_000 },
      { id: 'wmcr', label: "Working Mother's Child Relief", amount: 8_000 },
      { id: 'parent', label: 'Parent Relief', amount: 9_000 },
      { id: 'grandparent-caregiver', label: 'Grandparent Caregiver Relief', amount: 3_000 },
      { id: 'nsman', label: 'NSman Relief', amount: 1_500 },
      { id: 'srs', label: 'SRS Relief (contributed so far)', amount: 1_000 },
      { id: 'cpf-top-up-self', label: 'CPF Cash Top-up Relief (self, so far)', amount: 2_000 },
      { id: 'cpf-top-up-family', label: 'CPF Cash Top-up Relief (family, so far)', amount: 3_000 },
      { id: 'other', label: 'Other reliefs', amount: 500 },
      { id: 'planned', label: 'Planned SRS / CPF top-up', amount: 250 },
    ])
    expect(summary.totalBeforeCap).toBe(45_250)
    expect(summary.total).toBe(45_250)
    expect(summary.capApplied).toBe(false)
  })

  it('omits zero amounts', () => {
    const summary = computeReliefs({ profile: profile(), rules: rules2027, ...base })
    expect(summary.lines.map((l) => l.id)).toEqual(['earned-income'])
  })

  it('uses the age at the end of the income year for EIR', () => {
    // Born 1971: 55 at the end of 2026 (YA2027)
    const summary = computeReliefs({ profile: profile({ birthYear: 1971 }), rules: rules2027, ...base })
    expect(lineAmount(summary, 'earned-income')).toBe(6_000)
  })

  it('uses the youngest EIR band when no birth year is entered', () => {
    const summary = computeReliefs({
      profile: profile({ birthYear: null, birthMonth: null }),
      rules: rules2027,
      ...base,
    })
    expect(lineAmount(summary, 'earned-income')).toBe(1_000)
  })

  it('caps EIR at employment income', () => {
    const summary = computeReliefs({
      profile: profile(),
      rules: rules2027,
      ...base,
      employmentIncome: 600,
    })
    expect(lineAmount(summary, 'earned-income')).toBe(600)
  })

  describe('SRS relief so far', () => {
    it('is capped at the citizen / PR cap', () => {
      const summary = computeReliefs({ profile: profile({ srsSoFar: 20_000 }), rules: rules2027, ...base })
      expect(lineAmount(summary, 'srs')).toBe(15_300)
    })

    it('uses the higher foreigner cap', () => {
      const summary = computeReliefs({
        profile: profile({ residency: 'foreigner', srsSoFar: 20_000 }),
        rules: rules2027,
        ...base,
      })
      expect(lineAmount(summary, 'srs')).toBe(20_000)
    })

    it('stops at the foreigner cap', () => {
      const summary = computeReliefs({
        profile: profile({ residency: 'foreigner', srsSoFar: 50_000 }),
        rules: rules2027,
        ...base,
      })
      expect(lineAmount(summary, 'srs')).toBe(35_700)
    })
  })

  describe('CPF cash top-up relief so far', () => {
    it('caps the self top-up', () => {
      const summary = computeReliefs({
        profile: profile({ cpfTopUpSelfSoFar: 10_000 }),
        rules: rules2027,
        ...base,
      })
      expect(lineAmount(summary, 'cpf-top-up-self')).toBe(8_000)
    })

    it('caps the family top-up', () => {
      const summary = computeReliefs({
        profile: profile({ cpfTopUpFamilySoFar: 10_000 }),
        rules: rules2027,
        ...base,
      })
      expect(lineAmount(summary, 'cpf-top-up-family')).toBe(8_000)
    })
  })

  describe('foreigner', () => {
    it('has no CPF or CPF top-up lines', () => {
      const summary = computeReliefs({
        profile: profile({ residency: 'foreigner', cpfTopUpSelfSoFar: 8_000 }),
        rules: rules2027,
        ...base,
        employeeCpf: 0,
      })
      const ids = summary.lines.map((l) => l.id)
      expect(ids).not.toContain('cpf')
      expect(ids).not.toContain('cpf-top-up-self')
    })

    it('ignores CPF and CPF top-up amounts even when passed', () => {
      const summary = computeReliefs({
        profile: profile({ residency: 'foreigner', cpfTopUpSelfSoFar: 8_000, cpfTopUpFamilySoFar: 8_000 }),
        rules: rules2027,
        ...base,
        employeeCpf: 20_400,
      })
      expect(summary.lines.map((l) => l.id)).toEqual(['earned-income'])
      expect(summary.total).toBe(1_000)
    })
  })

  it('adds the planned extra relief as its own line', () => {
    const summary = computeReliefs({ profile: profile(), rules: rules2027, ...base, extraRelief: 5_000 })
    expect(lineAmount(summary, 'planned')).toBe(5_000)
    expect(summary.total).toBe(6_000)
  })

  it('applies the cap to the planned extra relief too', () => {
    const summary = computeReliefs({
      profile: profile(),
      rules: rules2027,
      ...base,
      employeeCpf: 20_400,
      extraRelief: 100_000,
    })
    expect(summary.totalBeforeCap).toBe(121_400)
    expect(summary.total).toBe(80_000)
    expect(summary.capApplied).toBe(true)
  })

  it('does not apply the cap when the total is exactly at it', () => {
    const summary = computeReliefs({
      profile: profile(),
      rules: rules2027,
      ...base,
      employeeCpf: 20_400,
      extraRelief: 58_600,
    })
    expect(summary.totalBeforeCap).toBe(80_000)
    expect(summary.total).toBe(80_000)
    expect(summary.capApplied).toBe(false)
  })
})
