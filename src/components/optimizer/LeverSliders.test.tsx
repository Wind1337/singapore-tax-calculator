import { useState } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LeverValues } from '@/domain/optimizer/levers'
import type { LeverCapacity } from '@/domain/results'
import { getRules } from '@/domain/rules'
import { fireEvent, render, screen, userEvent, waitFor } from '@/test/render'
import { LeverSliders } from './LeverSliders'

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
      rules={getRules(2027)}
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

  describe('dragged with a pointer', () => {
    afterEach(() => {
      vi.restoreAllMocks()
    })

    /** Presses on the SRS slider, `share` (0 to 1) of the way along it. */
    function press(share: number) {
      // jsdom lays nothing out, so say how wide the track is.
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 300, 24))
      const slider = screen.getByRole('slider', { name: 'SRS' })
      fireEvent.mouseDown(slider, { clientX: share * 300, clientY: 12 })
      fireEvent.mouseUp(slider)
    }

    it.each([
      ['just over a whole step', 12_645.67],
      ['just under a whole step', 12_680.5],
      ['less than half a step', 40],
      ['a whole number of steps', 15_300],
    ])('reaches all the room at the right-hand end when the room is %s', async (_, srs) => {
      const onChange = vi.fn()
      render(<Harness capacity={{ ...full, srs }} onChange={onChange} />)
      press(1)
      await waitFor(() => expect(onChange).toHaveBeenLastCalledWith({ srs, cpfSelf: 0, cpfFamily: 0 }))
    })

    it('goes back to nothing at the left-hand end, however little room there is', async () => {
      const onChange = vi.fn()
      render(
        <Harness
          capacity={{ ...full, srs: 40 }}
          initial={{ srs: 40, cpfSelf: 0, cpfFamily: 0 }}
          onChange={onChange}
        />,
      )
      press(0)
      await waitFor(() => expect(onChange).toHaveBeenLastCalledWith({ srs: 0, cpfSelf: 0, cpfFamily: 0 }))
    })
  })

  it('shows the cents of the room, when it has any', () => {
    render(<Harness capacity={{ ...full, srs: 12_645.67 }} />)
    expect(screen.getByText('Up to $12,645.67 remaining this year.')).toBeInTheDocument()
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

  it('snaps an amount typed above the lever\'s room to the room, once the field is left', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness capacity={{ ...full, srs: 14_600 }} onChange={onChange} />)
    const amount = screen.getByRole('textbox', { name: 'SRS amount' })
    const slider = screen.getByRole('slider', { name: 'SRS' })

    await user.type(amount, '20000')
    // The value, and so the slider, are held at the room straight away; the field keeps focus.
    expect(onChange).toHaveBeenLastCalledWith({ srs: 14_600, cpfSelf: 0, cpfFamily: 0 })
    expect(slider).toHaveAttribute('aria-valuenow', '14600')
    expect(amount).toHaveFocus()

    await user.tab()
    expect(amount).toHaveValue('$14,600')
    expect(slider).toHaveAttribute('aria-valuenow', '14600')
    for (const [value] of onChange.mock.calls) {
      expect(value.srs).toBeLessThanOrEqual(14_600)
    }
  })

  it('snaps to the room however many more digits are typed, and the text always ends up equal to the value', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness onChange={onChange} />)
    const amount = screen.getByRole('textbox', { name: 'SRS amount' })
    await user.type(amount, '1530099')
    expect(onChange).toHaveBeenLastCalledWith({ srs: 15_300, cpfSelf: 0, cpfFamily: 0 })
    await user.tab()
    expect(amount).toHaveValue('$15,300')
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '15300')

    const cpf = screen.getByRole('textbox', { name: 'CPF top-up (you) amount' })
    await user.type(cpf, '8000900')
    await user.tab()
    expect(cpf).toHaveValue('$8,000')
    expect(onChange).toHaveBeenLastCalledWith({ srs: 15_300, cpfSelf: 8_000, cpfFamily: 0 })
  })

  it('takes an amount below the room digit by digit', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    const amount = screen.getByRole('textbox', { name: 'SRS amount' })
    await user.type(amount, '5')
    expect(amount).toHaveValue('$5')
    await user.type(amount, '000')
    expect(amount).toHaveValue('$5,000')
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '5000')
    await user.tab()
    expect(amount).toHaveValue('$5,000')
  })

  it('does not step the amount with the arrow keys', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<Harness initial={{ srs: 5_000, cpfSelf: 0, cpfFamily: 0 }} onChange={onChange} />)
    await user.click(screen.getByRole('textbox', { name: 'SRS amount' }))
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowDown}')
    expect(onChange).not.toHaveBeenCalled()
    expect(screen.getByRole('textbox', { name: 'SRS amount' })).toHaveValue('$5,000')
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
    expect(screen.getByText("You've reached this year's SRS contribution limit.")).toBeInTheDocument()
  })

  it('says whose CPF counts as family in a line of its own, not in the narrow column with the room', () => {
    render(<Harness />)
    expect(screen.getAllByText('Up to $8,000 remaining this year.')).toHaveLength(2)
    expect(
      screen.getByText(
        'Applies to parents, parents-in-law, grandparents, grandparents-in-law, spouse or siblings. For a spouse or sibling, their 2025 income must be $8,000 or less (unless they have a disability).',
      ),
    ).toBeInTheDocument()
  })

  it('says why your own CPF slider is gone, and that MediSave still counts, at the Full Retirement Sum', () => {
    render(<Harness capacity={{ ...full, cpfSelf: 0, cpfSelfLimitedByFrs: true, total: 23_300 }} />)
    expect(screen.queryByRole('slider', { name: 'CPF top-up (you)' })).not.toBeInTheDocument()
    expect(
      screen.getByText(
        "Your Special Account (SA) has reached the Full Retirement Sum, so topping it up won't qualify for tax relief. You can still get relief from cash top-ups to your own MediSave up to the Basic Healthcare Sum, though MediSave room isn't calculated here.",
      ),
    ).toBeInTheDocument()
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
        'Up to $3,000 remaining before your Retirement Account (RA) hits the Full Retirement Sum.',
      ),
    ).toBeInTheDocument()
  })
})
