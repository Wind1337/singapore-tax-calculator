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

  it('names the Full Retirement Sum of the year being shown', () => {
    render(
      <SectionHarness
        Section={AlreadyPutInSection}
        initial={{ birthYear: 1960, birthMonth: 1 }}
        rules={getRules(2026)}
      />,
    )
    expect(screen.getByLabelText('Retirement Account (RA) balance')).toHaveAccessibleDescription(
      /Full Retirement Sum \(\$213,000\)/,
    )
  })
})
