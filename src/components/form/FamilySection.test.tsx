import { describe, expect, it } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { FamilySection } from './FamilySection'
import { SectionHarness } from './test-harness'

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

  it('asks a working mother, under Children, whether a grandparent looks after her child', async () => {
    const user = userEvent.setup()
    render(<SectionHarness Section={FamilySection} />)
    expect(screen.queryByRole('switch', { name: /grandparent/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole('switch', { name: /working mother/i }))

    const grandparent = screen.getByRole('switch', { name: /^Grandparent looks after your child/ })
    expect(grandparent).toHaveAccessibleDescription(
      "Applies if your child is 12 or under and cared for by a parent, parent-in-law, grandparent or grandparent-in-law who isn't working (or earns $8,000 or less).",
    )
    const children = screen.getByRole('heading', { level: 3, name: 'Children' })
    const parents = screen.getByRole('heading', { level: 3, name: 'Parents and grandparents' })
    expect(children.compareDocumentPosition(grandparent) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(grandparent.compareDocumentPosition(parents) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
