import { Title } from '@mantine/core'
import { describe, expect, it } from 'vitest'
import { render, screen } from '@/test/render'

describe('test render helper', () => {
  // The two tests below are order-dependent on purpose: if the DOM is not
  // cleaned up between tests, the second one sees the first one's heading too.
  it('renders into a clean document (first)', () => {
    render(<Title order={1}>Leak check</Title>)
    expect(screen.getAllByRole('heading')).toHaveLength(1)
  })

  it('renders into a clean document (second)', () => {
    render(<Title order={1}>Leak check</Title>)
    expect(screen.getAllByRole('heading')).toHaveLength(1)
  })

  it('keeps MantineProvider on rerender', () => {
    const { rerender } = render(<Title order={1}>Before</Title>)
    expect(() => rerender(<Title order={1}>After</Title>)).not.toThrow()
    expect(screen.getByRole('heading', { name: 'After' })).toBeInTheDocument()
  })
})
