import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import { getRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { formatSGD } from '@/lib/format'
import { setIntersecting } from '@/test/intersection-observer'
import { render, screen, userEvent, within } from '@/test/render'
import App from './App'

type User = ReturnType<typeof userEvent.setup>

/** The form starts blank: enter a $6,000 monthly salary and a $6,000 bonus. */
async function enterIncome(user: User) {
  await user.type(screen.getByLabelText('Monthly salary'), '6000')
  await user.type(screen.getByLabelText('Annual bonus'), '6000')
}

/** The form starts blank: enter $8,000 a month and a $20,000 bonus, which is $5,029.00 in tax. */
async function enterBiggerIncome(user: User) {
  await user.type(screen.getByLabelText('Monthly salary'), '8000')
  await user.type(screen.getByLabelText('Annual bonus'), '20000')
}

async function openBreakdown(user: User) {
  await user.click(screen.getByRole('button', { name: 'How we got this number' }))
  return screen.getByRole('table', { name: 'How your tax is worked out' })
}

/** The amount cells of the row with this label in the breakdown. */
function amounts(table: HTMLElement, label: string): string[] {
  const row = within(table)
    .getByRole('rowheader', { name: (name) => name.startsWith(label) })
    .closest('tr')!
  return within(row).getAllByRole('cell').map((cell) => cell.textContent ?? '')
}

describe('App', () => {
  it('renders the app title with its tagline quote', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Singapore Income Tax Optimiser' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('“Claude, optimise my tax savings. Make no mistakes.”'),
    ).toBeInTheDocument()
  })

  it('says which year it is for, and has no year switch while the earlier year has the same rules', () => {
    render(<App />)
    expect(screen.getByText('For YA2027 (income earned in 2026)')).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: 'Year of Assessment' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('YA2026')).not.toBeInTheDocument()
  })

  it('shows the five form sections and a results region', () => {
    render(<App />)
    for (const name of [
      'About you',
      'Your income',
      'Family',
      'Other reliefs',
      'Already put in this year',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
    expect(screen.getByRole('region', { name: 'Results' })).toBeInTheDocument()
  })

  it('shows an out-of-scope message for a non-resident foreigner', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByText(/only for Singapore tax residents/i)).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Foreigner'))
    await user.click(screen.getByRole('switch', { name: /tax resident/i }))

    expect(screen.getByText(/only for Singapore tax residents/i)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Results' })).not.toBeInTheDocument()
  })

  it('hides CPF fields for foreigners', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByLabelText(/actual employee CPF/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/CPF top-up for yourself/i)).toBeInTheDocument()

    await user.click(screen.getByLabelText('Foreigner'))

    expect(screen.queryByLabelText(/actual employee CPF/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/CPF top-up for yourself/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/SRS contributions/i)).toBeInTheDocument()
  })

  it('labels the retirement balance by age', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByLabelText('Special Account (SA) balance')).toBeInTheDocument()

    const birthYear = screen.getByLabelText('Birth year')
    await user.clear(birthYear)
    await user.type(birthYear, '1960')

    expect(screen.getByLabelText('Retirement Account (RA) balance')).toBeInTheDocument()
  })

  it('describes the reliefs on other reliefs accurately', () => {
    render(<App />)
    expect(
      screen.getByText(
        "Reliefs this page doesn't cover, such as Life Insurance Relief or Sibling Relief (Disability). Don't include reliefs already handled above, or SRS and CPF top-ups.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/course fees/i)).not.toBeInTheDocument()
  })

  it('states the child relief conditions, including the disability exemption', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    expect(
      screen.getByText(
        'Unmarried, and either under 16 at any time in 2026 or studying full-time, with income of $8,000 or less. A child with a disability qualifies at any age and income.',
      ),
    ).toBeInTheDocument()
  })

  it('states the parent relief age, support and disability conditions', () => {
    render(<App />)
    expect(
      screen.getByText(
        "Parents, grandparents and in-laws living in Singapore, aged 55 or older with income of $8,000 or less in 2026. If they have a disability, age and income don't matter. If they don't live with you, you must have spent at least $2,000 supporting them. You can claim for up to 2.",
      ),
    ).toBeInTheDocument()
  })

  it('explains the Full Retirement Sum room next to the SA or RA balance', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(
      screen.getByLabelText('Special Account (SA) balance'),
    ).toHaveAccessibleDescription(
      'Optional. Top-ups only get tax relief until your SA balance reaches the Full Retirement Sum ($220,400). Enter your current balance to see how much room is left.',
    )

    const birthYear = screen.getByLabelText('Birth year')
    await user.clear(birthYear)
    await user.type(birthYear, '1960')
    expect(screen.getByLabelText('Retirement Account (RA) balance')).toHaveAccessibleDescription(
      /until your RA balance reaches the Full Retirement Sum/,
    )
  })

  it('puts the grandparent caregiver switch under Children, with its conditions', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('switch', { name: /working mother/i }))

    const grandparent = screen.getByRole('switch', { name: /^A grandparent looks after my child/ })
    expect(grandparent).toHaveAccessibleDescription(
      'Your child is 12 or under, and a parent or grandparent of you or your husband looks after them without working (or earning $8,000 or less).',
    )
    const children = screen.getByRole('heading', { level: 3, name: 'Children' })
    const parents = screen.getByRole('heading', { level: 3, name: 'Parents and grandparents' })
    expect(children.compareDocumentPosition(grandparent) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(grandparent.compareDocumentPosition(parents) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('links help text to the segmented controls', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    expect(screen.getByRole('radiogroup', { name: 'Your share of the child relief' })).toHaveAccessibleDescription(
      /Choose 50% if you and your spouse split it/,
    )
  })

  it('words the NSman activity question with the NS work year', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByRole('switch', { name: /NS activities/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'NSman status' }))
    await user.click(screen.getByText('NSman', { selector: '[role="option"] *' }))

    expect(
      screen.getByRole('switch', {
        name: 'I did NS activities (e.g. in-camp training) between 1 Apr 2026 and 31 Mar 2027',
      }),
    ).toBeInTheDocument()
  })

  it('adds and removes children and limits parents to two', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    expect(screen.getByRole('group', { name: 'Child 1' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /remove child 1/i }))
    expect(screen.queryByRole('group', { name: 'Child 1' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add a parent' }))
    await user.click(screen.getByRole('button', { name: 'Add a parent' }))
    expect(screen.getByRole('button', { name: 'Add a parent' })).toBeDisabled()
  })

  it('shows the grandparent caregiver switch only for working mothers', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByRole('switch', { name: /grandparent/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('switch', { name: /working mother/i }))
    expect(screen.getByRole('switch', { name: /grandparent/i })).toBeInTheDocument()
  })

  it('resets every input to its default', async () => {
    const user = userEvent.setup()
    render(<App />)
    const salary = screen.getByLabelText('Monthly salary')
    await user.clear(salary)
    await user.type(salary, '9000')
    expect(salary).toHaveValue('$9,000')
    const birthYear = screen.getByLabelText('Birth year')
    await user.type(birthYear, '1960')
    expect(birthYear).toHaveValue('1960')

    await user.click(screen.getByRole('button', { name: 'Reset all inputs' }))
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('')
    expect(screen.getByLabelText('Birth year')).toHaveValue('')
  })

  it('puts the salary back to per month on reset', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    expect(screen.getByLabelText('Annual salary')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reset all inputs' }))
    expect(screen.getByRole('radio', { name: 'per month' })).toBeChecked()
    expect(screen.getByLabelText('Monthly salary')).toBeInTheDocument()
  })

  it('starts with a blank birth year and no tax to show', () => {
    render(<App />)
    expect(screen.getByLabelText('Birth year')).toHaveValue('')
    expect(screen.getByText('Enter your salary to see your tax.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /reduce it with srs/i })).not.toBeInTheDocument()
  })

  it('shows the tax sentence and the optimizer once there is income', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    expect(screen.getByText(/you'll pay about/i)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: /reduce it with srs/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'SRS' })).toBeInTheDocument()
  })

  it('recalculates the tax as the income changes', async () => {
    const user = userEvent.setup()
    render(<App />)
    const salary = screen.getByLabelText('Monthly salary')
    await user.clear(salary)
    await user.type(salary, '8000')
    const bonus = screen.getByLabelText('Annual bonus')
    await user.clear(bonus)
    await user.type(bonus, '20000')

    expect(screen.getByText('$5,029.00')).toBeInTheDocument()
  })

  it('asks for a salary instead of showing the optimizer when there is no income', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.clear(screen.getByLabelText('Monthly salary'))
    await user.clear(screen.getByLabelText('Annual bonus'))

    expect(screen.getByText('Enter your salary to see your tax.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /reduce it with srs/i })).not.toBeInTheDocument()
  })

  it('starts with every money field empty and showing an example', () => {
    render(<App />)
    const salary = screen.getByLabelText('Monthly salary')
    expect(salary).toHaveValue('')
    expect(salary).toHaveAttribute('placeholder', 'e.g. 6,000')
    expect(screen.getByLabelText('Annual bonus')).toHaveValue('')
    const months = screen.getByLabelText('Months employed')
    expect(months).toHaveValue('')
    expect(months).toHaveAttribute('placeholder', '12')
    expect(screen.getByText('Enter your salary to see your tax.')).toBeInTheDocument()
  })

  it('shows the CPF estimate as a hint in the optional CPF field, not as a value', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Monthly salary'), '8000')
    await user.type(screen.getByLabelText('Annual bonus'), '20000')

    const cpf = screen.getByLabelText('Actual employee CPF (optional)')
    expect(cpf).toHaveValue('')
    expect(cpf).toHaveAttribute('placeholder', '$20,400, our estimate')
  })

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

  it('says a Parenthood Tax Rebate covers the tax when it is big enough', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Monthly salary'), '8000')
    await user.type(screen.getByLabelText('Annual bonus'), '20000')
    await user.type(screen.getByLabelText('Parenthood Tax Rebate balance'), '10000')

    expect(screen.getByText('$0.00')).toBeInTheDocument()
    expect(
      screen.getByText("in tax for YA2027. Your Parenthood Tax Rebate covers this year's tax."),
    ).toBeInTheDocument()
  })

  it('lets the birth year be cleared again, back to an unknown age', async () => {
    const user = userEvent.setup()
    render(<App />)
    const birthYear = screen.getByLabelText('Birth year')
    await user.type(birthYear, '1960')
    expect(screen.getByLabelText('Retirement Account (RA) balance')).toBeInTheDocument()

    await user.clear(birthYear)
    expect(screen.getByLabelText('Special Account (SA) balance')).toBeInTheDocument()
  })

  it('adds a child with no birth year filled in', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    const group = screen.getByRole('group', { name: 'Child 1' })
    expect(within(group).getByLabelText('Birth year')).toHaveValue('')
  })

  it('turns "Qualifies" on for a child when "Has a disability" is switched on', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    const qualifies = screen.getByRole('switch', { name: /^Qualifies for relief this year/ })
    await user.click(qualifies)
    expect(qualifies).not.toBeChecked()

    await user.click(screen.getByRole('switch', { name: 'Has a disability' }))
    expect(qualifies).toBeChecked()
  })

  it('offers the two reference accordions below the optimizer', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    expect(screen.getByRole('button', { name: 'How we got this number' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'SRS or CPF top-up?' })).toBeInTheDocument()
  })

  it('has a bottom bar that jumps to the savings and a footer with the sources', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    setIntersecting(document.getElementById('tax-summary')!, false)
    expect(screen.getByRole('button', { name: 'See savings' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Sources: listed at the top of each file in src\/domain\/rules\//)
  })

  it('leaves out the optimizer and deadline for a non-resident foreigner', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByLabelText('Foreigner'))
    await user.click(screen.getByRole('switch', { name: /tax resident/i }))

    expect(screen.queryByText(/days left|Last day|has passed/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'See savings' })).not.toBeInTheDocument()
  })

  it('hides the CPF sliders for a foreign tax resident', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    expect(screen.getByRole('slider', { name: 'CPF top-up (you)' })).toBeInTheDocument()
    await user.click(screen.getByLabelText('Foreigner'))
    expect(screen.queryByRole('slider', { name: /CPF/ })).not.toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'SRS' })).toBeInTheDocument()
  })
})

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

describe('App salary per year', () => {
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
})

describe('App colour scheme and trust', () => {
  it('has the Auto | Light | Dark control in the header, and it recolours the page', async () => {
    const user = userEvent.setup()
    render(<App />)
    const header = screen.getByRole('banner')
    const group = within(header).getByRole('radiogroup', { name: 'Colour scheme' })

    await user.click(within(group).getByRole('radio', { name: 'Dark' }))
    expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'dark')
  })

  it('offers the trust FAQ in the reference row even before any income is entered', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByRole('button', { name: 'How we got this number' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Why should I trust this with my numbers?' }))
    expect(screen.getByText(/Close the tab and your numbers are gone\./)).toBeInTheDocument()
  })

  it('keeps the trust FAQ with the other two reference accordions once there is income', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    expect(screen.getByRole('button', { name: 'How we got this number' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'SRS or CPF top-up?' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Why should I trust this with my numbers?' }),
    ).toBeInTheDocument()
  })
})

describe('App privacy', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'sendBeacon')
  })

  it('stores and sends nothing while a person types, slides, takes a suggestion and changes theme', async () => {
    const user = userEvent.setup()
    const cookieSetter = vi.spyOn(Document.prototype, 'cookie', 'set')
    const storage = [
      vi.spyOn(Storage.prototype, 'setItem'),
      vi.spyOn(Storage.prototype, 'getItem'),
      vi.spyOn(Storage.prototype, 'removeItem'),
    ]
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, 'open')
    const sendBeacon = vi.fn()
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true })
    const webSocket = vi.fn()
    vi.stubGlobal('WebSocket', webSocket)
    const eventSource = vi.fn()
    vi.stubGlobal('EventSource', eventSource)
    const everything = [cookieSetter, ...storage, fetchSpy, xhrOpen, sendBeacon, webSocket, eventSource]

    // The spies do catch what they are watching for.
    window.localStorage.setItem('probe', '1')
    document.cookie = 'probe=1'
    void fetch('/probe')
    expect(storage[0]).toHaveBeenCalledTimes(1)
    expect(cookieSetter).toHaveBeenCalledTimes(1)
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    for (const spy of everything) spy.mockClear()
    window.localStorage.clear()

    render(<App />)
    await enterIncome(user)
    expect(screen.getByRole('slider', { name: 'SRS' })).toBeInTheDocument()

    screen.getByRole('slider', { name: 'SRS' }).focus()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
    await user.click(screen.getByRole('radio', { name: 'Dark' }))
    await user.click(screen.getByRole('radio', { name: 'Light' }))
    await user.click(screen.getByRole('radio', { name: 'Auto' }))

    for (const spy of everything) expect(spy).not.toHaveBeenCalled()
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
