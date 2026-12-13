import { describe, expect, it, vi } from 'vitest'
import { getRules } from '@/domain/rules'
import { render, screen, userEvent } from '@/test/render'
import { YearControl } from './YearControl'

describe('YearControl', () => {
  it('says which year the figures are for, with no switch, when only one year is offered', () => {
    render(<YearControl years={[2027]} rules={getRules(2027)} onChange={() => {}} />)
    expect(screen.getByText('For YA2027 (income earned in 2026)')).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument()
  })

  it('offers a two-option switch when there are two years to compare', async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<YearControl years={[2026, 2027]} rules={getRules(2027)} onChange={onChange} />)

    const group = screen.getByRole('radiogroup', { name: 'Year of Assessment' })
    expect(group).toHaveAccessibleDescription('Income earned in 2026')
    expect(screen.getByRole('radio', { name: 'YA2027' })).toBeChecked()
    expect(screen.queryByText(/^For YA/)).not.toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'YA2026' }))
    expect(onChange).toHaveBeenCalledWith(2026)
  })

  it('follows the year being shown', () => {
    render(<YearControl years={[2026, 2027]} rules={getRules(2026)} onChange={() => {}} />)
    expect(screen.getByRole('radio', { name: 'YA2026' })).toBeChecked()
    expect(screen.getByRole('radiogroup')).toHaveAccessibleDescription('Income earned in 2025')
  })
})
