import { describe, expect, it } from 'vitest'
import type { TaxProfile } from '../profile'
import { getRules } from '../rules'
import { nsmanRelief } from './nsman'

const none: TaxProfile['nsman'] = { status: 'none', activeLastYear: false, wife: false, parent: false }

describe('nsmanRelief', () => {
  it.each<[string, Partial<TaxProfile['nsman']>, number]>([
    ['an inactive NSman', { status: 'nsman' }, 1_500],
    ['an active NSman', { status: 'nsman', activeLastYear: true }, 3_000],
    ['an inactive key appointment holder', { status: 'key-appointment' }, 3_500],
    ['an active key appointment holder', { status: 'key-appointment', activeLastYear: true }, 5_000],
    ['a wife', { wife: true }, 750],
    ['a parent', { parent: true }, 750],
    ['an NSman who is also a parent of one: only the higher', { status: 'nsman', activeLastYear: true, parent: true }, 3_000],
    // IRAS example: a mother whose husband and son are both NSmen gets $750, not $1,500.
    ['a wife who is also a parent of one: one amount, not two', { wife: true, parent: true }, 750],
    ['an NSman who is also a wife: only the higher', { status: 'key-appointment', activeLastYear: true, wife: true }, 5_000],
    ['someone active but not an NSman', { activeLastYear: true }, 0],
  ])('for %s', (_, nsman, amount) => {
    expect(nsmanRelief({ ...none, ...nsman }, getRules(2027))).toBe(amount)
  })
})
