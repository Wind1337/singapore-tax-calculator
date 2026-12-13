import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import type { LeverCapacity } from '@/domain/results'
import { render, screen, userEvent } from '@/test/render'
import { LeverSliders } from './LeverSliders'
import type { LeverValues } from './LeverSliders'

const full: LeverCapacity = {
  srs: 15_300,
  cpfSelf: 8_000,
  cpfFamily: 8_000,
  cpfSelfLimitedByFrs: false,
  reliefCapHeadroom: 79_000,
  total: 31_300,
}

function Harness({
  capacity = full,
  initial = { srs: 0, cpfSelf: 0, cpfFamily: 0 },
  onChange = () => {},
  retirementLabel = 'Special Account (SA)',
}: {
  capacity?: LeverCapacity
  initial?: LeverValues
  onChange?: (value: LeverValues) => void
  retirementLabel?: string
}) {
  const [value, setValue] = useState(initial)
  return (
    <LeverSliders
      capacity={capacity}
      value={value}
      retirementLabel={retirementLabel}
      onChange={(next) => {
        onChange(next)
        setValue(next)
      }}
    />
  )
}

describe('LeverSliders', () => {
  it('has a slider and an amount field for each lever, bounded by its capacity', () => {
    render(<Harness />)
    const srs = screen.getByRole('slider', { name: 'SRS' })
    expect(srs).toHaveAttribute('aria-valuemax', '15300')
    expect(srs).toHaveAttribute('aria-valuemin', '0')
    expect(screen.getByRole('slider', { name: 'CPF top-up (you)' })).toHaveAttribute(
      'aria-valuemax',
      '8000',
    )
    expect(screen.getByRole('slider', { name: 'CPF top-up (family)' })).toHaveAttribute(
      'aria-valuemax',
      '8000',
    )
    // An amount of $0 is an empty field, not "$0".
    const amount = screen.getByRole('textbox', { name: 'SRS amount' })
    expect(amount).toHaveValue('')
    expect(amount).toHaveAttribute('placeholder', '0')
  })

  it('moves in steps of $100', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)
    screen.getByRole('slider', { name: 'SRS' }).focus()
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith({ srs: 100, cpfSelf: 0, cpfFamily: 0 })
  })

  it('reports an amount typed into the field, and moves the slider to it', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)
    await user.type(screen.getByRole('textbox', { name: 'CPF top-up (you) amount' }), '5000')
    expect(onChange).toHaveBeenLastCalledWith({ srs: 0, cpfSelf: 5_000, cpfFamily: 0 })
    expect(screen.getByRole('slider', { name: 'CPF top-up (you)' })).toHaveAttribute(
      'aria-valuenow',
      '5000',
    )
  })

  it('hides CPF levers that have no room', () => {
    render(<Harness capacity={{ ...full, cpfSelf: 0, cpfFamily: 0, total: 15_300 }} />)
    expect(screen.getByRole('slider', { name: 'SRS' })).toBeInTheDocument()
    expect(screen.queryByRole('slider', { name: /CPF/ })).not.toBeInTheDocument()
    expect(screen.queryByText(/CPF top-up/)).not.toBeInTheDocument()
  })

  it('says when the SRS limit has been reached', () => {
    render(<Harness capacity={{ ...full, srs: 0, total: 16_000 }} />)
    expect(screen.queryByRole('slider', { name: 'SRS' })).not.toBeInTheDocument()
    expect(screen.getByText('You have reached the SRS limit for this year.')).toBeInTheDocument()
  })

  it('explains when the Full Retirement Sum limits your own top-up', () => {
    render(
      <Harness
        capacity={{ ...full, cpfSelf: 3_000, cpfSelfLimitedByFrs: true }}
        retirementLabel="Retirement Account (RA)"
      />,
    )
    expect(
      screen.getByText(
        'Up to $3,000, limited by Full Retirement Sum room in your Retirement Account (RA).',
      ),
    ).toBeInTheDocument()
  })
})
