import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { MAX_MONEY_AMOUNT } from './limits'
import { MoneyInput } from './MoneyInput'

function Harness({
  initial = 0,
  onChange,
  help,
  placeholder,
  max,
}: {
  initial?: number
  onChange: (value: number) => void
  help?: string
  placeholder?: string
  max?: number
}) {
  const [value, setValue] = useState(initial)
  return (
    <MoneyInput
      id="salary"
      label="Monthly salary"
      help={help}
      placeholder={placeholder}
      max={max}
      value={value}
      onChange={(next) => {
        onChange(next)
        setValue(next)
      }}
    />
  )
}

describe('MoneyInput', () => {
  it('has a visible label and optional help text', () => {
    render(<Harness onChange={() => {}} help="Before CPF is deducted" />)
    const input = screen.getByLabelText('Monthly salary')
    expect(input).toHaveAttribute('id', 'salary')
    expect(screen.getByText('Before CPF is deducted')).toBeInTheDocument()
  })

  it('shows the value as dollars with thousands separators', () => {
    render(<Harness initial={7000} onChange={() => {}} />)
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('$7,000')
  })

  it('shows an empty field with its placeholder, not "$0", when the value is 0', () => {
    render(<Harness onChange={() => {}} placeholder="e.g. 6,000" />)
    const input = screen.getByLabelText('Monthly salary')
    expect(input).toHaveValue('')
    expect(input).toHaveAttribute('placeholder', 'e.g. 6,000')
  })

  it('reports typed amounts as numbers', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Monthly salary'), '7000')
    expect(onChange).toHaveBeenLastCalledWith(7000)
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('$7,000')
  })

  it('reports 0 when the field is cleared, and shows the placeholder again', async () => {
    const onChange = vi.fn()
    render(<Harness initial={5000} onChange={onChange} placeholder="e.g. 6,000" />)
    await userEvent.clear(screen.getByLabelText('Monthly salary'))
    expect(onChange).toHaveBeenLastCalledWith(0)
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('')
  })

  it('never reports a negative amount', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Monthly salary'), '-5')
    for (const [value] of onChange.mock.calls) {
      expect(value).toBeGreaterThanOrEqual(0)
    }
  })

  it('never reports NaN for stray characters', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Monthly salary'), 'abc')
    for (const [value] of onChange.mock.calls) {
      expect(Number.isNaN(value)).toBe(false)
    }
  })

  it('holds every amount to $999,999,999, however many digits are typed', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.type(screen.getByLabelText('Monthly salary'), '99999999999999999999')
    expect(MAX_MONEY_AMOUNT).toBe(999_999_999)
    expect(onChange).toHaveBeenLastCalledWith(999_999_999)
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('$999,999,999')
    for (const [value] of onChange.mock.calls) {
      expect(value).toBeLessThanOrEqual(MAX_MONEY_AMOUNT)
    }
  })

  it('holds a pasted amount to the limit too', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    await userEvent.click(screen.getByLabelText('Monthly salary'))
    await userEvent.paste('99999999999999999999')
    for (const [value] of onChange.mock.calls) {
      expect(Number.isFinite(value)).toBe(true)
      expect(value).toBeLessThanOrEqual(MAX_MONEY_AMOUNT)
    }
    expect(screen.getByLabelText('Monthly salary').getAttribute('value') ?? '').not.toMatch(/e\+|\u221e|NaN/i)
  })

  it('does not step the amount with the arrow keys', async () => {
    const onChange = vi.fn()
    render(<Harness initial={5000} onChange={onChange} />)
    await userEvent.click(screen.getByLabelText('Monthly salary'))
    await userEvent.keyboard('{ArrowUp}{ArrowDown}{ArrowDown}')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('$5,000')
  })

  it('holds the amount at a lower max when one is given, and shows it once the field is left', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} max={15_300} />)
    const input = screen.getByLabelText('Monthly salary')
    await userEvent.type(input, '1530099')
    expect(onChange).toHaveBeenLastCalledWith(15_300)
    for (const [value] of onChange.mock.calls) {
      expect(value).toBeLessThanOrEqual(15_300)
    }
    await userEvent.tab()
    expect(input).toHaveValue('$15,300')
  })
})
