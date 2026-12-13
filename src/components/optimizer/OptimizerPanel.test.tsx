import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { NO_CONTRIBUTION } from '@/domain/optimizer/levers'
import type { LeverValues } from '@/domain/optimizer/levers'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import { getRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { render, screen, userEvent } from '@/test/render'
import { OptimizerPanel } from './OptimizerPanel'

const rules = getRules(2027)

/** A citizen / PR born January 1995, earning $6,000 a month plus a $6,000 bonus. */
const P: TaxProfile = {
  ...defaultProfile,
  birthYear: 1995,
  birthMonth: 1,
  monthlySalary: 6_000,
  annualBonus: 6_000,
}

/** Chargeable income $94,600 and tax $5,029.00: $8,000 a month plus a $20,000 bonus. */
const Q: TaxProfile = { ...P, monthlySalary: 8_000, annualBonus: 20_000 }

/** The panel is controlled, so these stand in for the app: they own the plan the panel shows. */
function PanelWithPlan({ profile }: { profile: TaxProfile }) {
  const [levers, setLevers] = useState<LeverValues>(NO_CONTRIBUTION)
  const [extraDonation, setExtraDonation] = useState(0)
  return (
    <OptimizerPanel
      profile={profile}
      rules={rules}
      breakdown={calculateTax(profile, rules)}
      levers={levers}
      onLeversChange={setLevers}
      extraDonation={extraDonation}
      onExtraDonationChange={setExtraDonation}
    />
  )
}

function panel(profile: TaxProfile) {
  return <PanelWithPlan profile={profile} />
}

describe('OptimizerPanel', () => {
  it('has a heading, and starts with every slider at $0', () => {
    render(panel(P))
    expect(
      screen.getByRole('heading', { level: 2, name: 'Reduce it with SRS or CPF top-ups' }),
    ).toBeInTheDocument()
    for (const name of ['SRS', 'CPF top-up (you)', 'CPF top-up (family)']) {
      expect(screen.getByRole('slider', { name })).toHaveAttribute('aria-valuenow', '0')
    }
    expect(screen.getByText("Move a slider to see how much tax you'd save.")).toBeInTheDocument()
  })

  it('reports the saving for the chosen amount, in cents and as cents back per dollar', async () => {
    const user = userEvent.setup()
    render(panel(P))
    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')

    expect(screen.getByText('Putting in $10,000 saves $700.00: 7¢ back for every $1.')).toBeInTheDocument()
    expect(screen.getByText('Your tax would be $1,348.00 instead of $2,048.00.')).toBeInTheDocument()
  })

  it('adds up the three levers', async () => {
    const user = userEvent.setup()
    render(panel(P))
    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '5000')
    await user.type(screen.getByRole('textbox', { name: 'CPF top-up (you) amount' }), '3000')
    await user.type(screen.getByRole('textbox', { name: 'CPF top-up (family) amount' }), '2000')
    expect(screen.getByText(/^Putting in \$10,000 saves /)).toBeInTheDocument()
  })

  it('takes a slider to the end with the keyboard', async () => {
    const user = userEvent.setup()
    render(panel(P))
    screen.getByRole('slider', { name: 'SRS' }).focus()
    await user.keyboard('{End}')
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '15300')
    expect(screen.getByRole('textbox', { name: 'SRS amount' })).toHaveValue('$15,300')
  })

  it('clamps a slider when its room shrinks, and keeps it clamped when the room comes back', async () => {
    const user = userEvent.setup()
    const { rerender } = render(panel(P))
    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')

    rerender(panel({ ...P, srsSoFar: 14_000 }))
    const slider = screen.getByRole('slider', { name: 'SRS' })
    expect(slider).toHaveAttribute('aria-valuemax', '1300')
    expect(slider).toHaveAttribute('aria-valuenow', '1300')

    rerender(panel(P))
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '1300')
  })

  it('says how much Parenthood Tax Rebate is kept for later years', async () => {
    const user = userEvent.setup()
    render(panel({ ...P, parenthoodTaxRebateBalance: 1_000 }))
    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '15300')
    await user.type(screen.getByRole('textbox', { name: 'CPF top-up (you) amount' }), '8000')

    expect(
      screen.getByText('This keeps $517 of Parenthood Tax Rebate for later years.'),
    ).toBeInTheDocument()
  })

  it('does not mention the rebate when none is kept', async () => {
    const user = userEvent.setup()
    render(panel(P))
    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')
    expect(screen.queryByText(/Parenthood Tax Rebate/)).not.toBeInTheDocument()
  })

  it('lists what each part saves', () => {
    render(panel(P))
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0)
    expect(screen.getAllByText(/saves .* per \$1/).length).toBeGreaterThan(0)
  })

  it('hides the CPF levers for a foreigner, who has a larger SRS cap', () => {
    render(panel({ ...P, residency: 'foreigner' }))
    expect(screen.queryByRole('slider', { name: /CPF/ })).not.toBeInTheDocument()
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute(
      'aria-valuemax',
      String(rules.srs.capForeigner),
    )
  })

  it('names the Retirement Account for someone aged 55 or over', () => {
    render(
      panel({ ...P, birthYear: 1960, retirementBalance: 215_000 }),
    )
    expect(
      screen.getByText(/limited by Full Retirement Sum room in your Retirement Account \(RA\)/),
    ).toBeInTheDocument()
  })

  it('names the Special Account when no birth year is entered', () => {
    render(panel({ ...P, birthYear: null, birthMonth: null, retirementBalance: 215_000 }))
    expect(
      screen.getByText(/limited by Full Retirement Sum room in your Special Account \(SA\)/),
    ).toBeInTheDocument()
  })

  it('names the Special Account for someone under 55', () => {
    render(panel({ ...P, retirementBalance: 215_000 }))
    expect(
      screen.getByText(/limited by Full Retirement Sum room in your Special Account \(SA\)/),
    ).toBeInTheDocument()
  })

  it('explains when reliefs already bring the tax to $0', () => {
    render(panel({ ...P, monthlySalary: 2_000, annualBonus: 0 }))
    expect(
      screen.getByText(
        "Your reliefs already bring your tax to $0, so contributing more won't save tax this year.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  })

  it('says the Parenthood Tax Rebate covers the tax, and keeps the sliders so the rebate can be saved', async () => {
    const user = userEvent.setup()
    const { container } = render(panel({ ...P, parenthoodTaxRebateBalance: 5_000 }))
    expect(
      screen.getByText(
        "Your Parenthood Tax Rebate covers this year's tax. Contributing won't lower this year's bill, but it keeps more of the rebate for later years.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByText(/Your reliefs already bring/)).not.toBeInTheDocument()
    // A flat chart of $0 saved would say nothing, so there is none.
    expect(container.querySelector('svg')).toBeNull()

    expect(screen.getByText("Move a slider to see how much of the rebate you'd keep.")).toBeInTheDocument()
    await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')
    expect(
      screen.getByText('Putting in $10,000 keeps $700 of Parenthood Tax Rebate for later years.'),
    ).toBeInTheDocument()
    expect(screen.queryByText(/saves \$/)).not.toBeInTheDocument()
  })

  it('still says the reliefs bring the tax to $0 when there was no tax for a rebate to cover', () => {
    render(panel({ ...P, monthlySalary: 2_000, annualBonus: 0, parenthoodTaxRebateBalance: 1_000 }))
    expect(
      screen.getByText(
        "Your reliefs already bring your tax to $0, so contributing more won't save tax this year.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  })

  it('does not mention CPF for a foreigner who has used the whole SRS limit', () => {
    render(panel({ ...P, residency: 'foreigner', srsSoFar: rules.srs.capForeigner }))
    expect(
      screen.getByText("No contribution room left this year: you've reached the SRS limit."),
    ).toBeInTheDocument()
  })

  it('explains when every limit has been reached', () => {
    render(
      panel({
        ...P,
        srsSoFar: rules.srs.capCitizenPr,
        cpfTopUpSelfSoFar: rules.cpfTopUp.selfCap,
        cpfTopUpFamilySoFar: rules.cpfTopUp.familyCap,
      }),
    )
    expect(
      screen.getByText(
        "No contribution room left this year: you've reached the SRS and CPF top-up limits.",
      ),
    ).toBeInTheDocument()
    expect(screen.queryByRole('slider')).not.toBeInTheDocument()
  })

  it('explains when the relief cap leaves nothing more to save', () => {
    render(panel({ ...P, monthlySalary: 20_000, otherReliefs: 120_000 }))
    expect(
      screen.getByText(
        "Your reliefs are already at the $80,000 cap, so contributing more won't save tax this year.",
      ),
    ).toBeInTheDocument()
  })

  describe('suggestion', () => {
    it('puts the most tax saved into CPF first, then SRS, and reports the saving', async () => {
      const user = userEvent.setup()
      render(panel(Q))
      expect(screen.getByRole('heading', { level: 3, name: 'Suggest an amount' })).toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Use suggestion' }))

      expect(screen.getByRole('textbox', { name: 'CPF top-up (you) amount' })).toHaveValue('$8,000')
      expect(screen.getByRole('textbox', { name: 'SRS amount' })).toHaveValue('$15,300')
      expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '15300')
      // CI $94,600 falls to $71,300: tax $5,029.00 becomes $2,741.00.
      expect(
        screen.getByText('Putting in $23,300 saves $2,288.00: 9.8¢ back for every $1.'),
      ).toBeInTheDocument()
    })

    it('puts the best rate per $1 into SRS first when asked', async () => {
      const user = userEvent.setup()
      render(panel(Q))
      await user.click(screen.getByRole('radio', { name: 'Best rate per $1' }))
      await user.click(screen.getByRole('radio', { name: 'Flexibility (SRS first)' }))
      await user.click(screen.getByRole('button', { name: 'Use suggestion' }))

      // The first segment ends at $14,600 (94,600 - 80,000), where the 11.5% band ends.
      expect(screen.getByRole('textbox', { name: 'SRS amount' })).toHaveValue('$14,600')
      expect(screen.getByRole('textbox', { name: 'CPF top-up (you) amount' })).toHaveValue('')
      expect(
        screen.getByText('Putting in $14,600 saves $1,679.00: 11.5¢ back for every $1.'),
      ).toBeInTheDocument()
    })

    it('replaces an earlier choice, but leaves the family slider alone', async () => {
      const user = userEvent.setup()
      render(panel(Q))
      await user.type(screen.getByRole('textbox', { name: 'CPF top-up (family) amount' }), '2000')
      await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '1000')
      await user.click(screen.getByRole('button', { name: 'Use suggestion' }))

      expect(screen.getByRole('textbox', { name: 'SRS amount' })).toHaveValue('$15,300')
      expect(screen.getByRole('textbox', { name: 'CPF top-up (family) amount' })).toHaveValue('$2,000')
    })

    it('counts a family top-up towards the target, so the total stops where savings stop', async () => {
      const user = userEvent.setup()
      // Salary $3,500 x 12: chargeable income $32,600, and savings stop after $12,600 in all.
      const profile = { ...P, monthlySalary: 3_500, annualBonus: 0 }
      render(panel(profile))
      await user.type(screen.getByRole('textbox', { name: 'CPF top-up (family) amount' }), '3000')
      await user.click(screen.getByRole('button', { name: 'Use suggestion' }))

      expect(screen.getByRole('textbox', { name: 'CPF top-up (family) amount' })).toHaveValue('$3,000')
      expect(screen.getByRole('textbox', { name: 'CPF top-up (you) amount' })).toHaveValue('$8,000')
      expect(screen.getByRole('textbox', { name: 'SRS amount' })).toHaveValue('$1,600')
      // 3,000 + 8,000 + 1,600 = 12,600: $291.00 saved, and not a dollar past it.
      expect(
        screen.getByText('Putting in $12,600 saves $291.00: 2.3¢ back for every $1.'),
      ).toBeInTheDocument()
    })

    it('says family top-ups are not suggested, and that one already set counts', () => {
      render(panel(Q))
      expect(
        screen.getByText("Family top-ups aren't suggested, because the money goes to someone else. One you've set counts towards the total."),
      ).toBeInTheDocument()
    })

    it('has no priority control for a foreigner, and suggests SRS alone', async () => {
      const user = userEvent.setup()
      render(panel({ ...Q, residency: 'foreigner' }))
      expect(screen.queryByRole('radio', { name: /CPF first/ })).not.toBeInTheDocument()
      await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
      expect(screen.getByRole('slider', { name: 'SRS' })).not.toHaveAttribute('aria-valuenow', '0')
    })

    it('is left out when there is nothing to save, and when a rebate covers the tax', () => {
      const { unmount } = render(panel({ ...Q, monthlySalary: 2_000, annualBonus: 0 }))
      expect(screen.queryByRole('button', { name: 'Use suggestion' })).not.toBeInTheDocument()
      unmount()
      render(panel({ ...Q, parenthoodTaxRebateBalance: 50_000 }))
      expect(screen.queryByRole('button', { name: 'Use suggestion' })).not.toBeInTheDocument()
    })
  })

  describe('donations', () => {
    const field = () => screen.getByRole('textbox', { name: 'Extra donations this year' })

    it('says what an extra donation saves, and that the rest is a gift', async () => {
      const user = userEvent.setup()
      render(panel(Q))
      expect(screen.getByRole('heading', { level: 3, name: 'Or give to charity' })).toBeInTheDocument()
      expect(screen.queryByText(/^Giving /)).not.toBeInTheDocument()

      await user.type(field(), '1000')
      // $1,000 counts as $2,500 off, all of it in the 11.5% band.
      expect(
        screen.getByText(
          'Giving $1,000 more saves $287.50 in tax (28.8¢ per $1 given). The rest is your gift.',
        ),
      ).toBeInTheDocument()
    })

    it('prices the donation from the headline tax, whatever top-ups are chosen', async () => {
      const user = userEvent.setup()
      render(panel(Q))
      await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
      await user.type(field(), '1000')
      expect(
        screen.getByText(
          'Giving $1,000 more saves $287.50 in tax (28.8¢ per $1 given). The rest is your gift.',
        ),
      ).toBeInTheDocument()
    })

    it('adds up: the donation, the top-ups and the final tax reconcile with the headline tax', async () => {
      const user = userEvent.setup()
      render(panel(Q))
      await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
      await user.type(field(), '1000')
      // Headline $5,029.00. The donation takes it to $4,741.50 (saves $287.50); $23,300 of top-ups
      // then take it to $2,566.00 (saves $2,175.50). 287.50 + 2,175.50 = 5,029.00 - 2,566.00.
      expect(
        screen.getByText(
          'Giving $1,000 more saves $287.50 in tax (28.8¢ per $1 given). The rest is your gift.',
        ),
      ).toBeInTheDocument()
      expect(
        screen.getByText('Putting in $23,300 saves $2,175.50: 9.3¢ back for every $1.'),
      ).toBeInTheDocument()
      expect(
        screen.getByText('With your extra donation, your tax would be $2,566.00 instead of $5,029.00.'),
      ).toBeInTheDocument()
    })

    it('measures the top-ups from the tax after the extra donation, against the headline tax', async () => {
      const user = userEvent.setup()
      render(panel(Q))
      await user.type(field(), '1000')
      await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')
      // Chargeable income $92,100 falls to $82,100: tax $4,741.50 becomes $3,591.50, which is
      // $1,437.50 under the $5,029.00 headline (287.50 + 1,150.00).
      expect(
        screen.getByText('Putting in $10,000 saves $1,150.00: 11.5¢ back for every $1.'),
      ).toBeInTheDocument()
      expect(
        screen.getByText('With your extra donation, your tax would be $3,591.50 instead of $5,029.00.'),
      ).toBeInTheDocument()
    })

    it('is offered to a foreigner too', () => {
      render(panel({ ...Q, residency: 'foreigner' }))
      expect(field()).toBeInTheDocument()
    })

    it('stays when there is no contribution room, so the extra can be changed back', async () => {
      const user = userEvent.setup()
      render(
        panel({
          ...Q,
          srsSoFar: rules.srs.capCitizenPr,
          cpfTopUpSelfSoFar: rules.cpfTopUp.selfCap,
          cpfTopUpFamilySoFar: rules.cpfTopUp.familyCap,
        }),
      )
      await user.type(field(), '1000')
      // Chargeable income is $63,300 after $31,300 already put in, in the 7% band: 2,500 x 7%.
      expect(screen.getByText(/^Giving \$1,000 more saves \$175\.00 in tax/)).toBeInTheDocument()
    })

    it('says there is no tax left to reduce when the extra donation brings the tax to $0, and keeps the field', async () => {
      const user = userEvent.setup()
      render(panel(Q))
      await user.type(field(), '100000')
      expect(field()).toHaveValue('$100,000')
      expect(
        screen.getByText("With your extra donation, there's no tax left to reduce."),
      ).toBeInTheDocument()
      expect(screen.queryByText(/Your reliefs already bring/)).not.toBeInTheDocument()
      expect(screen.queryByRole('slider')).not.toBeInTheDocument()
      expect(screen.getByText(/^Giving \$100,000 more saves \$5,029\.00 in tax/)).toBeInTheDocument()
    })

    it('says so instead of the rebate copy when the donation clears the tax and a rebate was due', async () => {
      const user = userEvent.setup()
      render(panel({ ...Q, parenthoodTaxRebateBalance: 5_000 }))
      await user.type(field(), '100000')
      expect(
        screen.getByText("With your extra donation, there's no tax left to reduce."),
      ).toBeInTheDocument()
      expect(screen.queryByText(/Parenthood Tax Rebate covers/)).not.toBeInTheDocument()
    })

    it('keeps the sliders and the rebate copy when the donation takes the tax to $0 but the rebate is still used', async () => {
      const user = userEvent.setup()
      render(panel({ ...Q, parenthoodTaxRebateBalance: 5_000 }))
      // The rebate leaves $29 of tax; $200 more given, counted $500 off, brings the tax after the
      // rebate to $0 with $4,971.50 of the rebate used: some is left to keep for later years.
      await user.type(field(), '200')
      expect(
        screen.getByText(
          "Your Parenthood Tax Rebate covers this year's tax. Contributing won't lower this year's bill, but it keeps more of the rebate for later years.",
        ),
      ).toBeInTheDocument()
      expect(screen.queryByText(/no tax left to reduce/)).not.toBeInTheDocument()

      await user.type(screen.getByRole('textbox', { name: 'SRS amount' }), '10000')
      expect(
        screen.getByText(/^Putting in \$10,000 keeps \$.* of Parenthood Tax Rebate for later years\.$/),
      ).toBeInTheDocument()
    })

    it('brings the sliders back when the extra donation is taken away', async () => {
      const user = userEvent.setup()
      render(panel(Q))
      await user.type(field(), '100000')
      await user.clear(field())
      expect(screen.getByRole('slider', { name: 'SRS' })).toBeInTheDocument()
      expect(screen.queryByText(/no tax left to reduce/)).not.toBeInTheDocument()
    })
  })
})

describe('OptimizerPanel as a controlled component', () => {
  function controlled(overrides: Partial<React.ComponentProps<typeof OptimizerPanel>> = {}) {
    const onLeversChange = vi.fn()
    const onExtraDonationChange = vi.fn()
    const ui = (
      <OptimizerPanel
        profile={P}
        rules={rules}
        breakdown={calculateTax(P, rules)}
        levers={NO_CONTRIBUTION}
        onLeversChange={onLeversChange}
        extraDonation={0}
        onExtraDonationChange={onExtraDonationChange}
        {...overrides}
      />
    )
    return { ui, onLeversChange, onExtraDonationChange }
  }

  it('shows the lever values it is given, and the saving for them', () => {
    const { ui } = controlled({ levers: { srs: 10_000, cpfSelf: 0, cpfFamily: 0 } })
    render(ui)
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '10000')
    expect(screen.getByText('Putting in $10,000 saves $700.00: 7¢ back for every $1.')).toBeInTheDocument()
  })

  it('reports a moved slider to its owner, and does not move until the owner says so', async () => {
    const user = userEvent.setup()
    const { ui, onLeversChange } = controlled()
    render(ui)
    screen.getByRole('slider', { name: 'SRS' }).focus()
    await user.keyboard('{End}')

    expect(onLeversChange).toHaveBeenLastCalledWith({ srs: 15_300, cpfSelf: 0, cpfFamily: 0 })
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '0')
  })

  it('reports an extra donation to its owner', async () => {
    const user = userEvent.setup()
    const { ui, onExtraDonationChange } = controlled()
    render(ui)
    await user.type(screen.getByRole('textbox', { name: 'Extra donations this year' }), '5')
    expect(onExtraDonationChange).toHaveBeenLastCalledWith(5)
  })

  it('shows the extra donation it is given', () => {
    const { ui } = controlled({ profile: { ...P, monthlySalary: 8_000, annualBonus: 20_000 }, extraDonation: 1_000 })
    render(ui)
    expect(screen.getByRole('textbox', { name: 'Extra donations this year' })).toHaveValue('$1,000')
  })

  it('reports a suggestion to its owner, keeping the family top-up it was given', async () => {
    const user = userEvent.setup()
    const Q: TaxProfile = { ...P, monthlySalary: 8_000, annualBonus: 20_000 }
    const { ui, onLeversChange } = controlled({
      profile: Q,
      breakdown: calculateTax(Q, rules),
      levers: { srs: 0, cpfSelf: 0, cpfFamily: 2_000 },
    })
    render(ui)
    await user.click(screen.getByRole('button', { name: 'Use suggestion' }))
    expect(onLeversChange).toHaveBeenLastCalledWith(expect.objectContaining({ srs: 15_300, cpfFamily: 2_000 }))
  })

  it('tells its owner the clamped values when a lever has less room than it was set to', () => {
    const { ui, onLeversChange } = controlled({
      profile: { ...P, srsSoFar: 14_000 },
      breakdown: calculateTax({ ...P, srsSoFar: 14_000 }, rules),
      levers: { srs: 10_000, cpfSelf: 0, cpfFamily: 0 },
    })
    render(ui)
    // It already draws the clamped value ...
    expect(screen.getByRole('slider', { name: 'SRS' })).toHaveAttribute('aria-valuenow', '1300')
    // ... and asks its owner to hold it there.
    expect(onLeversChange).toHaveBeenCalledWith({ srs: 1_300, cpfSelf: 0, cpfFamily: 0 })
  })

  it('does not report anything when the values it is given already fit', () => {
    const { ui, onLeversChange } = controlled({ levers: { srs: 10_000, cpfSelf: 0, cpfFamily: 0 } })
    render(ui)
    expect(onLeversChange).not.toHaveBeenCalled()
  })
})

