import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import { useTaxProfile } from './use-tax-profile'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('useTaxProfile', () => {
  it('starts from the blank default profile', () => {
    const { result } = renderHook(() => useTaxProfile())
    expect(result.current.profile).toEqual(defaultProfile)
  })

  it('merges a patch into the profile', () => {
    const { result } = renderHook(() => useTaxProfile())

    act(() => result.current.update({ monthlySalary: 9000 }))
    act(() => result.current.update({ birthYear: 1990 }))

    expect(result.current.profile).toEqual({ ...defaultProfile, monthlySalary: 9000, birthYear: 1990 })
  })

  it('restores the default profile on reset', () => {
    const { result } = renderHook(() => useTaxProfile())

    act(() => result.current.update({ monthlySalary: 9000, donations: 500 }))
    act(() => result.current.reset())

    expect(result.current.profile).toEqual(defaultProfile)
  })

  it('does not change the default profile it starts from', () => {
    const before = structuredClone(defaultProfile)
    const { result } = renderHook(() => useTaxProfile())

    act(() => result.current.update({ monthlySalary: 9000, children: [] }))

    expect(defaultProfile).toEqual(before)
  })

  it('never reads or writes browser storage', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
    const { result, unmount } = renderHook(() => useTaxProfile())

    act(() => result.current.update({ monthlySalary: 1 }))
    act(() => result.current.update({ monthlySalary: 12, annualBonus: 3000 }))
    act(() => result.current.reset())
    unmount()

    expect(setItem).not.toHaveBeenCalled()
    expect(getItem).not.toHaveBeenCalled()
  })

  it('starts afresh on each mount: nothing is remembered', () => {
    const first = renderHook(() => useTaxProfile())
    act(() => first.result.current.update({ monthlySalary: 9000 }))
    first.unmount()

    const { result } = renderHook(() => useTaxProfile())
    expect(result.current.profile).toEqual(defaultProfile)
  })
})
