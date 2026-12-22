import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { enterIncome, setToday } from '@/test/app'
import { render, screen, userEvent, within } from '@/test/render'
import App from './App'

beforeEach(() => setToday('2026-12-21'))
afterEach(() => {
  vi.useRealTimers()
})

describe('App', () => {
  it('renders the app title with its tagline quote', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Singapore Income Tax Optimiser' }),
    ).toBeInTheDocument()
    expect(
      screen.getByText('“Claude, optimise my tax savings. Make no mistakes.”'),
    ).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toBeInTheDocument()
  })

  it('shows the five form sections and a results region', () => {
    render(<App />)
    for (const name of [
      'About you',
      'Your income',
      'Family',
      'Other reliefs',
      'Already contributed this year',
    ]) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
    expect(screen.getByRole('region', { name: 'Results' })).toBeInTheDocument()
  })

  it('shows only an out-of-scope message for a non-resident foreigner', async () => {
    const user = userEvent.setup()
    render(<App />)
    const deadline = /^10 days left to .* for YA2027/
    expect(screen.getByText(deadline)).toBeInTheDocument()
    expect(screen.queryByText(/only for Singapore tax residents/i)).not.toBeInTheDocument()

    await user.click(screen.getByLabelText('Foreigner'))
    await user.click(screen.getByRole('switch', { name: /tax resident/i }))

    expect(screen.getByText(/only for Singapore tax residents/i)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Results' })).not.toBeInTheDocument()
    expect(screen.queryByText(deadline)).not.toBeInTheDocument()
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

  it('resets every input to its default, and the salary to per month', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.type(screen.getByLabelText('Monthly salary'), '9000')
    await user.type(screen.getByLabelText('Birth year'), '1960')
    await user.click(screen.getByRole('radio', { name: 'per year' }))
    expect(screen.getByLabelText('Annual salary')).toHaveValue('$108,000')
    expect(screen.getByLabelText('Birth year')).toHaveValue('1960')

    await user.click(screen.getByRole('button', { name: 'Reset all inputs' }))
    expect(screen.getByRole('radio', { name: 'per month' })).toBeChecked()
    expect(screen.getByLabelText('Monthly salary')).toHaveValue('')
    expect(screen.getByLabelText('Birth year')).toHaveValue('')
  })

  it('starts blank, asking for a salary instead of showing any tax', () => {
    render(<App />)
    for (const name of ['Birth year', 'Monthly salary', 'Annual bonus', 'Months employed']) {
      expect(screen.getByLabelText(name)).toHaveValue('')
    }
    expect(screen.getByText('Enter your salary to see your tax.')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /reduce your tax with srs/i })).not.toBeInTheDocument()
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

  it('offers the trust FAQ from the start, and the other two reference accordions once there is income', async () => {
    const user = userEvent.setup()
    render(<App />)
    expect(
      screen.getByRole('button', { name: 'Why should I trust this with my numbers?' }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'How your tax is calculated' })).not.toBeInTheDocument()
    await enterIncome(user)
    expect(screen.getByRole('button', { name: 'How your tax is calculated' })).toBeInTheDocument()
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
