import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { IntegerInput } from './IntegerInput'

function Harness({
  onChange,
  onClear,
  initial = 1995,
}: {
  onChange: (value: number) => void
  onClear?: () => void
  initial?: number | null
}) {
  const [value, setValue] = useState<number | null>(initial)
  return (
    <IntegerInput
      id="birth-year"
      label="Birth year"
      placeholder="e.g. 1990"
      value={value}
      onChange={(next) => {
        onChange(next)
        setValue(next)
      }}
      onClear={
        onClear &&
        (() => {
          onClear()
          setValue(null)
        })
      }
      min={1900}
      max={2026}
    />
  )
}

describe('IntegerInput', () => {
  it('only passes on values in range while typing', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const input = screen.getByLabelText('Birth year')

    await userEvent.clear(input)
    await userEvent.type(input, '1985')

    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenLastCalledWith(1985)
    expect(input).toHaveValue('1985')
  })

  it('shows the last good value again when the field is left half-typed', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const input = screen.getByLabelText('Birth year')

    await userEvent.clear(input)
    await userEvent.type(input, '19')
    expect(input).toHaveValue('19')

    await userEvent.tab()
    expect(onChange).not.toHaveBeenCalled()
    expect(input).toHaveValue('1995')
  })

  it('shows an empty field with its placeholder when there is no value', () => {
    render(<Harness onChange={() => {}} initial={null} />)
    const input = screen.getByLabelText('Birth year')
    expect(input).toHaveValue('')
    expect(input).toHaveAttribute('placeholder', 'e.g. 1990')
  })

  it('tells the parent when the field is cleared, if it can be cleared', async () => {
    const onChange = vi.fn()
    const onClear = vi.fn()
    render(<Harness onChange={onChange} onClear={onClear} />)
    await userEvent.clear(screen.getByLabelText('Birth year'))

    expect(onClear).toHaveBeenCalledTimes(1)
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByLabelText('Birth year')).toHaveValue('')
  })

  it('keeps the last good value when an empty field is not clearable', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} />)
    const input = screen.getByLabelText('Birth year')
    await userEvent.clear(input)
    expect(onChange).not.toHaveBeenCalled()

    await userEvent.tab()
    expect(input).toHaveValue('1995')
  })

  it('goes back to the number it had when a number too large is typed over it', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} onClear={() => {}} />)
    const input = screen.getByLabelText('Birth year')
    await userEvent.clear(input)
    await userEvent.type(input, '20261')
    expect(onChange.mock.calls).toEqual([[2026], [1995]])

    await userEvent.tab()
    expect(input).toHaveValue('1995')
  })

  it('goes back to the number it had when it is cleared and left half-typed', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} onClear={() => {}} />)
    const input = screen.getByLabelText('Birth year')
    await userEvent.clear(input)
    await userEvent.type(input, '19')
    expect(onChange).not.toHaveBeenCalled()

    await userEvent.tab()
    expect(input).toHaveValue('1995')
  })

  it('takes the number typed next as the one to go back to', async () => {
    const onChange = vi.fn()
    render(<Harness onChange={onChange} onClear={() => {}} />)
    const input = screen.getByLabelText('Birth year')
    await userEvent.clear(input)
    await userEvent.type(input, '1985')
    await userEvent.tab()

    await userEvent.clear(input)
    await userEvent.type(input, '9999')
    await userEvent.tab()
    expect(input).toHaveValue('1985')
  })
})
