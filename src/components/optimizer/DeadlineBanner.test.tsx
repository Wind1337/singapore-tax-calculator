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
        '19 days left to make SRS contributions or CPF top-ups for YA2027 (by 31 Dec 2026). Banks may set earlier SRS cut-offs, and CPF must receive your top-up by the deadline.',
      ),
    ).toBeInTheDocument()
  })

  it('says "1 day left" on the last full day', () => {
    render(<DeadlineBanner rules={getRules(2027)} residency="citizen-pr" today="2026-12-30" />)
    expect(screen.getByText(/^1 day left to /)).toBeInTheDocument()
  })

  it('says "Last day" on the deadline itself', () => {
    render(<DeadlineBanner rules={getRules(2027)} residency="citizen-pr" today="2026-12-31" />)
    expect(
      screen.getByText(
        'Last day to make SRS contributions or CPF top-ups for YA2027 (by 31 Dec 2026). Banks may set earlier SRS cut-offs, and CPF must receive your top-up by the deadline.',
      ),
    ).toBeInTheDocument()
  })

  it('explains that the savings are illustrative once the deadline has passed', () => {
    render(<DeadlineBanner rules={getRules(2026)} residency="citizen-pr" today={TODAY} />)
    expect(
      screen.getByText(
        'The 31 Dec 2025 deadline for YA2026 has passed. The savings below only show what you could have saved.',
      ),
    ).toBeInTheDocument()
    expect(screen.getByText(/has passed/)).toBeInTheDocument()
  })

  it('speaks only of SRS to a foreigner, who cannot make CPF top-ups', () => {
    render(<DeadlineBanner rules={getRules(2027)} residency="foreigner" today={TODAY} />)
    expect(
      screen.getByText(
        '19 days left to contribute to SRS for YA2027 (by 31 Dec 2026). Banks may set earlier cut-off dates.',
      ),
    ).toBeInTheDocument()
  })
})
