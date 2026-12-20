import { describe, expect, it } from 'vitest'
import { amounts, enterBiggerIncome, enterIncome, openBreakdown } from '@/test/app'
import { setIntersecting } from '@/test/intersection-observer'
import { render, screen, userEvent, within } from '@/test/render'
import App from './App'

type User = ReturnType<typeof userEvent.setup>

describe('App plan', () => {
  it('shows the breakdown as one column while there is no plan', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterBiggerIncome(user)
    const table = await openBreakdown(user)

    expect(within(table).queryByRole('columnheader')).not.toBeInTheDocument()
    expect(amounts(table, 'Net tax')).toEqual(['$5,029.00'])
  })

  it('sets the breakdown now beside the breakdown with the plan once a slider has moved', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterBiggerIncome(user)
    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')
    const table = await openBreakdown(user)

    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Now',
      'With your plan',
    ])
    expect(amounts(table, 'Net tax')).toEqual(['$5,029.00', '$3,879.00'])
    expect(amounts(table, 'Planned SRS / CPF top-up')).toEqual(['—', '$10,000.00'])
  })

  it('counts an extra donation as a plan too', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterBiggerIncome(user)
    await user.type(screen.getByRole('textbox', { name: 'Extra donations this year' }), '1000')
    const table = await openBreakdown(user)

    expect(amounts(table, 'Net tax')).toEqual(['$5,029.00', '$4,741.50'])
    expect(amounts(table, 'Less: donations')).toEqual(['—', '$2,500.00'])
  })

  it('follows the plan as the sliders move, and goes back to one column when it is cleared', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterBiggerIncome(user)
    const table = await openBreakdown(user)
    const srs = screen.getByRole('textbox', { name: 'SRS amount' })

    await user.type(srs, '5000')
    expect(amounts(table, 'Net tax')).toEqual(['$5,029.00', '$4,454.00'])
    await user.clear(srs)
    expect(within(table).queryByRole('columnheader')).not.toBeInTheDocument()
  })

  it('clears the plan with "Reset all inputs"', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterBiggerIncome(user)
    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')
    await user.type(screen.getByRole('textbox', { name: 'Extra donations this year' }), '1000')

    await user.click(screen.getByRole('button', { name: 'Reset all inputs' }))
    await enterBiggerIncome(user)

    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '0')
    expect(screen.getByRole('textbox', { name: 'Extra donations this year' })).toHaveValue('')
    const table = await openBreakdown(user)
    expect(within(table).queryByRole('columnheader')).not.toBeInTheDocument()
    expect(amounts(table, 'Net tax')).toEqual(['$5,029.00'])
  })

  it('keeps the plan within each lever\'s room when the form takes some of it', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterBiggerIncome(user)
    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '15000')
    // Logging $14,000 of SRS already leaves $1,300 of room, so the plan comes down to that.
    await user.type(screen.getByLabelText(/SRS contributions/i), '14000')

    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '1300')
    const table = await openBreakdown(user)
    expect(amounts(table, 'Planned SRS / CPF top-up')).toEqual(['—', '$1,300.00'])
  })

  it('snaps an over-typed SRS amount to the lever\'s room, in the field, the slider and the plan', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterBiggerIncome(user)
    const srs = screen.getByRole('textbox', { name: 'SRS amount' })
    await user.type(srs, '1530099')
    // The slider (and so the plan) are at the room while typing; the field catches up on leaving.
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '15300')
    await user.tab()

    expect(srs).toHaveValue('$15,300')
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '15300')
    const table = await openBreakdown(user)
    expect(amounts(table, 'Planned SRS / CPF top-up')).toEqual(['\u2014', '$15,300.00'])
  })

  it('has a bottom bar that gives the tax now and, with a plan, the tax with it', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterBiggerIncome(user)
    const summary = document.getElementById('tax-summary')!

    // While the tax sentence is on screen, there is no bar.
    setIntersecting(summary, true)
    expect(screen.queryByRole('button', { name: 'See savings' })).not.toBeInTheDocument()

    setIntersecting(summary, false)
    expect(screen.getByText('Tax $5,029')).toBeInTheDocument()
    expect(screen.queryByText(/with your plan/)).not.toBeInTheDocument()

    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')
    expect(screen.getByText('$3,879 with your plan', { exact: false })).toBeInTheDocument()
  })

  describe('when the top-ups would save nothing', () => {
    /** $8,000 a month and a $20,000 bonus, $10,000 of SRS planned, then $60,000 of other reliefs. */
    async function planThenReachTheReliefCap(user: User) {
      await enterBiggerIncome(user)
      await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')
      await user.type(screen.getByRole('textbox', { name: 'Other reliefs' }), '60000')
    }

    it('leaves the top-ups out of the plan while the sliders are hidden by the relief cap', async () => {
      const user = userEvent.setup()
      render(<App />)
      await planThenReachTheReliefCap(user)

      expect(screen.queryByRole('slider', { name: 'SRS' })).not.toBeInTheDocument()
      expect(
        screen.getByText(
          "Your reliefs are already at the $80,000 cap, so contributing more won't save tax this year.",
        ),
      ).toBeInTheDocument()
      const table = await openBreakdown(user)
      expect(within(table).queryByRole('columnheader')).not.toBeInTheDocument()
      expect(within(table).queryByRole('rowheader', { name: 'Planned SRS / CPF top-up' })).toBeNull()
    })

    it('leaves the top-ups out of the bottom bar too', async () => {
      const user = userEvent.setup()
      render(<App />)
      await planThenReachTheReliefCap(user)
      setIntersecting(document.getElementById('tax-summary')!, false)

      expect(screen.getByText(/^Tax \$\d/)).toBeInTheDocument()
      expect(screen.queryByText(/with your plan/)).not.toBeInTheDocument()
    })

    it('still counts an extra donation while the sliders are hidden', async () => {
      const user = userEvent.setup()
      render(<App />)
      await planThenReachTheReliefCap(user)
      await user.type(screen.getByRole('textbox', { name: 'Extra donations this year' }), '1000')
      const table = await openBreakdown(user)

      expect(within(table).getAllByRole('columnheader')).toHaveLength(2)
      expect(amounts(table, 'Less: donations')).toEqual(['—', '$2,500.00'])
      expect(within(table).queryByRole('rowheader', { name: 'Planned SRS / CPF top-up' })).toBeNull()
    })

    it('gives the top-ups back once there is something to save again', async () => {
      const user = userEvent.setup()
      render(<App />)
      await planThenReachTheReliefCap(user)
      setIntersecting(document.getElementById('tax-summary')!, false)
      expect(screen.queryByRole('slider', { name: 'SRS' })).not.toBeInTheDocument()

      await user.clear(screen.getByRole('textbox', { name: 'Other reliefs' }))

      expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '10000')
      expect(screen.getByText('$3,879 with your plan', { exact: false })).toBeInTheDocument()
      const table = await openBreakdown(user)
      expect(amounts(table, 'Planned SRS / CPF top-up')).toEqual(['—', '$10,000.00'])
    })
  })

  it('has no bottom bar before there is any income, or for a non-resident', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(document.getElementById('tax-summary')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'See savings' })).not.toBeInTheDocument()

    await enterIncome(user)
    await user.click(screen.getByLabelText('Foreigner'))
    await user.click(screen.getByRole('switch', { name: /tax resident/i }))
    expect(screen.queryByRole('button', { name: 'See savings' })).not.toBeInTheDocument()
  })
})
