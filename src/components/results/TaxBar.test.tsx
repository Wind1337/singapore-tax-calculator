import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import { getRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { observerCount, setIntersecting } from '@/test/intersection-observer'
import { render, screen, userEvent } from '@/test/render'
import { TAX_SUMMARY_ID } from './anchors'
import { TaxBar } from './TaxBar'

const rules = getRules(2027)

/** Chargeable income $94,600: tax $5,029.00, and $3,879.00 after $10,000 into SRS. */
const Q: TaxProfile = { ...defaultProfile, monthlySalary: 8_000, annualBonus: 20_000 }
const now = calculateTax(Q, rules)
const planned = calculateTax(Q, rules, 10_000)

/** A stand-in for the tax summary, which the bar watches. */
function addSummary() {
  const summary = document.createElement('div')
  summary.id = TAX_SUMMARY_ID
  document.body.append(summary)
  return summary
}

/** What a screen reader says for a node: its text, leaving out whatever is `aria-hidden`. */
function readAloud(node: Node): string {
  const text = (child: Node): string => {
    if (child instanceof Element && child.getAttribute('aria-hidden') === 'true') return ''
    if (child.nodeType === Node.TEXT_NODE) return child.textContent ?? ''
    return [...child.childNodes].map(text).join('')
  }
  return text(node).replace(/\s+/g, ' ').trim()
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('TaxBar', () => {
  it('is hidden until it knows the summary has left the screen', () => {
    addSummary()
    render(<TaxBar breakdown={now} planned={null} />)
    expect(screen.queryByText('Tax $5,029')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'See savings' })).not.toBeInTheDocument()
  })

  it('stays hidden while the tax summary is in view', () => {
    const summary = addSummary()
    render(<TaxBar breakdown={now} planned={null} />)
    setIntersecting(summary, true)
    expect(screen.queryByText('Tax $5,029')).not.toBeInTheDocument()
  })

  it('shows the tax in whole dollars once the summary is out of view', () => {
    const summary = addSummary()
    render(<TaxBar breakdown={now} planned={null} />)
    setIntersecting(summary, false)
    expect(screen.getByText('Tax $5,029')).toBeInTheDocument()
    expect(screen.queryByText(/with your plan/)).not.toBeInTheDocument()
  })

  it('adds the tax with the plan when there is one', () => {
    const summary = addSummary()
    render(<TaxBar breakdown={now} planned={planned} />)
    setIntersecting(summary, false)
    expect(screen.getByText('Tax $5,029')).toBeInTheDocument()
    expect(screen.getByText('$3,879 with your plan', { exact: false })).toBeInTheDocument()
    expect(screen.getByText('→')).toBeInTheDocument()
  })

  it('reads as a sentence to a screen reader: the arrow is for the eyes only', () => {
    const summary = addSummary()
    render(<TaxBar breakdown={now} planned={planned} />)
    setIntersecting(summary, false)

    expect(screen.getByText('→')).toHaveAttribute('aria-hidden', 'true')
    expect(readAloud(screen.getByText('Tax $5,029'))).toBe(
      'Tax $5,029 would become $3,879 with your plan',
    )
  })

  it('reads just the tax when there is no plan', () => {
    const summary = addSummary()
    render(<TaxBar breakdown={now} planned={null} />)
    setIntersecting(summary, false)
    expect(readAloud(screen.getByText('Tax $5,029'))).toBe('Tax $5,029')
  })

  it('comes and goes as the summary scrolls out of view and back', () => {
    const summary = addSummary()
    render(<TaxBar breakdown={now} planned={null} />)

    setIntersecting(summary, false)
    expect(screen.getByRole('button', { name: 'See savings' })).toBeInTheDocument()
    setIntersecting(summary, true)
    expect(screen.queryByRole('button', { name: 'See savings' })).not.toBeInTheDocument()
    setIntersecting(summary, false)
    expect(screen.getByRole('button', { name: 'See savings' })).toBeInTheDocument()
  })

  it('stops watching when it goes away', () => {
    const summary = addSummary()
    const { unmount } = render(<TaxBar breakdown={now} planned={null} />)
    expect(observerCount(summary)).toBe(1)
    unmount()
    expect(observerCount(summary)).toBe(0)
  })

  it('is always shown where the browser cannot tell whether the summary is in view', () => {
    addSummary()
    vi.stubGlobal('IntersectionObserver', undefined)
    render(<TaxBar breakdown={now} planned={null} />)
    expect(screen.getByText('Tax $5,029')).toBeInTheDocument()
  })

  it('scrolls to the savings section, and moves focus to its heading, when "See savings" is pressed', async () => {
    const summary = addSummary()
    const section = document.createElement('section')
    section.id = 'savings'
    const heading = document.createElement('h2')
    heading.id = 'savings-heading'
    heading.tabIndex = -1
    section.append(heading)
    document.body.append(section)
    const scroll = vi.spyOn(section, 'scrollIntoView')

    render(<TaxBar breakdown={now} planned={null} />)
    setIntersecting(summary, false)
    await userEvent.click(screen.getByRole('button', { name: 'See savings' }))

    expect(scroll).toHaveBeenCalledTimes(1)
    expect(heading).toHaveFocus()
  })
})
