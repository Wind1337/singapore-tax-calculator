import { describe, expect, it } from 'vitest'
import { defaultProfile } from '../profile'
import type { TaxProfile } from '../profile'
import { getRules } from '../rules'
import type { LeverCapacity, SavingsCurve } from '../results'
import { calculateTax } from '../tax/calculate'
import { getLeverCapacity } from './levers'
import { recommendContributions } from './recommend'
import type { RecommendOptions } from './recommend'
import { buildSavingsCurve } from './savings-curve'
import { withCI } from './test-helpers'

const rules = getRules(2027)

const MOST_CPF: RecommendOptions = { goal: 'most-saved', priority: 'cpf-first' }
const MOST_SRS: RecommendOptions = { goal: 'most-saved', priority: 'srs-first' }
const BEST_CPF: RecommendOptions = { goal: 'best-rate', priority: 'cpf-first' }
const BEST_SRS: RecommendOptions = { goal: 'best-rate', priority: 'srs-first' }

function recommend(p: TaxProfile, options: RecommendOptions) {
  const capacity = getLeverCapacity(p, rules, calculateTax(p, rules))
  return recommendContributions(buildSavingsCurve(p, rules), capacity, options)
}

describe('recommendContributions', () => {
  describe('citizen at CI $100,000 (11.5% for the first $20,000, then 7%)', () => {
    const p = withCI(100_000)

    it('puts in all of SRS and own CPF room for the most tax saved', () => {
      expect(recommend(p, MOST_CPF)).toEqual({ srs: 15_300, cpfSelf: 8_000, cpfFamily: 0 })
      expect(recommend(p, MOST_SRS)).toEqual({ srs: 15_300, cpfSelf: 8_000, cpfFamily: 0 })
    })

    it('stops where the rate drops for the best rate, filling CPF first', () => {
      expect(recommend(p, BEST_CPF)).toEqual({ cpfSelf: 8_000, srs: 12_000, cpfFamily: 0 })
    })

    it('stops where the rate drops for the best rate, filling SRS first', () => {
      expect(recommend(p, BEST_SRS)).toEqual({ srs: 15_300, cpfSelf: 4_700, cpfFamily: 0 })
    })
  })

  it('stops where savings stop: CI $30,000 reaches the 0% band after $10,000', () => {
    expect(recommend(withCI(30_000), MOST_CPF)).toEqual({ cpfSelf: 8_000, srs: 2_000, cpfFamily: 0 })
    expect(recommend(withCI(30_000), MOST_SRS)).toEqual({ srs: 10_000, cpfSelf: 0, cpfFamily: 0 })
  })

  it('gives a foreigner SRS only, up to the higher cap', () => {
    // Savings never stop within $35,700, and a foreigner's own room is SRS only.
    const p = withCI(100_000, { residency: 'foreigner' })
    expect(recommend(p, MOST_CPF)).toEqual({ srs: 35_700, cpfSelf: 0, cpfFamily: 0 })
    expect(recommend(p, BEST_CPF)).toEqual({ srs: 20_000, cpfSelf: 0, cpfFamily: 0 })
  })

  it('never suggests a family top-up, even when savings continue past own room', () => {
    // CI $200,000: every dollar of the $31,300 capacity still saves, but family room is left out.
    const p = withCI(200_000)
    expect(recommend(p, MOST_CPF)).toEqual({ srs: 15_300, cpfSelf: 8_000, cpfFamily: 0 })
    expect(recommend(p, MOST_SRS)).toEqual({ srs: 15_300, cpfSelf: 8_000, cpfFamily: 0 })
  })

  it('suggests nothing when there is no income', () => {
    const zero = { ...defaultProfile, monthlySalary: 0, annualBonus: 0 }
    for (const options of [MOST_CPF, MOST_SRS, BEST_CPF, BEST_SRS]) {
      expect(recommend(zero, options)).toEqual({ srs: 0, cpfSelf: 0, cpfFamily: 0 })
    }
  })

  it('suggests nothing when there is no room left', () => {
    const full = withCI(100_000, { residency: 'foreigner', srsSoFar: 35_700 })
    expect(recommend(full, MOST_CPF)).toEqual({ srs: 0, cpfSelf: 0, cpfFamily: 0 })
    expect(recommend(full, BEST_SRS)).toEqual({ srs: 0, cpfSelf: 0, cpfFamily: 0 })
  })

  it('suggests nothing for the best rate when the first stretch saves nothing', () => {
    // The relief cap is already reached, so no contribution earns relief.
    const capped = withCI(100_000, { otherReliefs: 90_000 })
    expect(recommend(capped, BEST_CPF)).toEqual({ srs: 0, cpfSelf: 0, cpfFamily: 0 })
    expect(recommend(capped, MOST_CPF)).toEqual({ srs: 0, cpfSelf: 0, cpfFamily: 0 })
  })

  describe('best rate when the first stretch is too short to act on', () => {
    it('goes on to the end of the next one that saves tax', () => {
      // CI $80,050: 11.5% lasts $50, then 7% down to $40,000, which is past the $23,300 of own room.
      expect(recommend(withCI(80_050), BEST_CPF)).toEqual({ cpfSelf: 8_000, srs: 15_300, cpfFamily: 0 })
      // CI $40,099.99: 7% lasts $99.99, then 3.5% for $10,000.
      expect(recommend(withCI(40_099.99), BEST_SRS)).toEqual({ srs: 10_099.99, cpfSelf: 0, cpfFamily: 0 })
    })

    it('keeps a first stretch of $100 or more', () => {
      expect(recommend(withCI(80_100), BEST_CPF)).toEqual({ cpfSelf: 100, srs: 0, cpfFamily: 0 })
    })

    it('keeps a short one when nothing after it saves tax', () => {
      expect(recommend(withCI(20_050), BEST_CPF)).toEqual({ cpfSelf: 50, srs: 0, cpfFamily: 0 })
    })
  })

  it('stops at the relief cap headroom', () => {
    // $9,000 of relief fits under the cap; past it nothing more is saved.
    const p = withCI(100_000, { otherReliefs: 70_000 })
    expect(recommend(p, MOST_CPF)).toEqual({ cpfSelf: 8_000, srs: 1_000, cpfFamily: 0 })
    expect(recommend(p, MOST_SRS)).toEqual({ srs: 9_000, cpfSelf: 0, cpfFamily: 0 })
  })

  it('works with the room left after contributions so far', () => {
    const p = withCI(100_000, { srsSoFar: 10_000, cpfTopUpSelfSoFar: 5_000 })
    expect(recommend(p, MOST_SRS)).toEqual({ srs: 5_300, cpfSelf: 3_000, cpfFamily: 0 })
  })

  it('gives whole cents', () => {
    // CI $20,000.40 saves its last cent of tax after $0.40.
    expect(recommend(withCI(20_000.4), MOST_CPF)).toEqual({ srs: 0, cpfSelf: 0.4, cpfFamily: 0 })

    const curve: SavingsCurve = {
      baselineNetTax: 100,
      maxContribution: 30,
      points: [],
      segments: [{ from: 0, to: 10.1 + 0.2, savingPerDollar: 0.07 }],
      noMoreSavingsAt: 0.1 + 0.2,
    }
    const capacity: LeverCapacity = {
      srs: 0.1,
      cpfSelf: 15,
      cpfFamily: 15,
      cpfSelfLimitedByFrs: false,
      reliefCapHeadroom: 100,
      total: 30.1,
    }
    expect(recommendContributions(curve, capacity, MOST_SRS)).toEqual({
      srs: 0.1,
      cpfSelf: 0.2,
      cpfFamily: 0,
    })
    expect(recommendContributions(curve, capacity, BEST_SRS)).toEqual({
      srs: 0.1,
      cpfSelf: 10.2,
      cpfFamily: 0,
    })
  })

  describe('with a family top-up already chosen (CI $32,600: 3.5% for $2,600, then 2% for $10,000)', () => {
    // Savings stop after $12,600 in all, and the best rate lasts for the first $2,600.
    const p = withCI(32_600)

    it('has the curve the cases below rely on', () => {
      const curve = buildSavingsCurve(p, rules)
      expect(curve.noMoreSavingsAt).toBe(12_600)
      expect(curve.segments[0]).toMatchObject({ from: 0, to: 2_600 })
    })

    it('counts the family amount towards the most tax saved, so the total stops where savings stop', () => {
      expect(recommend(p, MOST_CPF)).toEqual({ cpfSelf: 8_000, srs: 4_600, cpfFamily: 0 })
      expect(recommend(p, { ...MOST_CPF, familyAmount: 3_000 })).toEqual({
        cpfSelf: 8_000,
        srs: 1_600,
        cpfFamily: 0,
      })
      expect(recommend(p, { ...MOST_SRS, familyAmount: 3_000 })).toEqual({
        srs: 9_600,
        cpfSelf: 0,
        cpfFamily: 0,
      })
    })

    it('counts the family amount towards the best rate, which family may already have used up', () => {
      expect(recommend(p, { ...BEST_CPF, familyAmount: 1_000 })).toEqual({
        cpfSelf: 1_600,
        srs: 0,
        cpfFamily: 0,
      })
      expect(recommend(p, { ...BEST_SRS, familyAmount: 1_000 })).toEqual({
        srs: 1_600,
        cpfSelf: 0,
        cpfFamily: 0,
      })
      // $3,000 is past the end of the first $2,600 already: nothing more at the best rate.
      expect(recommend(p, { ...BEST_CPF, familyAmount: 3_000 })).toEqual({
        srs: 0,
        cpfSelf: 0,
        cpfFamily: 0,
      })
    })

    it('treats no family amount as $0', () => {
      expect(recommend(p, { ...MOST_CPF, familyAmount: 0 })).toEqual(recommend(p, MOST_CPF))
    })

    it('suggests nothing when the family amount alone reaches the target', () => {
      expect(recommend(p, { ...MOST_CPF, familyAmount: 20_000 })).toEqual({
        srs: 0,
        cpfSelf: 0,
        cpfFamily: 0,
      })
    })
  })
})
