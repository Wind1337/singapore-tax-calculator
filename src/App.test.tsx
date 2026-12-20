import { afterEach, describe, expect, it, vi } from 'vitest'
import { enterIncome } from '@/test/app'
import { setIntersecting } from '@/test/intersection-observer'
import { render, screen, userEvent, within } from '@/test/render'
import App from './App'


describe('App', () => {
  it('renders the app title with its tagline quote', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Singapore Income Tax Optimiser' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('“Claude, optimise my tax savings. Make no mistakes.”'),
    ).toBeInTheDocument()
  })

  it('says which year it is for, and has no year switch while the earlier year has the same rules', () => {
    render(<App />)
    expect(screen.getByText('For YA2027 (income earned in 2026)')).toBeInTheDocument()
    expect(screen.queryByRole('radiogroup', { name: 'Year of Assessment' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('YA2026')).not.toBeInTheDocument()
  })

  it('shows the five form sections and a results region', () => {
    render(<App />)
    for (const name of [
      'About you',
      'Your income',
      'Family',
      'Other reliefs',
      'Already put in this year',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
    expect(screen.getByRole('region', { name: 'Results' })).toBeInTheDocument()
  })

  it('shows an out-of-scope message for a non-resident foreigner', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByText(/only for Singapore tax residents/i)).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Foreigner'))
    await user.click(screen.getByRole('switch', { name: /tax resident/i }))

    expect(screen.getByText(/only for Singapore tax residents/i)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Results' })).not.toBeInTheDocument()
  })

  it('hides CPF fields for foreigners', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByLabelText(/actual employee CPF/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/CPF top-up for yourself/i)).toBeInTheDocument()

    await user.click(screen.getByLabelText('Foreigner'))

    expect(screen.queryByLabelText(/actual employee CPF/i)).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/CPF top-up for yourself/i)).not.toBeInTheDocument()
    expect(screen.getByLabelText(/SRS contributions/i)).toBeInTheDocument()
  })

  it('labels the retirement balance by age', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.getByLabelText('Special Account (SA) balance')).toBeInTheDocument()

    const birthYear = screen.getByLabelText('Birth year')
    await user.clear(birthYear)
    await user.type(birthYear, '1960')

    expect(screen.getByLabelText('Retirement Account (RA) balance')).toBeInTheDocument()
  })

  it('describes the reliefs on other reliefs accurately', () => {
    render(<App />)
    expect(
      screen.getByText(
        "Reliefs this page doesn't cover, such as Life Insurance Relief or Sibling Relief (Disability). Don't include reliefs already handled above, or SRS and CPF top-ups.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/course fees/i)).not.toBeInTheDocument()
  })

  it('states the child relief conditions, including the disability exemption', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    expect(
      screen.getByText(
        'Unmarried, and either under 16 at any time in 2026 or studying full-time, with income of $8,000 or less. A child with a disability qualifies at any age and income.',
      ),
    ).toBeInTheDocument()
  })

  it('states the parent relief age, support and disability conditions', () => {
    render(<App />)
    expect(
      screen.getByText(
        "Parents, grandparents and in-laws living in Singapore, aged 55 or older with income of $8,000 or less in 2026. If they have a disability, age and income don't matter. If they don't live with you, you must have spent at least $2,000 supporting them. You can claim for up to 2.",
      ),
    ).toBeInTheDocument()
  })

  it('explains the Full Retirement Sum room next to the SA or RA balance', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(
      screen.getByLabelText('Special Account (SA) balance'),
    ).toHaveAccessibleDescription(
      'Optional. Top-ups only get tax relief until your SA balance reaches the Full Retirement Sum ($220,400). Enter your current balance to see how much room is left.',
    )

    const birthYear = screen.getByLabelText('Birth year')
    await user.clear(birthYear)
    await user.type(birthYear, '1960')
    expect(screen.getByLabelText('Retirement Account (RA) balance')).toHaveAccessibleDescription(
      /until your RA balance reaches the Full Retirement Sum/,
    )
  })

  it('puts the grandparent caregiver switch under Children, with its conditions', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('switch', { name: /working mother/i }))

    const grandparent = screen.getByRole('switch', { name: /^A grandparent looks after my child/ })
    expect(grandparent).toHaveAccessibleDescription(
      'Your child is 12 or under, and a parent or grandparent of you or your husband looks after them without working (or earning $8,000 or less).',
    )
    const children = screen.getByRole('heading', { level: 3, name: 'Children' })
    const parents = screen.getByRole('heading', { level: 3, name: 'Parents and grandparents' })
    expect(children.compareDocumentPosition(grandparent) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(grandparent.compareDocumentPosition(parents) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('links help text to the segmented controls', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    expect(screen.getByRole('radiogroup', { name: 'Your share of the child relief' })).toHaveAccessibleDescription(
      /Choose 50% if you and your spouse split it/,
    )
  })

  it('words the NSman activity question with the NS work year', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByRole('switch', { name: /NS activities/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('combobox', { name: 'NSman status' }))
    await user.click(screen.getByText('NSman', { selector: '[role="option"] *' }))

    expect(
      screen.getByRole('switch', {
        name: 'I did NS activities (e.g. in-camp training) between 1 Apr 2026 and 31 Mar 2027',
      }),
    ).toBeInTheDocument()
  })

  it('adds and removes children and limits parents to two', async () => {
    const user = userEvent.setup()
    render(<App />)

    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    expect(screen.getByRole('group', { name: 'Child 1' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /remove child 1/i }))
    expect(screen.queryByRole('group', { name: 'Child 1' })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Add a parent' }))
    await user.click(screen.getByRole('button', { name: 'Add a parent' }))
    expect(screen.getByRole('button', { name: 'Add a parent' })).toBeDisabled()
  })

  it('shows the grandparent caregiver switch only for working mothers', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByRole('switch', { name: /grandparent/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('switch', { name: /working mother/i }))
    expect(screen.getByRole('switch', { name: /grandparent/i })).toBeInTheDocument()
  })

  it('resets every input to its default', async () => {
    const user = userEvent.setup()
    render(<App />)
    const salary = screen.getByLabelText('Monthly salary')
    await user.clear(salary)
    await user.type(salary, '9000')
    expect(salary).toHaveValue('$9,000')
    const birthYear = screen.getByLabelText('Birth year')
    await user.type(birthYear, '1960')
    expect(birthYear).toHaveValue('1960')

    await user.click(screen.getByRole('button', { name: 'Reset all inputs' }))
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('')
    expect(screen.getByLabelText('Birth year')).toHaveValue('')
  })

  it('puts the salary back to per month on reset', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    expect(screen.getByLabelText('Annual salary')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Reset all inputs' }))
    expect(screen.getByRole('radio', { name: 'per month' })).toBeChecked()
    expect(screen.getByLabelText('Monthly salary')).toBeInTheDocument()
  })

  it('starts with a blank birth year and no tax to show', () => {
    render(<App />)
    expect(screen.getByLabelText('Birth year')).toHaveValue('')
    expect(screen.getByText('Enter your salary to see your tax.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /reduce it with srs/i })).not.toBeInTheDocument()
  })

  it('shows the tax sentence and the optimizer once there is income', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    expect(screen.getByText(/you'll pay about/i)).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: /reduce it with srs/i }),
    ).toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'SRS' })).toBeInTheDocument()
  })

  it('recalculates the tax as the income changes', async () => {
    const user = userEvent.setup()
    render(<App />)
    const salary = screen.getByLabelText('Monthly salary')
    await user.clear(salary)
    await user.type(salary, '8000')
    const bonus = screen.getByLabelText('Annual bonus')
    await user.clear(bonus)
    await user.type(bonus, '20000')

    expect(screen.getByText('$5,029.00')).toBeInTheDocument()
  })

  it('asks for a salary instead of showing the optimizer when there is no income', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.clear(screen.getByLabelText('Monthly salary'))
    await user.clear(screen.getByLabelText('Annual bonus'))

    expect(screen.getByText('Enter your salary to see your tax.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /reduce it with srs/i })).not.toBeInTheDocument()
  })

  it('starts with every money field empty and showing an example', () => {
    render(<App />)
    const salary = screen.getByLabelText('Monthly salary')
    expect(salary).toHaveValue('')
    expect(salary).toHaveAttribute('placeholder', 'e.g. 6,000')
    expect(screen.getByLabelText('Annual bonus')).toHaveValue('')
    const months = screen.getByLabelText('Months employed')
    expect(months).toHaveValue('')
    expect(months).toHaveAttribute('placeholder', '12')
    expect(screen.getByText('Enter your salary to see your tax.')).toBeInTheDocument()
  })

  it('shows the CPF estimate as a hint in the optional CPF field, not as a value', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Monthly salary'), '8000')
    await user.type(screen.getByLabelText('Annual bonus'), '20000')

    const cpf = screen.getByLabelText('Actual employee CPF (optional)')
    expect(cpf).toHaveValue('')
    expect(cpf).toHaveAttribute('placeholder', '$20,400, our estimate')
  })

  it('says a Parenthood Tax Rebate covers the tax when it is big enough', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Monthly salary'), '8000')
    await user.type(screen.getByLabelText('Annual bonus'), '20000')
    await user.type(screen.getByLabelText('Parenthood Tax Rebate balance'), '10000')

    expect(screen.getByText('$0.00')).toBeInTheDocument()
    expect(
      screen.getByText("in tax for YA2027. Your Parenthood Tax Rebate covers this year's tax."),
    ).toBeInTheDocument()
  })

  it('lets the birth year be cleared again, back to an unknown age', async () => {
    const user = userEvent.setup()
    render(<App />)
    const birthYear = screen.getByLabelText('Birth year')
    await user.type(birthYear, '1960')
    expect(screen.getByLabelText('Retirement Account (RA) balance')).toBeInTheDocument()

    await user.clear(birthYear)
    expect(screen.getByLabelText('Special Account (SA) balance')).toBeInTheDocument()
  })

  it('adds a child with no birth year filled in', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    const group = screen.getByRole('group', { name: 'Child 1' })
    expect(within(group).getByLabelText('Birth year')).toHaveValue('')
  })

  it('turns "Qualifies" on for a child when "Has a disability" is switched on', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByRole('button', { name: 'Add a child' }))
    const qualifies = screen.getByRole('switch', { name: /^Qualifies for relief this year/ })
    await user.click(qualifies)
    expect(qualifies).not.toBeChecked()

    await user.click(screen.getByRole('switch', { name: 'Has a disability' }))
    expect(qualifies).toBeChecked()
  })

  it('offers the two reference accordions below the optimizer', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    expect(screen.getByRole('button', { name: 'How we got this number' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'SRS or CPF top-up?' })).toBeInTheDocument()
  })

  it('has a bottom bar that jumps to the savings and a footer with the sources', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    setIntersecting(document.getElementById('tax-summary')!, false)
    expect(screen.getByRole('button', { name: 'See savings' })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Sources: listed at the top of each file in src\/domain\/rules\//)
  })

  it('leaves out the optimizer and deadline for a non-resident foreigner', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(screen.getByLabelText('Foreigner'))
    await user.click(screen.getByRole('switch', { name: /tax resident/i }))

    expect(screen.queryByText(/days left|Last day|has passed/)).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'See savings' })).not.toBeInTheDocument()
  })

  it('hides the CPF sliders for a foreign tax resident', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    expect(screen.getByRole('slider', { name: 'CPF top-up (you)' })).toBeInTheDocument()
    await user.click(screen.getByLabelText('Foreigner'))
    expect(screen.queryByRole('slider', { name: /CPF/ })).not.toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'SRS' })).toBeInTheDocument()
  })
})

describe('App colour scheme and trust', () => {
  it('has the Auto | Light | Dark control in the header, and it recolours the page', async () => {
    const user = userEvent.setup()
    render(<App />)
    const header = screen.getByRole('banner')
    const group = within(header).getByRole('radiogroup', { name: 'Colour scheme' })

    await user.click(within(group).getByRole('radio', { name: 'Dark' }))
    expect(document.documentElement).toHaveAttribute('data-mantine-color-scheme', 'dark')
  })

  it('offers the trust FAQ in the reference row even before any income is entered', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(screen.queryByRole('button', { name: 'How we got this number' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Why should I trust this with my numbers?' }))
    expect(screen.getByText(/Close the tab and your numbers are gone\./)).toBeInTheDocument()
  })

  it('keeps the trust FAQ with the other two reference accordions once there is income', async () => {
    const user = userEvent.setup()
    render(<App />)
    await enterIncome(user)
    expect(screen.getByRole('button', { name: 'How we got this number' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'SRS or CPF top-up?' })).toBeInTheDocument()
    expect(
      screen.getByRole('button', { name: 'Why should I trust this with my numbers?' }),
    ).toBeInTheDocument()
  })
})

describe('App privacy', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
    Reflect.deleteProperty(navigator, 'sendBeacon')
  })

  it('stores and sends nothing while a person types, slides, takes a suggestion and changes theme', async () => {
    const user = userEvent.setup()
    const cookieSetter = vi.spyOn(Document.prototype, 'cookie', 'set')
    const storage = [
      vi.spyOn(Storage.prototype, 'setItem'),
      vi.spyOn(Storage.prototype, 'getItem'),
      vi.spyOn(Storage.prototype, 'removeItem'),
    ]
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    const xhrOpen = vi.spyOn(XMLHttpRequest.prototype, 'open')
    const sendBeacon = vi.fn()
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true })
    const webSocket = vi.fn()
    vi.stubGlobal('WebSocket', webSocket)
    const eventSource = vi.fn()
    vi.stubGlobal('EventSource', eventSource)
    const everything = [cookieSetter, ...storage, fetchSpy, xhrOpen, sendBeacon, webSocket, eventSource]

    // The spies do catch what they are watching for.
    window.localStorage.setItem('probe', '1')
    document.cookie = 'probe=1'
    void fetch('/probe')
    expect(storage[0]).toHaveBeenCalledTimes(1)
    expect(cookieSetter).toHaveBeenCalledTimes(1)
    expect(fetchSpy).toHaveBeenCalledTimes(1)
    for (const spy of everything) spy.mockClear()
    window.localStorage.clear()

    render(<App />)
    await enterIncome(user)
    expect(screen.getByRole('slider', { name: 'SRS' })).toBeInTheDocument()

    screen.getByRole('slider', { name: 'SRS' }).focus()
    await user.keyboard('{ArrowRight}{ArrowRight}')
    await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
    await user.click(screen.getByRole('radio', { name: 'Dark' }))
    await user.click(screen.getByRole('radio', { name: 'Light' }))
    await user.click(screen.getByRole('radio', { name: 'Auto' }))

    for (const spy of everything) expect(spy).not.toHaveBeenCalled()
  })
})
