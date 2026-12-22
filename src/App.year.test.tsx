import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { amounts, openBreakdown, setToday } from '@/test/app'
import { render, screen, userEvent } from '@/test/render'
import App from './App'

afterEach(() => {
  vi.useRealTimers()
})

describe('App year of assessment', () => {
  it('opens on the year that top-ups made today count for, up to the last day', () => {
    setToday('2026-12-31')
    render(<App />)
    expect(screen.getByText('For YA2027 (income earned in 2026)')).toBeInTheDocument()
    expect(screen.getByText(/^Last day to .* for YA2027/)).toBeInTheDocument()
  })

  it('offers only the new year once the previous one can no longer be filed', () => {
    setToday('2027-04-19')
    render(<App />)
    expect(screen.getByText('For YA2028 (income earned in 2027)')).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: 'Year of Assessment' })).not.toBeInTheDocument()
  })

  describe('from 1 January, while the previous year can still be filed', () => {
    beforeEach(() => setToday('2027-01-01'))

    it('opens on the new year, with the previous one a click away', async () => {
      const user = userEvent.setup()
      render(<App />)
      expect(screen.getByRole('radio', { name: 'YA2028' })).toBeChecked()
      expect(screen.getByText(/^364 days left to .* for YA2028/)).toBeInTheDocument()

      await user.click(screen.getByRole('radio', { name: 'YA2027' }))
      expect(
        screen.getByText(
          'The 31 Dec 2026 deadline for YA2027 has passed. The savings below only show what you could have saved.',
        ),
      ).toBeInTheDocument()

      await user.click(screen.getByRole('radio', { name: 'YA2028' }))
      expect(screen.getByRole('radio', { name: 'YA2028' })).toBeChecked()
    })

    it("works out each year with that year's CPF rates", async () => {
      const user = userEvent.setup()
      render(<App />)
      // 57 in 2027: 19% employee CPF on $5,000 a month in 2027, and 18% in 2026.
      await user.type(screen.getByLabelText('Birth year'), '1970')
      await user.type(screen.getByLabelText('Monthly salary'), '5000')
      const table = await openBreakdown(user)
      expect(amounts(table, 'CPF Relief')).toEqual(['$11,400.00'])

      await user.click(screen.getByRole('radio', { name: 'YA2027' }))
      expect(amounts(table, 'CPF Relief')).toEqual(['$10,800.00'])
    })

    it('gives no relief in the previous year for a child born after it', async () => {
      const user = userEvent.setup()
      render(<App />)
      await user.type(screen.getByLabelText('Monthly salary'), '8000')
      await user.click(screen.getByRole('button', { name: 'Add a child' }))
      await user.type(document.getElementById('child-1-birth-year')!, '2027')
      const table = await openBreakdown(user)
      expect(amounts(table, 'Qualifying Child Relief')).toEqual(['$4,000.00'])

      await user.click(screen.getByRole('radio', { name: 'YA2027' }))
      expect(screen.queryByRole('rowheader', { name: /Qualifying Child Relief/ })).not.toBeInTheDocument()
    })

    it('goes back to the year it opened on when reset', async () => {
      const user = userEvent.setup()
      render(<App />)
      await user.click(screen.getByRole('radio', { name: 'YA2027' }))
      await user.click(screen.getByRole('button', { name: 'Reset all inputs' }))
      expect(screen.getByRole('radio', { name: 'YA2028' })).toBeChecked()
    })
  })
})
