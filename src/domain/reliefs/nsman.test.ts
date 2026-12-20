import { describe, expect, it } from 'vitest'
import type { TaxProfile } from '../profile'
import { getRules } from '../rules'
import { nsmanRelief } from './nsman'

const rules = getRules(2027)

function ns(overrides: Partial<TaxProfile['nsman']>): TaxProfile['nsman'] {
  return { status: 'none', activeLastYear: false, wife: false, parent: false, ...overrides }
}

describe('nsmanRelief', () => {
  it('gives the inactive NSman amount', () => {
    expect(nsmanRelief(ns({ status: 'nsman' }), rules)).toBe(1_500)
  })

  it('gives the active NSman amount', () => {
    expect(nsmanRelief(ns({ status: 'nsman', activeLastYear: true }), rules)).toBe(3_000)
  })

  it('gives the inactive key-appointment amount', () => {
    expect(nsmanRelief(ns({ status: 'key-appointment' }), rules)).toBe(3_500)
  })

  it('gives the active key-appointment amount', () => {
    expect(nsmanRelief(ns({ status: 'key-appointment', activeLastYear: true }), rules)).toBe(5_000)
  })

  it('gives the wife amount alone', () => {
    expect(nsmanRelief(ns({ wife: true }), rules)).toBe(750)
  })

  it('gives the parent amount alone', () => {
    expect(nsmanRelief(ns({ parent: true }), rules)).toBe(750)
  })

  it('gives only the higher of self and parent for an NSman who is also a parent of one', () => {
    expect(nsmanRelief(ns({ status: 'nsman', activeLastYear: true, parent: true }), rules)).toBe(3_000)
  })

  // IRAS example: a mother whose husband and son are both NSmen gets $750, not $1,500.
  it('gives one amount, not two, to a wife of an NSman who is also a parent of one', () => {
    expect(nsmanRelief(ns({ wife: true, parent: true }), rules)).toBe(750)
  })

  it('adds the wife amount to the self amount', () => {
    expect(
      nsmanRelief(ns({ status: 'key-appointment', activeLastYear: true, wife: true }), rules),
    ).toBe(5_750)
  })

  it('ignores activeLastYear when not an NSman', () => {
    expect(nsmanRelief(ns({ activeLastYear: true }), rules)).toBe(0)
  })
})
