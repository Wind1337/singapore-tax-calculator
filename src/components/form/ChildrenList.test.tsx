import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { ChildrenList } from './ChildrenList'
import { SectionHarness } from './test-harness'

describe('ChildrenList', () => {
  it('adds a child with an empty birth year that shows an example', async () => {
    const user = userEvent.setup()
    render(<SectionHarness Section={ChildrenList} />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))

    const birthYear = screen.getByLabelText('Birth year')
    expect(birthYear).toHaveValue('')
    expect(birthYear).toHaveAttribute('placeholder', 'e.g. 2018')
  })

  it('removes a child', async () => {
    const user = userEvent.setup()
    render(<SectionHarness Section={ChildrenList} />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    expect(screen.getByRole('group', { name: 'Child 1' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove child 1' }))
    expect(screen.queryByRole('group', { name: 'Child 1' })).not.toBeInTheDocument()
  })

  it('says which children qualify, and links the help on sharing the relief to its control', async () => {
    const user = userEvent.setup()
    render(<SectionHarness Section={ChildrenList} />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))

    expect(
      screen.getByText(
        'Unmarried, with income of $8,000 or less, and either under 16 at any point in 2026 or studying full-time. Children with a disability qualify regardless of age or income.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('radiogroup', { name: 'Your share of the child relief' }),
    ).toHaveAccessibleDescription(/Choose 50% if you and your spouse split it/)
  })

  it("sets a child's birth year, and clears it back to null", async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    render(<SectionHarness Section={ChildrenList} onUpdate={onUpdate} />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    expect(onUpdate.mock.lastCall?.[0].children).toEqual([expect.objectContaining({ birthYear: null })])

    const birthYear = screen.getByLabelText('Birth year')
    await user.type(birthYear, '2019')
    expect(onUpdate.mock.lastCall?.[0].children).toEqual([expect.objectContaining({ birthYear: 2019 })])

    await user.clear(birthYear)
    expect(onUpdate.mock.lastCall?.[0].children).toEqual([expect.objectContaining({ birthYear: null })])
  })

  it('turns "Qualifies for relief" on when a disability is switched on', async () => {
    const user = userEvent.setup()
    render(<SectionHarness Section={ChildrenList} />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))

    const qualifies = screen.getByRole('switch', { name: /^Qualifies for relief this year/ })
    await user.click(qualifies)
    expect(qualifies).not.toBeChecked()

    await user.click(screen.getByRole('switch', { name: 'Has a disability' }))
    expect(qualifies).toBeChecked()
  })

  it('leaves "Qualifies for relief" as it was when a disability is switched off', async () => {
    const user = userEvent.setup()
    render(<SectionHarness Section={ChildrenList} />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    const disability = screen.getByRole('switch', { name: 'Has a disability' })

    await user.click(disability)
    await user.click(disability)

    expect(disability).not.toBeChecked()
    expect(screen.getByRole('switch', { name: /^Qualifies for relief this year/ })).toBeChecked()
  })
})
