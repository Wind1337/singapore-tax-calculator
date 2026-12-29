import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { useGlide } from './use-glide'

const originalMatchMedia = window.matchMedia

function mockReducedMotion(initial: boolean) {
  let reduced = initial
  const listeners = new Set<(event: MediaQueryListEvent) => void>()
  window.matchMedia = (query: string) =>
    ({
      get matches() {
        return reduced && query.includes('prefers-reduced-motion')
      },
      media: query,
      addEventListener: (_: string, fn: (event: MediaQueryListEvent) => void) => {
        if (query.includes('prefers-reduced-motion')) listeners.add(fn)
      },
      removeEventListener: (_: string, fn: (event: MediaQueryListEvent) => void) => {
        listeners.delete(fn)
      },
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }) as unknown as MediaQueryList

  return (next: boolean) => {
    reduced = next
    act(() => {
      for (const listener of listeners) {
        listener({ matches: next } as MediaQueryListEvent)
      }
    })
  }
}

afterEach(() => {
  window.matchMedia = originalMatchMedia
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('useGlide', () => {
  it('does not schedule animation frames on mount when already at the target', () => {
    mockReducedMotion(false)
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame')

    const { result } = renderHook(() => useGlide(100))

    expect(result.current).toBe(100)
    expect(raf).not.toHaveBeenCalled()
  })

  it('eases smoothly from the previous value to a new target', () => {
    mockReducedMotion(false)
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })

    const { result, rerender } = renderHook(({ target }) => useGlide(target), {
      initialProps: { target: 0 },
    })

    rerender({ target: 100 })
    act(() => {
      vi.advanceTimersByTime(110)
    })
    expect(result.current).toBeGreaterThan(0)
    expect(result.current).toBeLessThan(100)

    act(() => {
      vi.advanceTimersByTime(150)
    })
    expect(result.current).toBe(100)
  })

  it('cancels an in-flight glide when the target changes mid-way', () => {
    mockReducedMotion(false)
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })

    const { result, rerender } = renderHook(({ target }) => useGlide(target), {
      initialProps: { target: 0 },
    })

    rerender({ target: 100 })
    act(() => {
      vi.advanceTimersByTime(80)
    })
    const mid = result.current
    expect(mid).toBeGreaterThan(0)
    expect(mid).toBeLessThan(100)

    rerender({ target: 20 })
    act(() => {
      vi.advanceTimersByTime(250)
    })
    expect(result.current).toBe(20)
  })

  it('jumps immediately under prefers-reduced-motion and stays synced when reduced motion turns off', () => {
    const setReduced = mockReducedMotion(true)
    const raf = vi.spyOn(globalThis, 'requestAnimationFrame')

    const { result, rerender } = renderHook(({ target }) => useGlide(target), {
      initialProps: { target: 0 },
    })

    rerender({ target: 500 })
    expect(result.current).toBe(500)
    expect(raf).not.toHaveBeenCalled()

    setReduced(false)
    expect(result.current).toBe(500)
    expect(raf).not.toHaveBeenCalled()
  })
})
