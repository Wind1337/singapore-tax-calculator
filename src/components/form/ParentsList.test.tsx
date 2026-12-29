import { describe, expect, it, vi } from 'vitest'
import type { Parent } from '@/domain/profile'
import { render, screen, userEvent, within } from '@/test/render'
import { ParentsList } from './ParentsList'
import { SectionHarness } from '@/test/form-section'

const first: Parent = { livingTogether: false, disabled: false, sharePct: 100 }
const second: Parent = { livingTogether: false, disabled: false, sharePct: 0 }

function renderTwo() {
  const onUpdate = vi.fn()
  render(<SectionHarness Section={ParentsList} initial={{ parents: [first, second] }} onUpdate={onUpdate} />)
  return onUpdate
}

describe('ParentsList', () => {
  it('states the age, support and disability conditions', () => {
    render(<SectionHarness Section={ParentsList} />)
    expect(
      screen.getByText(
        "For parents, grandparents, parents-in-law or grandparents-in-law living in Singapore, aged 55 or older with income of $8,000 or less in 2026. The age and income limits don't apply if they have a disability. If they don't live with you, you must have spent at least $2,000 supporting them. You can claim up to 2 dependants.",
      ),
    ).toBeInTheDocument()
  })

  it('takes two parents and no more', async () => {
    const user = userEvent.setup()
    render(<SectionHarness Section={ParentsList} />)
    const add = screen.getByRole('button', { name: 'Add a parent' })
    await user.click(add)
    expect(add).toBeEnabled()
    await user.click(add)
    expect(screen.getByRole('group', { name: 'Parent 2' })).toBeInTheDocument()
    expect(add).toBeDisabled()
  })

  it.each<[string, string, Partial<Parent>]>([
    ['switch', 'Lives with you', { livingTogether: true }],
    ['switch', 'Has a disability', { disabled: true }],
    ['radio', '50%', { sharePct: 50 }],
  ])('puts the %s "%s" in the profile of that parent only', async (role, name, patch) => {
    const user = userEvent.setup()
    const onUpdate = renderTwo()
    await user.click(within(screen.getByRole('group', { name: 'Parent 2' })).getByRole(role, { name }))
    expect(onUpdate).toHaveBeenLastCalledWith({ parents: [first, { ...second, ...patch }] })
  })

  it('removes the parent whose button is pressed', async () => {
    const user = userEvent.setup()
    const onUpdate = renderTwo()
    await user.click(screen.getByRole('button', { name: 'Remove parent 2' }))
    expect(onUpdate).toHaveBeenLastCalledWith({ parents: [first] })
  })

  it('keeps the remaining parent mounted in place when an earlier parent is removed', async () => {
    const user = userEvent.setup()
    renderTwo()
    const secondSwitch = within(screen.getByRole('group', { name: 'Parent 2' })).getByRole(
      'switch',
      { name: 'Lives with you' },
    )
    await user.click(screen.getByRole('button', { name: 'Remove parent 1' }))
    expect(screen.getByRole('switch', { name: 'Lives with you' })).toBe(secondSwitch)
  })

  it('moves focus to "Add a parent" when a parent is removed, as the button pressed may be gone', async () => {
    const user = userEvent.setup()
    renderTwo()
    await user.click(screen.getByRole('button', { name: 'Remove parent 2' }))
    expect(screen.getByRole('button', { name: 'Add a parent' })).toHaveFocus()
  })
})
