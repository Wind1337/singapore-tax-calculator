import { describe, expect, it } from 'vitest'
import { render, screen } from '@/test/render'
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
})
