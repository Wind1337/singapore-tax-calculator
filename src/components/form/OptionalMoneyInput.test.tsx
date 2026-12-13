import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { MAX_MONEY_AMOUNT } from './limits'
import { OptionalMoneyInput } from './OptionalMoneyInput'

function Harness({
  initial = null,
  onChange,
}: {
  initial?: number | null
  onChange: (value: number | null) => void
}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <OptionalMoneyInput
      id="balance"
      label="Balance"
      placeholder="Not sure"
      value={value}
      onChange={(next) => {
        onChange(next)
        setValue(next)
      }}
    />
  )
}

describe('OptionalMoneyInput', () => {
  it('shows a blank field with its placeholder when there is no value', () => {
    render(<Harness onChange={() => {}} />)
    const input = screen.getByLabelText('Balance')
    expect(input).toHaveValue('')
    expect(input).toHaveAttribute('placeholder', 'Not sure')
  })

  it('reports null when the field is cleared', async () => {
    const onChange = vi.fn()
    render(<Harness initial={5000} onChange={onChange} />)
    await userEvent.clear(screen.getByLabelText('Balance'))
    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it('reports a typed 0 as 0, not null', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Balance'), '0')
    expect(onChange).toHaveBeenLastCalledWith(0)
  })

  it('reports typed amounts as numbers and never a negative one', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Balance'), '-1500')
    expect(onChange).toHaveBeenLastCalledWith(1500)
    for (const [value] of onChange.mock.calls) {
      expect(value).toBeGreaterThanOrEqual(0)
    }
  })

  it('holds every amount to $999,999,999, however many digits are typed', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Balance'), '99999999999999999999')
    expect(onChange).toHaveBeenLastCalledWith(MAX_MONEY_AMOUNT)
    expect(screen.getByLabelText('Balance')).toHaveValue('$999,999,999')
    for (const [value] of onChange.mock.calls) {
      expect(value).toBeLessThanOrEqual(MAX_MONEY_AMOUNT)
    }
  })
})
