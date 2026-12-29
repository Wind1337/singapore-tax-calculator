import { describe, expect, it, vi } from 'vitest'
import type { Child } from '@/domain/profile'
import { render, screen, userEvent, within } from '@/test/render'
import { ChildrenList } from './ChildrenList'
import { SectionHarness } from '@/test/form-section'

const older: Child = { birthYear: 2015, eligible: true, disabled: false, qcrSharePct: 100 }
const younger: Child = { birthYear: 2019, eligible: true, disabled: false, qcrSharePct: 100 }

function renderTwo() {
  const onUpdate = vi.fn()
  render(<SectionHarness Section={ChildrenList} initial={{ children: [older, younger] }} onUpdate={onUpdate} />)
  return onUpdate
}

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
    const child: Child = { ...older, disabled: true, eligible: false }
    render(<SectionHarness Section={ChildrenList} initial={{ children: [child] }} />)
    const disability = screen.getByRole('switch', { name: 'Has a disability' })

    await user.click(disability)

    expect(disability).not.toBeChecked()
    expect(screen.getByRole('switch', { name: /^Qualifies for relief this year/ })).not.toBeChecked()
  })

  it.each<[string, string | RegExp, Partial<Child>]>([
    ['switch', /^Qualifies for relief this year/, { eligible: false }],
    ['switch', 'Has a disability', { disabled: true }],
    ['radio', '50%', { qcrSharePct: 50 }],
    ['radio', '0%', { qcrSharePct: 0 }],
  ])('puts the %s "%s" in the profile of that child only', async (role, name, patch) => {
    const user = userEvent.setup()
    const onUpdate = renderTwo()
    await user.click(within(screen.getByRole('group', { name: 'Child 2' })).getByRole(role, { name }))
    expect(onUpdate).toHaveBeenLastCalledWith({ children: [older, { ...younger, ...patch }] })
  })

  it('removes the child whose button is pressed', async () => {
    const user = userEvent.setup()
    const onUpdate = renderTwo()
    await user.click(screen.getByRole('button', { name: 'Remove child 2' }))
    expect(onUpdate).toHaveBeenLastCalledWith({ children: [older] })
  })

  it('puts the grandparent switch in the profile, and drops it with the working mother one', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    render(<SectionHarness Section={ChildrenList} initial={{ isWorkingMother: true }} onUpdate={onUpdate} />)
    await user.click(screen.getByRole('switch', { name: /^Grandparent looks after your child/ }))
    expect(onUpdate).toHaveBeenLastCalledWith({ grandparentCaregiver: true })

    await user.click(screen.getByRole('switch', { name: /^Working mother/ }))
    expect(onUpdate).toHaveBeenLastCalledWith({ isWorkingMother: false, grandparentCaregiver: false })
  })

  it('keeps the remaining child mounted in place when an earlier child is removed', async () => {
    const user = userEvent.setup()
    renderTwo()
    const secondInput = within(screen.getByRole('group', { name: 'Child 2' })).getByLabelText(
      'Birth year',
    )
    await user.click(screen.getByRole('button', { name: 'Remove child 1' }))
    expect(screen.getByLabelText('Birth year')).toBe(secondInput)
    expect(screen.getByLabelText('Birth year')).toHaveValue('2019')
  })

  it('moves focus to "Add a child" when a child is removed, as the button pressed may be gone', async () => {
    const user = userEvent.setup()
    renderTwo()
    await user.click(screen.getByRole('button', { name: 'Remove child 2' }))
    expect(screen.getByRole('button', { name: 'Add a child' })).toHaveFocus()
  })
})
