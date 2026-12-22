import { describe, expect, it } from 'vitest'
import { getRules } from '@/domain/rules'
import { render, screen, userEvent, within } from '@/test/render'
import { TradeOffPanel } from './TradeOffPanel'

async function open(ya: 2026 | 2027 = 2027) {
  const user = userEvent.setup()
  render(<TradeOffPanel rules={getRules(ya)} />)
  await user.click(screen.getByRole('button', { name: 'SRS or CPF top-up?' }))
  return screen.getByRole('table')
}

describe('TradeOffPanel', () => {
  it('starts closed', () => {
    render(<TradeOffPanel rules={getRules(2027)} />)
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('compares SRS with a CPF top-up in two columns', async () => {
    const table = await open()
    expect(within(table).getByRole('columnheader', { name: 'SRS' })).toBeInTheDocument()
    expect(within(table).getByRole('columnheader', { name: 'CPF top-up' })).toBeInTheDocument()
    for (const row of [
      'Annual limit',
      'Interest and returns',
      'Withdrawals',
      'Tax on withdrawals',
      'Who can use it',
    ]) {
      expect(within(table).getByRole('rowheader', { name: row })).toBeInTheDocument()
    }
  })

  it('reads every figure from the rules', async () => {
    const table = await open()
    const text = table.textContent ?? ''
    expect(text).toContain('$15,300')
    expect(text).toContain('$35,700')
    expect(text).toContain('$8,000')
    expect(text).toContain('$220,400')
    expect(text).toContain('4%')
    expect(text).toContain('31 Dec 2027')
    expect(text).toContain('5% penalty')
    expect(text).toContain('50%')
    expect(text).toContain('10 years')
    expect(text).toContain('$40,000')
  })

  it('says the SRS retirement age depends on when you first contributed, from the rules schedule', async () => {
    const table = await open()
    expect(table.textContent).toContain(
      'Your retirement age is locked in when you make your first contribution (62 before July 2022, 63 up to June 2026, 64 from July 2026).',
    )
    expect(table.textContent).toContain('before your SRS retirement age')
    expect(table.textContent).not.toMatch(/before age \d+/)
  })

  it('does not make the 50% concession depend on spreading withdrawals', async () => {
    const table = await open()
    expect(table.textContent).toContain('From your SRS retirement age, only 50% of each withdrawal is taxable.')
    expect(table.textContent).toContain('over up to 10 years')
    expect(table.textContent).not.toContain('if you spread')
  })

  it('does not say CPF top-ups are only for your own retirement, and covers top-ups after 55', async () => {
    const table = await open()
    expect(screen.queryByText(/for your own retirement/)).not.toBeInTheDocument()
    expect(screen.getByText(/Cash top-ups are irreversible/)).toBeInTheDocument()
    expect(table.textContent).toContain('top-ups from 55 go to your Retirement Account')
  })

  it('does not stop your own CPF relief at the Full Retirement Sum: MediSave shares the limit', async () => {
    const table = await open()
    expect(table.textContent).toContain(
      '$8,000 for yourself (across your Special, Retirement and MediSave Accounts) and $8,000 for family. Tax relief stops once your Special or Retirement Account reaches the Full Retirement Sum ($220,400), or your MediSave reaches the Basic Healthcare Sum.',
    )
  })

  it('uses the other year when the rules change', async () => {
    const table = await open(2026)
    expect(table.textContent).toContain('$213,000')
    expect(table.textContent).not.toContain('$220,400')
  })

  it('says CPF top-ups are for citizens and PRs only, and that matched grants get no relief', async () => {
    const table = await open()
    expect(within(table).getByText(/Citizens and PRs only/)).toBeInTheDocument()
    expect(screen.getByText(/MRSS or MMSS/)).toBeInTheDocument()
  })
})
