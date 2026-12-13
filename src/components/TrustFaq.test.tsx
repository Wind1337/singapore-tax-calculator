import { afterEach, describe, expect, it, vi } from 'vitest'
import { render, screen, userEvent } from '@/test/render'
import { TrustFaq } from './TrustFaq'

const PARAGRAPHS = [
  'I built this for my own tax planning and shared it in case it helps you too.',
  "Nothing you type leaves this page or is saved. There's no server, no account and no analytics, and the page's security policy stops it from loading anything except its own files. Close the tab and your numbers are gone.",
  'The source code is public, so you can check all of this yourself.',
  "If you'd still rather not, that's fine. A spreadsheet works too.",
]

async function open() {
  const user = userEvent.setup()
  render(<TrustFaq />)
  await user.click(screen.getByRole('button', { name: 'Why should I trust this with my numbers?' }))
  return screen.getByRole('region', { name: 'Why should I trust this with my numbers?' })
}

describe('TrustFaq', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('is a section heading that stays closed until it is asked for', () => {
    vi.stubEnv('VITE_REPO_URL', '')
    render(<TrustFaq />)
    expect(
      screen.getByRole('heading', { level: 2, name: 'Why should I trust this with my numbers?' }),
    ).toBeInTheDocument()
    expect(screen.queryByText(/I built this for my own tax planning/)).not.toBeInTheDocument()
  })

  it('says all four things in the design copy', async () => {
    vi.stubEnv('VITE_REPO_URL', '')
    const panel = await open()
    const paragraphs = Array.from(panel.querySelectorAll('p'))
    expect(paragraphs.map((p) => p.textContent)).toEqual(PARAGRAPHS)
  })

  it('leaves the source code sentence as plain text when the build does not know the repository', async () => {
    vi.stubEnv('VITE_REPO_URL', '')
    const panel = await open()
    expect(panel.querySelector('a')).toBeNull()
    expect(screen.queryByRole('link')).not.toBeInTheDocument()
  })

  it('links the source code to the repository when the build knows its address', async () => {
    vi.stubEnv('VITE_REPO_URL', 'https://github.com/example/sg-tax')
    const panel = await open()
    const link = screen.getByRole('link', { name: 'The source code' })
    expect(link).toHaveAttribute('href', 'https://github.com/example/sg-tax')
    expect(link).toHaveAttribute('rel', expect.stringContaining('noreferrer'))
    expect(Array.from(panel.querySelectorAll('p')).map((p) => p.textContent)).toEqual(PARAGRAPHS)
  })
})
