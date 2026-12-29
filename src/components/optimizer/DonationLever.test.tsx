import { useState } from 'react'
import { describe, expect, it } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { DonationLever } from './DonationLever'

function Harness({
  saved = 287.5,
  initial = 0,
  rebateKept = 0,
  rebateCovers = false,
}: {
  saved?: number
  initial?: number
  rebateKept?: number
  rebateCovers?: boolean
}) {
  const [extra, setExtra] = useState(initial)
  return (
    <DonationLever
      extra={extra}
      onChange={setExtra}
      saved={saved}
      rebateKept={rebateKept}
      rebateCovers={rebateCovers}
    />
  )
}

describe('DonationLever', () => {
  it('has a heading and an empty field', () => {
    render(<Harness />)
    expect(screen.getByRole('heading', { level: 3, name: 'Or donate to charity' })).toBeInTheDocument()
    expect(screen.getByRole('textbox', { name: 'Extra donations this year' })).toHaveValue('')
  })

  it('says nothing about savings while the extra is $0', () => {
    render(<Harness />)
    expect(screen.queryByText(/^Donating /)).not.toBeInTheDocument()
  })

  it('says what the extra saves, per $1, and the net cost', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.type(screen.getByRole('textbox', { name: 'Extra donations this year' }), '1000')
    expect(
      screen.getByText(
        'Donating $1,000 more saves you $287.50 in tax (28.8¢ per $1), with a net cost of $712.50.',
      ),
    ).toBeInTheDocument()
  })

  it('shows cents in the amount given only when it has cents', () => {
    render(<Harness initial={1000.5} saved={100.05} />)
    expect(
      screen.getByText(
        'Donating $1,000.50 more saves you $100.05 in tax (10¢ per $1), with a net cost of $900.45.',
      ),
    ).toBeInTheDocument()
  })

  it('announces a change politely', () => {
    const { container } = render(<Harness initial={1000} />)
    expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent(/^Donating \$1,000 more/)
  })

  it('reports Parenthood Tax Rebate carried forward when a rebate covers the tax', () => {
    const { unmount } = render(<Harness initial={1000} saved={0} rebateKept={175} rebateCovers />)
    expect(
      screen.getByText(
        'Donating $1,000 more leaves $175.00 more of your Parenthood Tax Rebate for future years.',
      ),
    ).toBeInTheDocument()
    unmount()

    render(<Harness initial={1000} saved={0} rebateKept={0} rebateCovers />)
    expect(
      screen.getByText(
        "Donating $1,000 more won't carry forward any more of your Parenthood Tax Rebate.",
      ),
    ).toBeInTheDocument()
  })

  it('notes extra Parenthood Tax Rebate carried forward alongside tax saved', () => {
    render(<Harness initial={200} saved={29} rebateKept={28.5} />)
    expect(
      screen.getByText(
        'Donating $200 more saves you $29.00 in tax (14.5¢ per $1), with a net cost of $171.00.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'This also leaves $28.50 more of your Parenthood Tax Rebate for future years.',
      ),
    ).toBeInTheDocument()
  })
})
