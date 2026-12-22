import { describe, expect, it } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { ParentsList } from './ParentsList'
import { SectionHarness } from './test-harness'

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
})
