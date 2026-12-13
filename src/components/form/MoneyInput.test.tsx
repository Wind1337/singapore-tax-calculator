import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { MoneyInput } from './MoneyInput'

function Harness({
  initial = 0,
  onChange,
  help,
  placeholder,
}: {
  initial?: number
  onChange: (value: number) => void
  help?: string
  placeholder?: string
}) {
  const [value, setValue] = useState(initial)
  return (
    <MoneyInput
      id="salary"
      label="Monthly salary"
      help={help}
      placeholder={placeholder}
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
})
