import { describe, expect, it } from 'vitest'
import { defaultProfile } from '../profile'
import type { TaxProfile } from '../profile'
import { getRules } from '../rules'
import { calculateTax } from '../tax/calculate'
import { getLeverCapacity, NO_CONTRIBUTION } from './levers'
import { withCI } from '@/test/fixtures'

const rules = getRules(2027)

function capacity(overrides: Partial<TaxProfile> = {}) {
  const p: TaxProfile = { ...defaultProfile, ya: 2027, ...overrides }
  return getLeverCapacity(p, rules, calculateTax(p, rules))
}

describe('getLeverCapacity', () => {
  it('gives a citizen / PR with nothing contributed the full SRS and CPF top-up caps', () => {
    expect(capacity()).toMatchObject({
      srs: 15_300,
      cpfSelf: 8_000,
      cpfFamily: 8_000,
      cpfSelfLimitedByFrs: false,
      total: 31_300,
    })
  })

  it('gives a foreigner the higher SRS cap and no CPF top-up levers', () => {
    expect(capacity({ residency: 'foreigner' })).toMatchObject({
      srs: 35_700,
      cpfSelf: 0,
      cpfFamily: 0,
      cpfSelfLimitedByFrs: false,
      total: 35_700,
    })
  })

  it('leaves no SRS room once contributions reach the cap', () => {
    expect(capacity({ srsSoFar: 20_000 }).srs).toBe(0)
  })

  it('leaves no CPF top-up room, and never less than none, once top-ups pass the cap', () => {
    expect(capacity({ cpfTopUpSelfSoFar: 9_000, cpfTopUpFamilySoFar: 9_000 })).toMatchObject({
      cpfSelf: 0,
      cpfFamily: 0,
      total: 15_300,
    })
  })

  it('limits own CPF top-up to the room left below the Full Retirement Sum', () => {
    const lv = capacity({ retirementBalance: 216_400 })
    expect(lv.cpfSelf).toBe(4_000)
    expect(lv.cpfSelfLimitedByFrs).toBe(true)
    expect(lv.total).toBe(15_300 + 4_000 + 8_000)
  })

  it('gives no own CPF top-up room above the Full Retirement Sum', () => {
    const lv = capacity({ retirementBalance: 300_000 })
    expect(lv.cpfSelf).toBe(0)
    expect(lv.cpfSelfLimitedByFrs).toBe(true)
  })

  it('reports the FRS as binding only when its room is the smaller limit', () => {
    const lv = capacity({ retirementBalance: 216_400, cpfTopUpSelfSoFar: 5_000 })
    expect(lv.cpfSelf).toBe(3_000)
    expect(lv.cpfSelfLimitedByFrs).toBe(false)
  })

  it('subtracts family top-ups made so far', () => {
    expect(capacity({ cpfTopUpFamilySoFar: 3_000 }).cpfFamily).toBe(5_000)
  })

  it('reports capacities in whole cents, free of float noise', () => {
    expect(capacity({ srsSoFar: 0.2, cpfTopUpFamilySoFar: 0.1 })).toMatchObject({
      srs: 15_299.8,
      cpfFamily: 7_999.9,
      total: 31_299.7,
    })
  })

  it('reports the headroom left under the overall relief cap', () => {
    const p = withCI(100_000, { otherReliefs: 70_000 })
    expect(getLeverCapacity(p, rules, calculateTax(p, rules)).reliefCapHeadroom).toBe(9_000)
  })

  it('reports no headroom once reliefs exceed the cap', () => {
    const p = withCI(100_000, { otherReliefs: 90_000 })
    expect(getLeverCapacity(p, rules, calculateTax(p, rules)).reliefCapHeadroom).toBe(0)
  })
})

describe('NO_CONTRIBUTION', () => {
  it('puts nothing into any lever, and cannot be changed by a caller', () => {
    expect(NO_CONTRIBUTION).toEqual({ srs: 0, cpfSelf: 0, cpfFamily: 0 })
    expect(Object.isFrozen(NO_CONTRIBUTION)).toBe(true)
  })
})
