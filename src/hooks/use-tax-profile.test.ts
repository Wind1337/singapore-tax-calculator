import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import { useTaxProfile } from './use-tax-profile'

afterEach(() => {
  vi.restoreAllMocks()
})

/** The blank form, opened on YA2027. */
const blank = { ...defaultProfile, ya: 2027 }

describe('useTaxProfile', () => {
  it('starts blank, on the year the page opens on', () => {
    const { result } = renderHook(() => useTaxProfile(2027))
    expect(result.current.profile).toEqual(blank)
  })

  it('merges a patch into the profile', () => {
    const { result } = renderHook(() => useTaxProfile(2027))

    act(() => result.current.update({ monthlySalary: 9000 }))
    act(() => result.current.update({ birthYear: 1990 }))

    expect(result.current.profile).toEqual({ ...blank, monthlySalary: 9000, birthYear: 1990 })
  })

  it('goes back to blank, and to the year it opened on, on reset', () => {
    const { result } = renderHook(() => useTaxProfile(2027))

    act(() => result.current.update({ ya: 2026, monthlySalary: 9000, donations: 500 }))
    act(() => result.current.reset())

    expect(result.current.profile).toEqual(blank)
  })
})
