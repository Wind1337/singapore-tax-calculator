import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import { getRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { formatSGD } from '@/lib/format'
import { amounts, openBreakdown, setToday } from '@/test/app'
import { render, screen, userEvent } from '@/test/render'
import App from './App'

beforeEach(() => setToday('2026-12-21'))
afterEach(() => {
  vi.useRealTimers()
})

describe('App salary per year', () => {
  it('takes the salary per year, and recalculates from it', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Monthly salary'), '8000')
    await user.type(screen.getByLabelText('Annual bonus'), '20000')
    expect(screen.getByText('$5,029.00')).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'per year' }))
    const annual = screen.getByLabelText('Annual salary')
    expect(annual).toHaveValue('$96,000')

    await user.clear(annual)
    await user.type(annual, '120000')
    const { netTax } = calculateTax(
      { ...defaultProfile, monthlySalary: 10_000, annualBonus: 20_000 },
      getRules(2027),
    )
    expect(netTax).not.toBe(5_029)
    expect(screen.getByText(formatSGD(netTax, { cents: true }))).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'per month' }))
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('$10,000')
  })

  it('works out to the yearly amount that was typed, to the cent', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    await user.type(screen.getByLabelText('Annual salary'), '100000')
    const table = await openBreakdown(user)

    expect(amounts(table, 'Employment income')).toEqual(['$100,000.00'])
  })

  it('still adds up when the months employed divide it unevenly', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    await user.type(screen.getByLabelText('Annual salary'), '100000')
    await user.type(screen.getByLabelText('Months employed'), '7')
    const table = await openBreakdown(user)

    expect(amounts(table, 'Employment income')).toEqual(['$100,000.00'])
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$100,000')
  })

  it('leaves the tax alone when the arrow keys or focus visit a derived yearly amount above the cap', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Monthly salary'), '99999999999999999999')
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('$999,999,999')
    const taxNow = () => screen.getByText("You'll pay about").nextElementSibling?.textContent
    const taxBefore = taxNow()
    expect(taxBefore).toMatch(/^\$[\d,]+\.\d{2}$/)

    // 12 months of the capped monthly salary is more than the cap, and is what the field shows.
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    const annual = screen.getByLabelText('Annual salary')
    expect(annual).toHaveValue('$11,999,999,988')
    expect(taxNow()).toBe(taxBefore)

    await user.click(annual)
    await user.keyboard('{ArrowUp}')
    expect(taxNow()).toBe(taxBefore)
    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(taxNow()).toBe(taxBefore)
    await user.tab()
    expect(annual).not.toHaveFocus()
    expect(taxNow()).toBe(taxBefore)
    expect(annual).toHaveValue('$11,999,999,988')
  })

  it('keeps every figure finite when an absurdly large salary is typed', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Monthly salary'), '99999999999999999999')
    const page = document.body.textContent ?? ''
    expect(page).toContain("You'll pay about")
    expect(page).not.toMatch(/\u221e|NaN|Infinity|e\+\d/)
    const tax = screen.getByText("You'll pay about").nextElementSibling?.textContent ?? ''
    expect(tax).toMatch(/^\$[\d,]+\.\d{2}$/)
    expect(Number(tax.replace(/[$,]/g, ''))).toBeGreaterThan(0)
    expect(Number.isFinite(Number(tax.replace(/[$,]/g, '')))).toBe(true)
  })
})
