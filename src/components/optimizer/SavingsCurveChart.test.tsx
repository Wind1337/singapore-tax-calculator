import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildSavingsCurve } from '@/domain/optimizer/savings-curve'
import { withCI } from '@/domain/optimizer/test-helpers'
import { getRules } from '@/domain/rules'
import { act, render, screen } from '@/test/render'
import { scale } from './chart-geometry'
import { SavingsCurveChart } from './SavingsCurveChart'

const curve = buildSavingsCurve(withCI(30_000), getRules(2027))
// jsdom has no layout, so the chart falls back to its default size.
const s = scale(curve, 640, 280)

const originalMatchMedia = window.matchMedia
function preferReducedMotion(reduce: boolean) {
  window.matchMedia = (query: string) =>
    ({
      matches: reduce && query.includes('prefers-reduced-motion'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
    }) as unknown as MediaQueryList
}
afterEach(() => {
  window.matchMedia = originalMatchMedia
})

function marker(container: HTMLElement) {
  return container.querySelector('[data-testid="you-are-here"]')!
}

describe('SavingsCurveChart', () => {
  it('gives every tick its own key, even where rounded tick text repeats (tiny curves)', () => {
    // A curve that tops out under $1: its axis ticks all read "$0".
    const tiny = {
      baselineNetTax: 0.5,
      maxContribution: 0.8,
      points: [
        { contribution: 0, taxSaved: 0, netTax: 0.5 },
        { contribution: 0.8, taxSaved: 0.4, netTax: 0.1 },
      ],
      segments: [{ from: 0, to: 0.8, savingPerDollar: 0.5 }],
      noMoreSavingsAt: null,
    }
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    try {
      render(<SavingsCurveChart curve={tiny} selected={0} />)
      const keyWarnings = error.mock.calls.filter((call) => String(call[0]).includes('same key'))
      expect(keyWarnings).toEqual([])
    } finally {
      error.mockRestore()
    }
  })

  it('is hidden from assistive technology (the segment list is its text alternative)', () => {
    const { container } = render(<SavingsCurveChart curve={curve} selected={0} />)
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  it('labels each rate change and where savings stop, in plain words', () => {
    render(<SavingsCurveChart curve={curve} selected={0} />)
    expect(screen.getByText('From $0: 2¢ per $1')).toBeInTheDocument()
    expect(screen.getByText('No more savings beyond $10,000')).toBeInTheDocument()
  })

  it('formats axis ticks as $10k', () => {
    render(<SavingsCurveChart curve={curve} selected={0} />)
    expect(screen.getByText('$10k')).toBeInTheDocument()
    expect(screen.getByText('$20k')).toBeInTheDocument()
  })

  it('puts "you are here" on the line at the selected amount', () => {
    preferReducedMotion(true)
    const { container } = render(<SavingsCurveChart curve={curve} selected={5_000} />)
    const dot = marker(container)
    expect(Number(dot.getAttribute('cx'))).toBeCloseTo(s.x(5_000))
    expect(Number(dot.getAttribute('cy'))).toBeCloseTo(s.y(100))
  })

  it('jumps straight to a new amount under prefers-reduced-motion', () => {
    preferReducedMotion(true)
    const { container, rerender } = render(<SavingsCurveChart curve={curve} selected={0} />)
    rerender(<SavingsCurveChart curve={curve} selected={10_000} />)
    expect(Number(marker(container).getAttribute('cx'))).toBeCloseTo(s.x(10_000))
  })

  it('never draws the marker off the chart while it glides back from room that is gone', () => {
    preferReducedMotion(false)
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    try {
      const { container, rerender } = render(
        <SavingsCurveChart curve={curve} selected={curve.maxContribution} />,
      )
      // The person logs $15,300 of SRS, which leaves only the two CPF levers.
      const less = buildSavingsCurve({ ...withCI(30_000), srsSoFar: 15_300 }, getRules(2027))
      rerender(<SavingsCurveChart curve={less} selected={less.maxContribution} />)
      for (let ms = 0; ms < 300; ms += 20) {
        expect(Number(marker(container).getAttribute('cx'))).toBeLessThanOrEqual(s.plot.right)
        act(() => {
          vi.advanceTimersByTime(20)
        })
      }
    } finally {
      vi.useRealTimers()
    }
  })

  it('glides to a new amount otherwise', () => {
    preferReducedMotion(false)
    // Animation frames on a clock the test moves, so the glide takes exactly as long as it says
    // and does not depend on how busy the machine is.
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance'] })
    try {
      const { container, rerender } = render(<SavingsCurveChart curve={curve} selected={0} />)
      const at = () => Number(marker(container).getAttribute('cx'))
      expect(at()).toBeCloseTo(s.x(0))

      rerender(<SavingsCurveChart curve={curve} selected={10_000} />)
      act(() => {
        vi.advanceTimersByTime(100)
      })
      // On its way: past the start, short of the target.
      expect(at()).toBeGreaterThan(s.x(0))
      expect(at()).toBeLessThan(s.x(10_000))

      act(() => {
        vi.advanceTimersByTime(200)
      })
      expect(at()).toBeCloseTo(s.x(10_000))
      expect(Number(marker(container).getAttribute('cy'))).toBeCloseTo(s.y(200))
    } finally {
      vi.useRealTimers()
    }
  })
})
