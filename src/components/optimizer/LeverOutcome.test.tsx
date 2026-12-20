import { describe, expect, it } from 'vitest'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import { getRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { render, screen } from '@/test/render'
import { LeverOutcome } from './LeverOutcome'

const rules = getRules(2027)

/** Chargeable income $94,600 and tax $5,029.00. */
const P: TaxProfile = {
  ...defaultProfile,
  birthYear: 1995,
  birthMonth: 1,
  monthlySalary: 8_000,
  annualBonus: 20_000,
}

/** The outcome for `total` of top-ups, with `extra` of donations on top of the profile's. */
function outcome(profile: TaxProfile, total: number, extra = 0) {
  const headline = calculateTax(profile, rules)
  const planned = { ...profile, donations: profile.donations + extra }
  const baseline = calculateTax(planned, rules)
  const withTopUps = calculateTax(planned, rules, total)
  render(
    <LeverOutcome
      total={total}
      headline={headline}
      baseline={baseline}
      withTopUps={withTopUps}
      withExtraDonation={extra > 0}
      rebateCovers={baseline.netTax === 0}
    />,
  )
}

describe('LeverOutcome', () => {
  it('asks for a slider to be moved while nothing is put in', () => {
    outcome(P, 0)
    expect(screen.getByText("Move a slider to see how much tax you'd save.")).toBeInTheDocument()
  })

  it('asks for a slider to be moved to see the rebate kept, when a rebate covers the tax', () => {
    outcome({ ...P, parenthoodTaxRebateBalance: 50_000 }, 0)
    expect(screen.getByText("Move a slider to see how much of the rebate you'd keep.")).toBeInTheDocument()
  })

  it('says what is saved, per $1, and the tax after', () => {
    outcome(P, 10_000)
    // Chargeable income $94,600 falls to $84,600, all in the 11.5% band.
    expect(screen.getByText('Putting in $10,000 saves $1,150.00: 11.5¢ back for every $1.')).toBeInTheDocument()
    expect(screen.getByText('Your tax would be $3,879.00 instead of $5,029.00.')).toBeInTheDocument()
  })

  it('shows the cents of what is put in, when it has any', () => {
    outcome(P, 1_000.5)
    expect(screen.getByText('Putting in $1,000.50 saves $115.06: 11.5¢ back for every $1.')).toBeInTheDocument()
  })

  it('names the extra donation when the tax it is compared with is the headline', () => {
    outcome(P, 23_300, 1_000)
    expect(screen.getByText('Putting in $23,300 saves $2,175.50: 9.3¢ back for every $1.')).toBeInTheDocument()
    expect(
      screen.getByText('With your extra donation, your tax would be $2,566.00 instead of $5,029.00.'),
    ).toBeInTheDocument()
  })

  it('says how much rebate is kept, when a rebate covers the tax', () => {
    outcome({ ...P, parenthoodTaxRebateBalance: 50_000 }, 10_000)
    expect(
      screen.getByText('Putting in $10,000 keeps $1,150 of Parenthood Tax Rebate for later years.'),
    ).toBeInTheDocument()
  })

  it('announces a change politely', () => {
    const { container } = render(
      <LeverOutcome
        total={0}
        headline={calculateTax(P, rules)}
        baseline={calculateTax(P, rules)}
        withTopUps={calculateTax(P, rules)}
        withExtraDonation={false}
        rebateCovers={false}
      />,
    )
    expect(container.querySelector('[aria-live="polite"]')).not.toBeNull()
  })
})
