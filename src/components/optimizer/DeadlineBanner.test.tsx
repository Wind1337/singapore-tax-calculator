import { describe, expect, it } from 'vitest'
import { getRules } from '@/domain/rules'
import { render, screen } from '@/test/render'
import { DeadlineBanner } from './DeadlineBanner'

const TODAY = '2026-12-12'

describe('DeadlineBanner', () => {
  it('counts the days left before the deadline', () => {
    render(<DeadlineBanner rules={getRules(2027)} residency="citizen-pr" today={TODAY} />)
    expect(
      screen.getByText(
        '19 days left: SRS contributions and CPF top-ups made by 31 Dec 2026 count for YA2027. Banks may set an earlier SRS cut-off, and your CPF top-up must reach CPF by then.',
      ),
    ).toBeInTheDocument()
  })

  it('says "1 day left" on the last full day', () => {
    render(<DeadlineBanner rules={getRules(2027)} residency="citizen-pr" today="2026-12-30" />)
    expect(screen.getByText(/^1 day left: /)).toBeInTheDocument()
  })

  it('says "Last day" on the deadline itself', () => {
    render(<DeadlineBanner rules={getRules(2027)} residency="citizen-pr" today="2026-12-31" />)
    expect(
      screen.getByText(
        'Last day: SRS contributions and CPF top-ups made by 31 Dec 2026 count for YA2027. Banks may set an earlier SRS cut-off, and your CPF top-up must reach CPF by then.',
      ),
    ).toBeInTheDocument()
  })

  it('calls the savings a what-if once the deadline has passed', () => {
    render(<DeadlineBanner rules={getRules(2026)} residency="citizen-pr" today={TODAY} />)
    expect(
      screen.getByText(
        'The 31 Dec 2025 deadline for YA2026 has passed. The savings below are a what-if.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/has passed/)).toBeInTheDocument()
  })

  it('speaks only of SRS to a foreigner, who cannot make CPF top-ups', () => {
    render(<DeadlineBanner rules={getRules(2027)} residency="foreigner" today={TODAY} />)
    expect(
      screen.getByText(
        '19 days left: SRS contributions made by 31 Dec 2026 count for YA2027. Banks may set an earlier cut-off.',
      ),
    ).toBeInTheDocument()
  })
})
