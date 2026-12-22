import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { IncomeSection } from './IncomeSection'
import { SectionHarness } from './test-harness'

function renderSection(initial = {}, onUpdate = vi.fn()) {
  render(<SectionHarness Section={IncomeSection} initial={initial} onUpdate={onUpdate} />)
  return onUpdate
}

describe('IncomeSection', () => {
  it('starts empty, with examples as placeholders', () => {
    renderSection()
    const salary = screen.getByLabelText('Monthly salary')
    expect(salary).toHaveValue('')
    expect(salary).toHaveAttribute('placeholder', 'e.g. 6,000')
    expect(screen.getByLabelText('Annual bonus')).toHaveAttribute('placeholder', 'e.g. 12,000')
  })

  it('says the CPF will be estimated from the salary until there is something to estimate', async () => {
    const user = userEvent.setup()
    renderSection()
    const cpf = screen.getByLabelText('Actual employee CPF (optional)')
    expect(cpf).toHaveAttribute('placeholder', 'Estimated from your salary')

    await user.type(screen.getByLabelText('Monthly salary'), '1000')
    expect(cpf).toHaveAttribute('placeholder', 'Estimated: $2,400')

    await user.clear(screen.getByLabelText('Monthly salary'))
    expect(cpf).toHaveAttribute('placeholder', 'Estimated from your salary')
  })

  it('shows the CPF estimate as the placeholder of the optional CPF field, live', async () => {
    const user = userEvent.setup()
    renderSection({ monthlySalary: 8_000, annualBonus: 20_000 })
    const cpf = screen.getByLabelText('Actual employee CPF (optional)')
    expect(cpf).toHaveValue('')
    expect(cpf).toHaveAttribute('placeholder', 'Estimated: $20,400')

    await user.clear(screen.getByLabelText('Monthly salary'))
    await user.type(screen.getByLabelText('Monthly salary'), '1000')
    // 20% of 12 x $1,000, plus 20% of the $20,000 bonus.
    expect(cpf).toHaveAttribute('placeholder', 'Estimated: $6,400')
  })

  it('estimates with the youngest age group until a birth year is entered', () => {
    renderSection({ monthlySalary: 5_000 })
    // 20% of 12 x $5,000, capped by the monthly wage ceiling.
    expect(screen.getByLabelText('Actual employee CPF (optional)')).toHaveAttribute(
      'placeholder',
      'Estimated: $12,000',
    )
  })

  it('estimates by age once a birth year is entered', () => {
    renderSection({ monthlySalary: 5_000, birthYear: 1950, birthMonth: 1 })
    // Over 75 all of 2026: the lower employee rate.
    expect(screen.getByLabelText('Actual employee CPF (optional)')).toHaveAttribute(
      'placeholder',
      'Estimated: $3,000',
    )
  })

  it('has a per month | per year switch that defaults to per month', () => {
    renderSection()
    const period = screen.getByRole('radiogroup', { name: 'Enter your salary' })
    expect(period).toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'per month' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'per year' })).not.toBeChecked()
    expect(screen.getByLabelText('Monthly salary')).toHaveAccessibleDescription(
      'Gross monthly salary before CPF, excluding bonuses.',
    )
  })

  it('shows the yearly salary as the monthly salary times the months employed', async () => {
    const user = userEvent.setup()
    renderSection({ monthlySalary: 8_000 })
    await user.click(screen.getByRole('radio', { name: 'per year' }))

    const annual = screen.getByLabelText('Annual salary')
    expect(annual).toHaveValue('$96,000')
    expect(annual).toHaveAttribute('placeholder', 'e.g. 72,000')
    expect(annual).toHaveAccessibleDescription(
      'Total gross salary for 2026 before CPF, excluding bonuses.',
    )
    expect(screen.queryByLabelText('Monthly salary')).not.toBeInTheDocument()
  })

  it('turns a typed yearly salary into the monthly one', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    renderSection({}, onUpdate)
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    await user.type(screen.getByLabelText('Annual salary'), '120000')
    expect(onUpdate).toHaveBeenLastCalledWith({ monthlySalary: 10_000 })

    await user.click(screen.getByRole('radio', { name: 'per month' }))
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('$10,000')
  })

  it('starts with the months employed empty, meaning the whole year', async () => {
    renderSection({ monthlySalary: 8_000 })
    const months = screen.getByLabelText('Months employed')
    expect(months).toHaveValue('')
    expect(months).toHaveAttribute('placeholder', '12')
    expect(months).toHaveAccessibleDescription(
      'Number of months worked in 2026. Leave blank if you worked the full year.',
    )

    const user = userEvent.setup()
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$96,000')
  })

  it('divides a yearly salary by 12 while the months employed are empty', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    renderSection({}, onUpdate)
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    await user.type(screen.getByLabelText('Annual salary'), '60000')
    expect(onUpdate).toHaveBeenLastCalledWith({ monthlySalary: 5_000 })
  })

  it('does not count a stray first digit when the months typed are too many', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    renderSection({ monthlySalary: 5_000 }, onUpdate)
    const months = screen.getByLabelText('Months employed')
    await user.type(months, '24')
    // "2" was a fine number of months on the way; 24 is not, so it is a full year again at once.
    expect(onUpdate).toHaveBeenLastCalledWith({ monthsEmployed: null })
    expect(months).toHaveValue('24')

    await user.tab()
    expect(months).toHaveValue('')
  })

  it('clears the months employed back to null', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    renderSection({ monthsEmployed: 6 }, onUpdate)
    await user.clear(screen.getByLabelText('Months employed'))
    expect(onUpdate).toHaveBeenLastCalledWith({ monthsEmployed: null })
  })

  it('keeps the yearly salary put when the months employed change, by changing the monthly one', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    renderSection({}, onUpdate)
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    await user.type(screen.getByLabelText('Annual salary'), '60000')
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$60,000')

    await user.type(screen.getByLabelText('Months employed'), '6')
    expect(onUpdate).toHaveBeenLastCalledWith({ monthsEmployed: 6, monthlySalary: 10_000 })
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$60,000')

    // Emptying the field means the whole year again.
    await user.clear(screen.getByLabelText('Months employed'))
    expect(onUpdate).toHaveBeenLastCalledWith({ monthsEmployed: null, monthlySalary: 5_000 })
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$60,000')
  })

  it('keeps a yearly salary that was not typed put too (entered per month first)', async () => {
    const user = userEvent.setup()
    renderSection({ monthlySalary: 8_333.33 })
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$99,999.96')

    await user.type(screen.getByLabelText('Months employed'), '7')
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$99,999.96')
  })

  it('lets the yearly salary follow the months employed when salary is entered per month', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    renderSection({ monthlySalary: 5_000 }, onUpdate)
    await user.type(screen.getByLabelText('Months employed'), '6')
    expect(onUpdate).toHaveBeenLastCalledWith({ monthsEmployed: 6 })

    await user.click(screen.getByRole('radio', { name: 'per year' }))
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$30,000')
  })

  it('divides by the months employed without rounding, so the months add back up to the year', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    renderSection({ monthsEmployed: 7 }, onUpdate)
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    await user.type(screen.getByLabelText('Annual salary'), '50000')
    expect(onUpdate).toHaveBeenLastCalledWith({ monthlySalary: 50_000 / 7 })
  })

  it('shows the monthly salary to at most two decimals, whatever the profile holds', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    await user.type(screen.getByLabelText('Annual salary'), '100000')
    await user.click(screen.getByRole('radio', { name: 'per month' }))
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('$8,333.33')
  })

  it('shows the yearly amount as typed, even when 12 months do not divide it into whole cents', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    const annual = screen.getByLabelText('Annual salary')
    await user.type(annual, '100000')
    await user.tab()
    expect(annual).toHaveValue('$100,000')
  })

  it('reads the yearly field off the monthly salary again when that changes elsewhere', async () => {
    const user = userEvent.setup()
    renderSection()
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    await user.type(screen.getByLabelText('Annual salary'), '120000')
    await user.click(screen.getByRole('radio', { name: 'per month' }))
    await user.clear(screen.getByLabelText('Monthly salary'))
    await user.type(screen.getByLabelText('Monthly salary'), '5000')
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$60,000')
  })

  it("asks for the person's own share of CPF, not their employer's", () => {
    render(<SectionHarness Section={IncomeSection} />)
    expect(screen.getByLabelText('Actual employee CPF (optional)')).toHaveAccessibleDescription(
      "Only your own employee CPF contribution for the year (from your payslips, not your employer's share). Leave blank to use the estimate.",
    )
  })

  it('puts the CPF typed in the profile, in place of the estimate', async () => {
    const user = userEvent.setup()
    const onUpdate = renderSection()
    await user.type(screen.getByLabelText('Actual employee CPF (optional)'), '2000')
    expect(onUpdate).toHaveBeenLastCalledWith({ cpfOverride: 2_000 })
  })
})
