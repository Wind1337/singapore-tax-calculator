import { describe, expect, it } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import { getRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { render, screen, userEvent, within } from '@/test/render'
import { TaxBreakdownTable } from './TaxBreakdownTable'

const rules = getRules(2027)

/** A citizen / PR born January 1995, earning $6,000 a month plus a $6,000 bonus. */
const P: TaxProfile = {
  ...defaultProfile,
  birthYear: 1995,
  birthMonth: 1,
  monthlySalary: 6_000,
  annualBonus: 6_000,
}

async function open(profile = P) {
  const user = userEvent.setup()
  const breakdown = calculateTax(profile, rules)
  render(<TaxBreakdownTable breakdown={breakdown} rules={rules} />)
  await user.click(screen.getByRole('button', { name: 'How we got this number' }))
  return { breakdown, table: screen.getByRole('table') }
}

describe('TaxBreakdownTable', () => {
  it('starts closed', () => {
    render(<TaxBreakdownTable breakdown={calculateTax(P, rules)} rules={rules} />)
    expect(screen.getByRole('button', { name: 'How we got this number' })).toHaveAttribute(
      'aria-expanded',
      'false',
    )
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('walks from income to net tax, in order, with cents', async () => {
    const { table } = await open({ ...P, monthlySalary: 8_000, annualBonus: 20_000 })
    const rows = within(table).getAllByRole('row')
    const labels = rows.map((row) => within(row).getAllByRole('rowheader')[0].textContent)

    expect(labels[0]).toBe('Employment income')
    expect(labels).toContain('Assessable income')
    expect(labels).toContain('Chargeable income')
    expect(labels).toContain('Tax before rebates')
    expect(labels.at(-1)).toBe('Net tax')
    expect(labels.indexOf('Assessable income')).toBeLessThan(labels.indexOf('Chargeable income'))
    expect(labels.indexOf('Chargeable income')).toBeLessThan(labels.indexOf('Tax before rebates'))

    const net = rows.at(-1)!
    expect(within(net).getByText('$5,029.00')).toBeInTheDocument()
  })

  it('lists the tax in each band under the chargeable income, adding up to the tax before rebates', async () => {
    const { breakdown, table } = await open({ ...P, monthlySalary: 8_000, annualBonus: 20_000 })
    expect(breakdown.chargeableIncome).toBe(94_600)
    const rows = within(table).getAllByRole('row')
    const labels = rows.map((row) => within(row).getAllByRole('rowheader')[0].textContent)

    const bands = [
      ['First $20,000 at 0%', '$0.00'],
      ['Next $10,000 at 2%', '$200.00'],
      ['Next $10,000 at 3.5%', '$350.00'],
      ['Next $40,000 at 7%', '$2,800.00'],
      ['Next $14,600 at 11.5%', '$1,679.00'],
    ]
    for (const [label, amount] of bands) {
      const row = rows[labels.indexOf(label)]
      expect(row, label).toBeDefined()
      expect(within(row).getByText(amount)).toBeInTheDocument()
    }
    // Between the chargeable income and the tax they add up to.
    expect(labels.slice(labels.indexOf('Chargeable income') + 1, labels.indexOf('Tax before rebates'))).toEqual(
      bands.map(([label]) => label),
    )
    expect(within(rows[labels.indexOf('Tax before rebates')]).getByText('$5,029.00')).toBeInTheDocument()
  })

  it('lists only the bands the chargeable income reaches', async () => {
    // Chargeable income is $18,200, inside the 0% band.
    const { breakdown, table } = await open({ ...P, monthlySalary: 2_000, annualBonus: 0 })
    expect(breakdown.chargeableIncome).toBe(18_200)
    const row = within(table).getByRole('rowheader', { name: 'First $18,200 at 0%' }).closest('tr')!
    expect(within(row).getByText('$0.00')).toBeInTheDocument()
    expect(within(table).getAllByRole('rowheader', { name: /\bat \d/ })).toHaveLength(1)
  })

  it('shows cents in a band label when the chargeable income has cents', async () => {
    const { table } = await open({ ...P, monthlySalary: 8_000.01, annualBonus: 20_000 })
    // Chargeable income is $94,600.12, so the last band's slice is $14,600.12.
    expect(within(table).getByRole('rowheader', { name: 'Next $14,600.12 at 11.5%' })).toBeInTheDocument()
  })

  it('lists every relief line from the breakdown', async () => {
    const { breakdown, table } = await open()
    for (const line of breakdown.reliefs.lines) {
      expect(within(table).getByRole('rowheader', { name: line.label })).toBeInTheDocument()
    }
  })

  it('notes the relief cap only when it applies', async () => {
    const { table } = await open()
    expect(within(table).queryByText(/capped at/)).not.toBeInTheDocument()
  })

  it('notes the relief cap when it applies, using the cap from the rules', async () => {
    const { table } = await open({ ...P, otherReliefs: 120_000 })
    expect(within(table).getByText('capped at $80,000')).toBeInTheDocument()
  })

  it('shows the Parenthood Tax Rebate used and lists the assumptions', async () => {
    const { breakdown } = await open({ ...P, parenthoodTaxRebateBalance: 500 })
    expect(screen.getByRole('rowheader', { name: 'Parenthood Tax Rebate' })).toBeInTheDocument()
    expect(breakdown.assumptions.length).toBeGreaterThan(0)
    for (const note of breakdown.assumptions) {
      expect(screen.getByText(note)).toBeInTheDocument()
    }
  })
})

describe('TaxBreakdownTable beside a plan', () => {
  /** $8,000 a month plus a $20,000 bonus: chargeable income $94,600 and tax $5,029.00. */
  const Q: TaxProfile = { ...P, monthlySalary: 8_000, annualBonus: 20_000 }

  async function openBeside(profile: TaxProfile, planned: TaxProfile, extraRelief = 0) {
    const user = userEvent.setup()
    const now = calculateTax(profile, rules)
    const plan = calculateTax(planned, rules, extraRelief)
    render(<TaxBreakdownTable breakdown={now} planned={plan} rules={rules} />)
    await user.click(screen.getByRole('button', { name: 'How we got this number' }))
    const table = screen.getByRole('table')
    return { now, plan, table }
  }

  /** The amount cells of the row with this label. */
  function amounts(table: HTMLElement, label: string): string[] {
    // A row's small print is part of its name, so match on how it starts.
    const row = within(table)
      .getByRole('rowheader', { name: (name) => name.startsWith(label) })
      .closest('tr')!
    return within(row).getAllByRole('cell').map((cell) => cell.textContent ?? '')
  }

  it('has one amount column, and no column headings, with no plan', async () => {
    const { table } = await open(Q)
    expect(within(table).queryAllByRole('columnheader')).toHaveLength(0)
    for (const row of within(table).getAllByRole('row')) {
      expect(within(row).queryAllByRole('cell').length).toBeLessThanOrEqual(1)
    }
  })

  it('has one amount column when the plan is null', async () => {
    const user = userEvent.setup()
    render(<TaxBreakdownTable breakdown={calculateTax(Q, rules)} planned={null} rules={rules} />)
    await user.click(screen.getByRole('button', { name: 'How we got this number' }))
    expect(within(screen.getByRole('table')).queryAllByRole('columnheader')).toHaveLength(0)
  })

  it('heads two amount columns "Now" and "With your plan"', async () => {
    const { table } = await openBeside(Q, Q, 10_000)
    const headings = within(table).getAllByRole('columnheader').map((cell) => cell.textContent)
    expect(headings).toEqual(['Now', 'With your plan'])
  })

  it('sets the net tax now beside the net tax with the plan', async () => {
    const { table } = await openBeside(Q, Q, 10_000)
    expect(amounts(table, 'Net tax')).toEqual(['$5,029.00', '$3,879.00'])
    expect(amounts(table, 'Employment income')).toEqual(['$116,000.00', '$116,000.00'])
  })

  it('shows the planned top-up on the plan side only', async () => {
    const { table } = await openBeside(Q, Q, 10_000)
    expect(amounts(table, 'Planned SRS / CPF top-up')).toEqual(['—', '$10,000.00'])
    // Every other relief is the same on both sides.
    expect(amounts(table, 'Earned Income Relief')).toEqual(['$1,000.00', '$1,000.00'])
  })

  it('keeps the planned top-up with the other reliefs, before their total', async () => {
    const { table } = await openBeside(Q, Q, 10_000)
    const labels = within(table)
      .getAllByRole('rowheader')
      .map((header) => header.textContent)
    const planned = labels.indexOf('Planned SRS / CPF top-up')
    expect(planned).toBeGreaterThan(labels.indexOf('Less: reliefs'))
    expect(planned).toBeLessThan(labels.indexOf('Total reliefs'))
  })

  it('lines the bands up by where they start, and says where the plan reaches less far', async () => {
    const { now, plan, table } = await openBeside(Q, Q, 10_000)
    expect([now.chargeableIncome, plan.chargeableIncome]).toEqual([94_600, 84_600])
    expect(amounts(table, 'First $20,000 at 0%')).toEqual(['$0.00', '$0.00'])
    expect(amounts(table, 'Next $40,000 at 7%')).toEqual(['$2,800.00', '$2,800.00'])
    // The last band holds $14,600 of income now and $4,600 with the plan.
    const row = within(table).getByRole('rowheader', { name: /^Next \$14,600 at 11\.5%/ }).closest('tr')!
    expect(within(row).getAllByRole('cell').map((cell) => cell.textContent)).toEqual(['$1,679.00', '$529.00'])
    expect(within(row).getByText('Next $4,600 at 11.5% with your plan')).toBeInTheDocument()
  })

  it('shows "—" now for a band only the plan reaches', async () => {
    // The plan pushes income up, which no top-up does; build it by hand to test the union.
    const user = userEvent.setup()
    const low = calculateTax({ ...Q, monthlySalary: 2_000, annualBonus: 0 }, rules)
    render(<TaxBreakdownTable breakdown={low} planned={calculateTax(Q, rules)} rules={rules} />)
    await user.click(screen.getByRole('button', { name: 'How we got this number' }))
    const table = screen.getByRole('table')
    expect(amounts(table, 'Next $10,000 at 2%')).toEqual(['—', '$200.00'])
    // The first band is on both sides, but holds $18,200 of income on one and $20,000 on the other.
    expect(amounts(table, 'First $18,200 at 0%')).toEqual(['$0.00', '$0.00'])
  })

  it('shows the donation deduction in each column when both sides have donations', async () => {
    const { table } = await openBeside({ ...Q, donations: 1_000 }, { ...Q, donations: 1_500 })
    expect(amounts(table, 'Less: donations')).toEqual(['$2,500.00', '$3,750.00'])
  })

  it('shows "—" now for the donations row when only the plan gives', async () => {
    const { table } = await openBeside(Q, { ...Q, donations: 1_000 })
    expect(amounts(table, 'Less: donations')).toEqual(['—', '$2,500.00'])
    expect(amounts(table, 'Net tax')).toEqual(['$5,029.00', '$4,741.50'])
  })

  it('notes the relief cap where only one side reaches it', async () => {
    // Reliefs of $71,400 now; the planned top-up takes the total past the $80,000 cap.
    const { table } = await openBeside({ ...Q, otherReliefs: 50_000 }, { ...Q, otherReliefs: 50_000 }, 20_000)
    expect(within(table).getByText('capped at $80,000 with your plan')).toBeInTheDocument()
  })

  it('notes the relief cap once when both sides reach it', async () => {
    const { table } = await openBeside({ ...Q, otherReliefs: 120_000 }, { ...Q, otherReliefs: 120_000 }, 5_000)
    expect(within(table).getAllByText('capped at $80,000')).toHaveLength(1)
  })

  it('lists the assumptions once', async () => {
    const { now } = await openBeside(Q, Q, 10_000)
    for (const note of now.assumptions) {
      expect(screen.getAllByText(note)).toHaveLength(1)
    }
  })
})

