import { describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { FamilySection } from './FamilySection'
import { SectionHarness } from '@/test/form-section'

describe('FamilySection', () => {
  it('groups the reliefs by who they are for', () => {
    render(<SectionHarness Section={FamilySection} />)
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'Spouse',
      'Children',
      'Parents and grandparents',
      'National Service',
    ])
  })

  it('hides National Service fields for foreigners', () => {
    render(<SectionHarness Section={FamilySection} initial={{ residency: 'foreigner' }} />)
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'Spouse',
      'Children',
      'Parents and grandparents',
    ])
  })

  it('asks a working mother, under Children, whether a grandparent looks after her child', async () => {
    const user = userEvent.setup()
    render(<SectionHarness Section={FamilySection} />)
    expect(screen.queryByRole('switch', { name: /grandparent/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: /working mother/i }))

    const grandparent = screen.getByRole('switch', { name: /^Grandparent looks after your child/ })
    expect(grandparent).toHaveAccessibleDescription(
      "Applies if your Singapore citizen child is 12 or under (or unmarried with a disability) and cared for by a parent, parent-in-law, grandparent or grandparent-in-law who isn't working (or earns $8,000 or less).",
    )
    const children = screen.getByRole('heading', { level: 3, name: 'Children' })
    const parents = screen.getByRole('heading', { level: 3, name: 'Parents and grandparents' })
    expect(children.compareDocumentPosition(grandparent) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(grandparent.compareDocumentPosition(parents) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('puts each spouse switch in the profile', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    render(<SectionHarness Section={FamilySection} onUpdate={onUpdate} />)
    await user.click(screen.getByRole('switch', { name: /^Claim spouse relief/ }))
    expect(onUpdate).toHaveBeenLastCalledWith({ spouse: { claim: true, disabled: false } })

    await user.click(screen.getByRole('switch', { name: 'Spouse has a disability' }))
    expect(onUpdate).toHaveBeenLastCalledWith({ spouse: { claim: true, disabled: true } })
  })
})
