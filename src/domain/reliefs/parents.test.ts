import { describe, expect, it } from 'vitest'
import type { Parent } from '../profile'
import { getRules } from '../rules'
import { grandparentCaregiverRelief, parentRelief } from './parents'

const rules = getRules(2027)
const together: Parent = { livingTogether: true, disabled: false, sharePct: 100 }
const apart: Parent = { ...together, livingTogether: false }

describe('parentRelief', () => {
  it.each<[string, Parent[], number]>([
    ['no parents', [], 0],
    ['one living together', [together], 9_000],
    ['one living apart', [apart], 5_500],
    ['one with a disability, living together', [{ ...together, disabled: true }], 14_000],
    ['one with a disability, living apart', [{ ...apart, disabled: true }], 10_000],
    ['half the claim', [{ ...together, sharePct: 50 }], 4_500],
    ['two, added up', [together, apart], 14_500],
    ['three, of which two count', [together, together, together], 18_000],
  ])('for %s', (_, parents, amount) => {
    expect(parentRelief(parents, rules)).toBe(amount)
  })
})

describe('grandparentCaregiverRelief', () => {
  it('is for a working mother who claims it', () => {
    expect(grandparentCaregiverRelief(true, true, rules)).toBe(3_000)
    expect(grandparentCaregiverRelief(true, false, rules)).toBe(0)
    expect(grandparentCaregiverRelief(false, true, rules)).toBe(0)
  })
})
