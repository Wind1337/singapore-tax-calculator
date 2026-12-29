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
    expect(screen.getByText('Adjust the sliders to see how much tax you can save.')).toBeInTheDocument()
  })

  it('asks for a slider to be moved to see the rebate kept, when a rebate covers the tax', () => {
    outcome({ ...P, parenthoodTaxRebateBalance: 50_000 }, 0)
    expect(
      screen.getByText(
        'Adjust the sliders to see how much of your Parenthood Tax Rebate you can carry forward.',
      ),
    ).toBeInTheDocument()
  })

  it('says what is saved, per $1, and the tax after', () => {
    outcome(P, 10_000)
    // Chargeable income $94,600 falls to $84,600, all in the 11.5% band.
    expect(
      screen.getByText('Contributing $10,000 saves you $1,150.00 in tax (11.5¢ back per $1).'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Your estimated tax drops from $5,029.00 to $3,879.00.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Parenthood Tax Rebate/)).not.toBeInTheDocument()
  })

  it('shows the cents of what is put in, when it has any', () => {
    outcome(P, 1_000.5)
    expect(
      screen.getByText('Contributing $1,000.50 saves you $115.06 in tax (11.5¢ back per $1).'),
    ).toBeInTheDocument()
  })

  it('names the extra donation when the tax it is compared with is the headline', () => {
    outcome(P, 23_300, 1_000)
    expect(
      screen.getByText('Contributing $23,300 saves you $2,175.50 in tax (9.3¢ back per $1).'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'Including your extra donation, your estimated tax drops from $5,029.00 to $2,566.00.',
      ),
    ).toBeInTheDocument()
  })

  it('says how much rebate is kept, with cents, when a rebate covers the tax', () => {
    outcome({ ...P, parenthoodTaxRebateBalance: 50_000 }, 10_000)
    expect(
      screen.getByText(
        'Contributing $10,000 leaves $1,150.00 more of your Parenthood Tax Rebate for future years.',
      ),
    ).toBeInTheDocument()
  })

  it('shows exact cents for small rebate savings rather than rounding to $0', () => {
    // CI $94,600 → $94,597: 11.5% × $14,597 = $1,678.655 → $1,678.66, saving $0.34 of PTR.
    outcome({ ...P, parenthoodTaxRebateBalance: 50_000 }, 3)
    expect(
      screen.getByText(
        'Contributing $3 leaves $0.34 more of your Parenthood Tax Rebate for future years.',
      ),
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
