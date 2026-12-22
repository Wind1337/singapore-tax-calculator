import { describe, expect, it } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { NsmanFields } from './NsmanFields'
import { SectionHarness } from './test-harness'

describe('NsmanFields', () => {
  it('asks an NSman about NS activities, in the words of the NS work year', async () => {
    const user = userEvent.setup()
    render(<SectionHarness Section={NsmanFields} />)
    expect(screen.queryByRole('switch', { name: /NS activities/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'NSman status' }))
    await user.click(screen.getByText('NSman', { selector: '[role="option"] *' }))

    expect(
      screen.getByRole('switch', {
        name: 'Completed NS activities (e.g. in-camp training) between 1 Apr 2026 and 31 Mar 2027',
      }),
    ).toBeInTheDocument()
  })
})
