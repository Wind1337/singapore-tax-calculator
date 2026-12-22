import { describe, expect, it } from 'vitest'
import { getRules } from '@/domain/rules'
import { render, screen } from '@/test/render'
import { AlreadyPutInSection } from './AlreadyPutInSection'
import { SectionHarness } from './test-harness'

describe('AlreadyPutInSection', () => {
  it('starts empty, with examples as placeholders', () => {
    render(<SectionHarness Section={AlreadyPutInSection} />)
    const expected: Record<string, string> = {
      'SRS contributions': 'e.g. 5,000',
      'CPF top-up for yourself': 'e.g. 2,000',
      'CPF top-up for family': 'e.g. 2,000',
      'Special Account (SA) balance': 'e.g. 80,000',
    }
    for (const [label, placeholder] of Object.entries(expected)) {
      const input = screen.getByRole('textbox', { name: label })
      expect(input).toHaveValue('')
      expect(input).toHaveAttribute('placeholder', placeholder)
    }
  })

  it('says which of your own CPF accounts count, MediSave included', () => {
    render(<SectionHarness Section={AlreadyPutInSection} />)
    expect(screen.getByLabelText('CPF top-up for yourself')).toHaveAccessibleDescription(
      'Cash top-ups to your own Special, Retirement or MediSave Account.',
    )
  })

  it('says whose CPF counts as family, and the income limit from the year before the top-up', () => {
    render(<SectionHarness Section={AlreadyPutInSection} />)
    expect(screen.getByLabelText('CPF top-up for family')).toHaveAccessibleDescription(
      "Cash top-ups for your or your spouse's parents or grandparents, your spouse, or your siblings. A spouse or sibling must have had income of $8,000 or less in 2025, unless they have a disability.",
    )
  })

  it('explains the Full Retirement Sum room next to the SA balance', () => {
    render(<SectionHarness Section={AlreadyPutInSection} />)
    expect(screen.getByLabelText('Special Account (SA) balance')).toHaveAccessibleDescription(
      'Optional. Top-ups only get tax relief until your SA balance reaches the Full Retirement Sum ($220,400). Enter your current balance, plus any SA money invested through CPFIS, to see how much room is left.',
    )
  })

  it('names the RA from 55, and the Full Retirement Sum of the year being shown', () => {
    render(
      <SectionHarness
        Section={AlreadyPutInSection}
        initial={{ birthYear: 1960, birthMonth: 1 }}
        rules={getRules(2026)}
      />,
    )
    expect(screen.getByLabelText('Retirement Account (RA) balance')).toHaveAccessibleDescription(
      'Optional. Top-ups only get tax relief until your RA balance reaches the Full Retirement Sum ($213,000). Enter your current balance to see how much room is left.',
    )
  })
})
