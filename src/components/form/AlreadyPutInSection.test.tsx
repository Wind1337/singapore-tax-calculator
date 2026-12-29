import { describe, expect, it, vi } from 'vitest'
import type { TaxProfile } from '@/domain/profile'
import { getRules } from '@/domain/rules'
import { render, screen, userEvent } from '@/test/render'
import { AlreadyPutInSection } from './AlreadyPutInSection'
import { SectionHarness } from '@/test/form-section'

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
      'Cash top-ups for parents, parents-in-law, grandparents, grandparents-in-law, spouse or siblings. For a spouse or sibling, their 2025 income must be $8,000 or less (unless they have a disability).',
    )
  })

  it('explains the Full Retirement Sum room next to the SA balance', () => {
    render(<SectionHarness Section={AlreadyPutInSection} />)
    expect(screen.getByLabelText('Special Account (SA) balance')).toHaveAccessibleDescription(
      'Optional. Tax relief stops once your SA reaches the Full Retirement Sum ($220,400). Enter your current balance, including any SA funds invested under CPFIS, to check your remaining room.',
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
      'Optional. Tax relief stops once your RA reaches the Full Retirement Sum ($213,000). Enter your current balance, including amounts withdrawn from your RA and leaving out interest and government grants, to check your remaining room.',
    )
  })

  it.each<[string, Partial<TaxProfile>]>([
    ['SRS contributions', { srsSoFar: 2_000 }],
    ['CPF top-up for yourself', { cpfTopUpSelfSoFar: 2_000 }],
    ['CPF top-up for family', { cpfTopUpFamilySoFar: 2_000 }],
    ['Special Account (SA) balance', { retirementBalance: 2_000 }],
  ])('puts the amount typed into "%s" in the profile', async (label, patch) => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    render(<SectionHarness Section={AlreadyPutInSection} onUpdate={onUpdate} />)
    await user.type(screen.getByRole('textbox', { name: label }), '2000')
    expect(onUpdate).toHaveBeenLastCalledWith(patch)
  })
})
