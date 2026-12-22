import { afterEach, describe, expect, it, vi } from 'vitest'
import { getRules } from '@/domain/rules'
import { render, screen } from '@/test/render'
import { Footer } from './Footer'

describe('Footer', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('says this is an estimate and that nothing is saved or sent anywhere', () => {
    render(<Footer rules={getRules(2027)} />)
    expect(screen.getByText(/estimate, not tax advice/i)).toBeInTheDocument()
    expect(screen.getByText(/Nothing you enter is saved or sent anywhere\./)).toBeInTheDocument()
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
        "Rules last checked 21 Dec 2026. Tax rates, reliefs and top-up caps for YA2028 haven't been announced yet, so YA2027 figures are used for now. Budget 2027 may change them.",
      ),
    ).toBeInTheDocument()
    unmount()

    render(<Footer rules={getRules(2027)} />)
    expect(screen.queryByText(/haven't been announced yet/)).not.toBeInTheDocument()
  })

  it('points to where the sources are listed, in plain text', () => {
    render(<Footer rules={getRules(2027)} />)
    expect(
      screen.getByText(
        "Rule sources are listed at the top of each file under src/domain/rules/ in this project's repository.",
      ),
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
      "Rule sources are listed at the top of each file under src/domain/rules/ in this project's repository.",
    )
  })

  it('has no repository link when the address is not known', () => {
    vi.stubEnv('VITE_REPO_URL', '')
    render(<Footer rules={getRules(2027)} />)
    expect(screen.queryByRole('link', { name: /repository/ })).not.toBeInTheDocument()
  })
})
