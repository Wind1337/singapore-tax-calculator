import { describe, expect, it, vi } from 'vitest'
import { getRules } from '@/domain/rules'
import { render, screen, userEvent } from '@/test/render'
import { AboutYouSection } from './AboutYouSection'
import { SectionHarness } from '@/test/form-section'

describe('AboutYouSection', () => {
  it('starts with empty birth fields that show examples', () => {
    render(<SectionHarness Section={AboutYouSection} />)
    const year = screen.getByLabelText('Birth year')
    expect(year).toHaveValue('')
    expect(year).toHaveAttribute('placeholder', 'e.g. 1990')
    const month = screen.getByRole('combobox', { name: 'Birth month' })
    expect(month).toHaveValue('')
    expect(month).toHaveAttribute('placeholder', 'Month')
  })

  it('asks a foreigner whether they are a tax resident, with the days from the rules', () => {
    const initial = { residency: 'foreigner' as const }
    const { unmount } = render(<SectionHarness Section={AboutYouSection} initial={initial} />)
    expect(
      screen.getByText('Applies if you stayed or worked in Singapore for at least 183 days in 2026.'),
    ).toBeInTheDocument()
    unmount()

    const rules = { ...getRules(2027), taxResidentMinDays: 200 }
    render(<SectionHarness Section={AboutYouSection} initial={initial} rules={rules} />)
    expect(screen.getByText(/at least 200 days in 2026/)).toBeInTheDocument()
  })

  it('sets the birth year, and clears it back to null', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    render(<SectionHarness Section={AboutYouSection} onUpdate={onUpdate} />)
    const year = screen.getByLabelText('Birth year')

    await user.type(year, '1988')
    expect(onUpdate).toHaveBeenLastCalledWith({ birthYear: 1988 })

    await user.clear(year)
    expect(onUpdate).toHaveBeenLastCalledWith({ birthYear: null })
    expect(year).toHaveValue('')
  })

  it('sets the birth month, and clears it back to null with the clear button', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    render(<SectionHarness Section={AboutYouSection} onUpdate={onUpdate} />)

    await user.click(screen.getByRole('combobox', { name: 'Birth month' }))
    await user.click(screen.getByText('March', { selector: '[role="option"] *' }))
    expect(onUpdate).toHaveBeenLastCalledWith({ birthMonth: 3 })
    expect(screen.getByRole('combobox', { name: 'Birth month' })).toHaveValue('March')

    await user.click(screen.getByLabelText('Clear birth month'))
    expect(onUpdate).toHaveBeenLastCalledWith({ birthMonth: null })
    expect(screen.getByRole('combobox', { name: 'Birth month' })).toHaveValue('')
  })

  it('clears the birth month by choosing the chosen month again (no pointer needed)', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    render(
      <SectionHarness Section={AboutYouSection} initial={{ birthMonth: 7 }} onUpdate={onUpdate} />,
    )

    await user.click(screen.getByRole('combobox', { name: 'Birth month' }))
    await user.click(screen.getByText('July', { selector: '[role="option"] *' }))
    expect(onUpdate).toHaveBeenLastCalledWith({ birthMonth: null })
  })

  it('makes a citizen or PR a tax resident again, whatever was answered as a foreigner', async () => {
    const onUpdate = vi.fn()
    const user = userEvent.setup()
    const initial = { residency: 'foreigner' as const, isTaxResident: false }
    render(<SectionHarness Section={AboutYouSection} initial={initial} onUpdate={onUpdate} />)
    await user.click(screen.getByRole('radio', { name: 'Citizen or PR' }))
    expect(onUpdate).toHaveBeenLastCalledWith({ residency: 'citizen-pr', isTaxResident: true })
  })
})
