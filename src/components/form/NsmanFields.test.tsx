import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { NsmanFields } from './NsmanFields'
import { SectionHarness } from '@/test/form-section'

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

  it.each([
    [/^Wife of an NSman/, { wife: true }],
    [/^Parent of an NSman/, { parent: true }],
    [/^Completed NS activities/, { activeLastYear: true }],
  ])('puts the switch "%s" in the profile, and nothing else', async (name, patch) => {
    const nsman = { status: 'nsman' as const, activeLastYear: false, wife: false, parent: false }
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    render(<SectionHarness Section={NsmanFields} initial={{ nsman }} onUpdate={onUpdate} />)
    await user.click(screen.getByRole('switch', { name }))
    expect(onUpdate).toHaveBeenLastCalledWith({ nsman: { ...nsman, ...patch } })
  })

  it('notes that Wife and Parent NSman reliefs apply to Singapore citizens', () => {
    render(<SectionHarness Section={NsmanFields} />)
    expect(screen.getByRole('switch', { name: /^Wife of an NSman/ })).toHaveAccessibleDescription(
      'Applies to Singapore citizens whose husband qualifies for NSman Relief.',
    )
    expect(screen.getByRole('switch', { name: /^Parent of an NSman/ })).toHaveAccessibleDescription(
      'Applies to Singapore citizens whose child qualifies for NSman Relief.',
    )
  })
})
