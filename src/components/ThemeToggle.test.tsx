import { afterEach, describe, expect, it } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { ThemeToggle } from './ThemeToggle'

const scheme = () => document.documentElement.getAttribute('data-mantine-color-scheme')

const realMatchMedia = window.matchMedia

/** Pretend the device prefers dark (or not). */
function deviceIsDark(isDark: boolean) {
  window.matchMedia = (query: string) => ({ ...realMatchMedia(query), matches: isDark }) as MediaQueryList
}

describe('ThemeToggle', () => {
  afterEach(() => {
    window.matchMedia = realMatchMedia
  })

  it('offers Auto, Light and Dark, with Auto chosen to begin with', () => {
    render(<ThemeToggle />)
    const group = screen.getByRole('radiogroup', { name: 'Colour scheme' })
    expect(group).toBeInTheDocument()
    expect(screen.getAllByRole('radio').map((radio) => radio.getAttribute('value'))).toEqual([
      'auto',
      'light',
      'dark',
    ])
    expect(screen.getByRole('radio', { name: 'Auto' })).toBeChecked()
  })

  it('switches the page between light and dark', async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)

    await user.click(screen.getByRole('radio', { name: 'Dark' }))
    expect(scheme()).toBe('dark')
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeChecked()

    await user.click(screen.getByRole('radio', { name: 'Light' }))
    expect(scheme()).toBe('light')
  })

  it('follows the device on Auto', async () => {
    const user = userEvent.setup()
    deviceIsDark(true)
    render(<ThemeToggle />)
    expect(scheme()).toBe('dark')

    await user.click(screen.getByRole('radio', { name: 'Light' }))
    expect(scheme()).toBe('light')

    await user.click(screen.getByRole('radio', { name: 'Auto' }))
    expect(scheme()).toBe('dark')

    deviceIsDark(false)
    await user.click(screen.getByRole('radio', { name: 'Light' }))
    await user.click(screen.getByRole('radio', { name: 'Auto' }))
    expect(scheme()).toBe('light')
  })
})
