import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import { getLeverCapacity } from '@/domain/optimizer/levers'
import { buildSavingsCurve } from '@/domain/optimizer/savings-curve'
import { getRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { render, screen, userEvent } from '@/test/render'
import { SuggestionControls } from './SuggestionControls'

const rules = getRules(2027)

/** Chargeable income $94,600: $8,000 a month plus a $20,000 bonus. */
const P: TaxProfile = {
  ...defaultProfile,
  birthYear: 1995,
  birthMonth: 1,
  monthlySalary: 8_000,
  annualBonus: 20_000,
}

function setup(profile = P, familyAmount?: number) {
  const onApply = vi.fn()
  const capacity = getLeverCapacity(profile, rules, calculateTax(profile, rules))
  const curve = buildSavingsCurve(profile, rules)
  render(
    <SuggestionControls
      capacity={capacity}
      curve={curve}
      familyAmount={familyAmount}
      onApply={onApply}
    />,
  )
  return { onApply, user: userEvent.setup() }
}

describe('SuggestionControls', () => {
  it('has a heading, the goal help and the family note', () => {
    setup()
    expect(screen.getByRole('heading', { level: 3, name: 'Suggest an amount' })).toBeInTheDocument()
    expect(
      screen.getByText(
        'Most tax saved lowers your tax as much as possible. Best rate per $1 stops as soon as your saving per $1 drops.',
      ),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        "Family CPF top-ups aren't included in suggestions since the money goes to someone else. Any family top-up you set below is factored into the total.",
      ),
    ).toBeInTheDocument()
  })

  it('starts on most tax saved with CPF first', () => {
    setup()
    expect(screen.getByRole('radio', { name: 'Most tax saved' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Guaranteed return (CPF first)' })).toBeChecked()
  })

  it('suggests the most tax saved, CPF first, by default', async () => {
    const { onApply, user } = setup()
    await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
    expect(onApply).toHaveBeenCalledTimes(1)
    expect(onApply).toHaveBeenCalledWith({ srs: 15_300, cpfSelf: 8_000, cpfFamily: 0 })
  })

  it('suggests the best rate per $1, SRS first, when asked', async () => {
    const { onApply, user } = setup()
    await user.click(screen.getByRole('radio', { name: 'Best rate per $1' }))
    await user.click(screen.getByRole('radio', { name: 'Flexibility (SRS first)' }))
    await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
    // The first segment ends where chargeable income meets the 7% band: 94,600 - 80,000.
    expect(onApply).toHaveBeenCalledWith({ srs: 14_600, cpfSelf: 0, cpfFamily: 0 })
  })

  it('counts the family amount already chosen towards the target', async () => {
    // Chargeable income $32,600: savings stop after $12,600 in all, $9,600 of it after $3,000 of family.
    const { onApply, user } = setup({ ...P, monthlySalary: 3_500, annualBonus: 0 }, 3_000)
    await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
    expect(onApply).toHaveBeenCalledWith({ srs: 1_600, cpfSelf: 8_000, cpfFamily: 0 })
  })

  it('does nothing until the button is pressed', async () => {
    const { onApply, user } = setup()
    await user.click(screen.getByRole('radio', { name: 'Best rate per $1' }))
    expect(onApply).not.toHaveBeenCalled()
  })

  it('hides the priority control when there is no CPF top-up room', () => {
    setup({ ...P, residency: 'foreigner' })
    expect(screen.queryByRole('radio', { name: /CPF first/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('radio', { name: /SRS first/ })).not.toBeInTheDocument()
    expect(screen.getByRole('radio', { name: 'Most tax saved' })).toBeInTheDocument()
  })

  it('suggests SRS alone for a foreigner', async () => {
    const { onApply, user } = setup({ ...P, residency: 'foreigner' })
    await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
    expect(onApply).toHaveBeenCalledWith({
      srs: Math.min(rules.srs.capForeigner, 94_600),
      cpfSelf: 0,
      cpfFamily: 0,
    })
  })
})

describe('SuggestionControls layout', () => {
  /** The control holding the option named `name`. */
  const controlOf = (name: string) =>
    screen.getByRole('radio', { name }).closest('[role="radiogroup"]') as HTMLElement

  const realMatchMedia = window.matchMedia
  afterEach(() => {
    window.matchMedia = realMatchMedia
  })

  it('stacks each choice as a full-width row on a phone, so no option wraps', () => {
    // The test setup's matchMedia matches nothing, which is the narrowest screen.
    setup()
    for (const name of ['Most tax saved', 'Guaranteed return (CPF first)']) {
      expect(controlOf(name)).toHaveAttribute('data-orientation', 'vertical')
      expect(controlOf(name)).toHaveAttribute('data-full-width')
    }
  })

  it('sets the choices side by side, as wide as their text, on a wider screen', () => {
    window.matchMedia = (query: string) => ({ ...realMatchMedia(query), matches: true })
    setup()
    for (const name of ['Most tax saved', 'Guaranteed return (CPF first)']) {
      expect(controlOf(name)).not.toHaveAttribute('data-orientation', 'vertical')
      expect(controlOf(name)).not.toHaveAttribute('data-full-width')
    }
  })

  it('has no family note for a foreigner, who has no family lever', () => {
    setup({ ...P, residency: 'foreigner' })
    expect(screen.queryByText(/Family CPF top-ups/)).not.toBeInTheDocument()
  })
})
