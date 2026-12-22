import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRules } from '@/domain/rules'
import { render, screen } from '@/test/render'
import { Footer } from './Footer'

describe('Footer', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('says this is an estimate and that nothing is sent anywhere or saved', () => {
    render(<Footer rules={getRules(2027)} />)
    expect(screen.getByText(/estimate, not tax advice/i)).toBeInTheDocument()
    expect(screen.getByText(/Nothing you type is sent anywhere or saved\./)).toBeInTheDocument()
    expect(screen.queryByText(/stay in this browser/i)).not.toBeInTheDocument()
  })

  it('links to the IRAS rates page and says when the rules were checked', () => {
    render(<Footer rules={getRules(2027)} />)
    expect(screen.getByRole('link', { name: /IRAS/ })).toHaveAttribute(
      'href',
      'https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-residency-and-tax-rates/individual-income-tax-rates',
    )
    expect(screen.getByText('Rules last checked 12 Dec 2026.')).toBeInTheDocument()
  })

  it("says when a year's figures are still the year before's, and not when they are its own", () => {
    const { unmount } = render(<Footer rules={getRules(2028)} />)
    expect(
      screen.getByText(
        "Rules last checked 21 Dec 2026. YA2028's tax rates, reliefs and top-up caps aren't published yet, so we used YA2027's. Budget 2027 may change them.",
      ),
    ).toBeInTheDocument()
    unmount()

    render(<Footer rules={getRules(2027)} />)
    expect(screen.queryByText(/aren't published yet/)).not.toBeInTheDocument()
  })

  it('points to where the sources are listed, in plain text', () => {
    render(<Footer rules={getRules(2027)} />)
    expect(
      screen.getByText("Sources: listed at the top of each file in src/domain/rules/ in this project's repository."),
    ).toBeInTheDocument()
  })

  it('links to the repository when the build knows its address', () => {
    vi.stubEnv('VITE_REPO_URL', 'https://github.com/example/sg-tax')
    render(<Footer rules={getRules(2027)} />)
    expect(screen.getByRole('link', { name: "this project's repository" })).toHaveAttribute(
      'href',
      'https://github.com/example/sg-tax',
    )
    expect(screen.getByRole('contentinfo')).toHaveTextContent(
      "Sources: listed at the top of each file in src/domain/rules/ in this project's repository.",
    )
  })

  it('has no repository link when the address is not known', () => {
    vi.stubEnv('VITE_REPO_URL', '')
    render(<Footer rules={getRules(2027)} />)
    expect(screen.queryByRole('link', { name: /repository/ })).not.toBeInTheDocument()
  })
})
