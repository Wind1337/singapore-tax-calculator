import { describe, expect, it } from 'vitest'
import { getRules } from '../rules'
import { spouseRelief } from './spouse'

const rules = getRules(2027)

describe('spouseRelief', () => {
  it('gives the normal amount when claimed', () => {
    expect(spouseRelief({ claim: true, disabled: false }, rules)).toBe(2_000)
  })

  it('gives the disability amount for a disabled spouse', () => {
    expect(spouseRelief({ claim: true, disabled: true }, rules)).toBe(5_500)
  })

  it('is zero when not claimed', () => {
    expect(spouseRelief({ claim: false, disabled: false }, rules)).toBe(0)
    expect(spouseRelief({ claim: false, disabled: true }, rules)).toBe(0)
  })
})
