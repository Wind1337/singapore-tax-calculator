import { describe, expect, it } from 'vitest'
import { getRules } from '@/domain/rules'
import { render, screen, userEvent, within } from '@/test/render'
import { TradeOffPanel } from './TradeOffPanel'

async function open(ya: 2026 | 2027 = 2027) {
  const user = userEvent.setup()
  render(<TradeOffPanel rules={getRules(ya)} />)
  expect(screen.queryByRole('table')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'SRS or CPF top-up?' }))
  return screen.getByRole('table')
}

describe('TradeOffPanel', () => {
  it('opens to compare SRS with a CPF top-up, with every figure from the rules', async () => {
    const table = await open()
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(
      expect.arrayContaining(['SRS', 'CPF top-up']),
    )
    expect(within(table).getAllByRole('rowheader').map((cell) => cell.textContent)).toEqual([
      'Annual limit',
      'Interest and returns',
      'Withdrawals',
      'Tax on withdrawals',
      'Who can use it',
    ])
    for (const figure of ['$15,300', '$35,700', '4%', '31 Dec 2027', '5% penalty', '10 years', '$40,000']) {
      expect(table).toHaveTextContent(figure)
    }
  })

  it('states the rules people get wrong: retirement age, the 50% concession, the limit MediSave shares', async () => {
    const table = await open()
    for (const sentence of [
      'Your retirement age is locked in when you make your first contribution (62 before July 2022, 63 up to June 2026, 64 from July 2026).',
      'From your SRS retirement age, only 50% of each withdrawal is taxable.',
      '$8,000 for yourself (across your Special, Retirement and MediSave Accounts) and $8,000 for family. Tax relief stops once your Special or Retirement Account reaches the Full Retirement Sum ($220,400), or your MediSave reaches the Basic Healthcare Sum.',
      'top-ups from 55 go to your Retirement Account',
      'Citizens and PRs only',
    ]) {
      expect(table).toHaveTextContent(sentence)
    }
    expect(screen.getByText(/Cash top-ups are irreversible/)).toBeInTheDocument()
    expect(screen.getByText(/MRSS or MMSS/)).toBeInTheDocument()
  })

  it('uses the figures of the year being shown', async () => {
    const table = await open(2026)
    expect(table).toHaveTextContent('$213,000')
    expect(table).not.toHaveTextContent('$220,400')
  })
})
