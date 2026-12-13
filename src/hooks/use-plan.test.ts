import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { NO_CONTRIBUTION } from '@/domain/optimizer/levers'
import { usePlan } from './use-plan'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('usePlan', () => {
  it('starts with no top-ups and no extra donation', () => {
    const { result } = renderHook(() => usePlan())
    expect(result.current.plan).toEqual({ levers: NO_CONTRIBUTION, extraDonation: 0 })
  })

  it('holds the lever values and the extra donation separately', () => {
    const { result } = renderHook(() => usePlan())

    act(() => result.current.setLevers({ srs: 10_000, cpfSelf: 2_000, cpfFamily: 0 }))
    expect(result.current.plan).toEqual({
      levers: { srs: 10_000, cpfSelf: 2_000, cpfFamily: 0 },
      extraDonation: 0,
    })

    act(() => result.current.setExtraDonation(500))
    expect(result.current.plan).toEqual({
      levers: { srs: 10_000, cpfSelf: 2_000, cpfFamily: 0 },
      extraDonation: 500,
    })
  })

  it('goes back to no plan on reset', () => {
    const { result } = renderHook(() => usePlan())
    act(() => {
      result.current.setLevers({ srs: 1, cpfSelf: 2, cpfFamily: 3 })
      result.current.setExtraDonation(4)
    })

    act(() => result.current.resetPlan())

    expect(result.current.plan).toEqual({ levers: NO_CONTRIBUTION, extraDonation: 0 })
  })

  it('gives the same setters on every render, so a child effect that calls one does not loop', () => {
    const { result, rerender } = renderHook(() => usePlan())
    const first = result.current
    rerender()
    expect(result.current.setLevers).toBe(first.setLevers)
    expect(result.current.setExtraDonation).toBe(first.setExtraDonation)
    expect(result.current.resetPlan).toBe(first.resetPlan)
  })

  it('never reads or writes browser storage, and starts afresh on each mount', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem')
    const getItem = vi.spyOn(Storage.prototype, 'getItem')
    const first = renderHook(() => usePlan())
    act(() => first.result.current.setExtraDonation(900))
    first.unmount()

    const { result } = renderHook(() => usePlan())
    expect(result.current.plan.extraDonation).toBe(0)
    expect(setItem).not.toHaveBeenCalled()
    expect(getItem).not.toHaveBeenCalled()
  })
})
