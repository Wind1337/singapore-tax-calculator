import { describe, expect, it } from 'vitest'
import type { Parent } from '../profile'
import { getRules } from '../rules'
import { grandparentCaregiverRelief, parentRelief } from './parents'

const rules = getRules(2027)

function parent(overrides: Partial<Parent> = {}): Parent {
  return { livingTogether: true, disabled: false, sharePct: 100, ...overrides }
}

describe('parentRelief', () => {
  it('gives the living-together amount', () => {
    expect(parentRelief([parent()], rules)).toBe(9_000)
  })

  it('gives the not-living-together amount', () => {
    expect(parentRelief([parent({ livingTogether: false })], rules)).toBe(5_500)
  })

  it('gives the disability living-together amount', () => {
    expect(parentRelief([parent({ disabled: true })], rules)).toBe(14_000)
  })

  it('gives the disability not-living-together amount', () => {
    expect(parentRelief([parent({ disabled: true, livingTogether: false })], rules)).toBe(10_000)
  })

  it('gives the claimed share', () => {
    expect(parentRelief([parent({ sharePct: 50 })], rules)).toBe(4_500)
  })

  it('adds up each dependant', () => {
    expect(parentRelief([parent(), parent({ livingTogether: false })], rules)).toBe(14_500)
  })

  it('counts only the first maxDependants parents', () => {
    expect(parentRelief([parent(), parent(), parent()], rules)).toBe(18_000)
  })

  it('is zero with no parents', () => {
    expect(parentRelief([], rules)).toBe(0)
  })
})

describe('grandparentCaregiverRelief', () => {
  it('gives the amount to a working mother who claims it', () => {
    expect(grandparentCaregiverRelief(true, true, rules)).toBe(3_000)
  })

  it('is zero for a claimant who is not a working mother', () => {
    expect(grandparentCaregiverRelief(true, false, rules)).toBe(0)
  })

  it('is zero when not claimed', () => {
    expect(grandparentCaregiverRelief(false, true, rules)).toBe(0)
  })
})
