import { describe, expect, it, vi } from 'vitest'
import type { TaxProfile } from '@/domain/profile'
import { render, screen, userEvent } from '@/test/render'
import { OtherReliefsSection } from './OtherReliefsSection'
import { SectionHarness } from './test-harness'

describe('OtherReliefsSection', () => {
  it('starts empty, with examples as placeholders', () => {
    render(<SectionHarness Section={OtherReliefsSection} />)
    const expected: Record<string, string> = {
      'Other reliefs': 'e.g. 2,000',
      Donations: 'e.g. 500',
      'Parenthood Tax Rebate balance': 'e.g. 5,000',
    }
    for (const [label, placeholder] of Object.entries(expected)) {
      const input = screen.getByRole('textbox', { name: label })
      expect(input).toHaveValue('')
      expect(input).toHaveAttribute('placeholder', placeholder)
    }
  })

  it.each<[string, Partial<TaxProfile>]>([
    ['Other reliefs', { otherReliefs: 2_000 }],
    ['Donations', { donations: 2_000 }],
    ['Parenthood Tax Rebate balance', { parenthoodTaxRebateBalance: 2_000 }],
  ])('puts the amount typed into "%s" in the profile', async (label, patch) => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    render(<SectionHarness Section={OtherReliefsSection} onUpdate={onUpdate} />)
    await user.type(screen.getByRole('textbox', { name: label }), '2000')
    expect(onUpdate).toHaveBeenLastCalledWith(patch)
  })

  it('says what belongs under other reliefs, and what does not', () => {
    render(<SectionHarness Section={OtherReliefsSection} />)
    expect(
      screen.getByText(
        "Reliefs this page doesn't cover, such as Life Insurance Relief or Sibling Relief (Disability). Don't include reliefs already handled above, or SRS and CPF top-ups. If you have a disability, your Earned Income Relief is higher: add $3,000 here.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/course fees/i)).not.toBeInTheDocument()
  })

  it('goes by age for the extra Earned Income Relief of someone with a disability', () => {
    render(<SectionHarness Section={OtherReliefsSection} initial={{ birthYear: 1970 }} />)
    expect(screen.getByRole('textbox', { name: 'Other reliefs' })).toHaveAccessibleDescription(
      /is higher: add \$4,000 here\.$/,
    )
  })
})
