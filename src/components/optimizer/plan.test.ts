import { describe, expect, it } from 'vitest'
import { NO_CONTRIBUTION } from '@/domain/optimizer/levers'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import type { TaxBreakdown } from '@/domain/results'
import { getRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import type { Plan } from '@/hooks/use-plan'
import { planBasis, plannedTax, withExtraDonation } from './plan'

const rules = getRules(2027)

/** Chargeable income $94,600 and tax $5,029.00: $8,000 a month plus a $20,000 bonus. */
const Q: TaxProfile = {
  ...defaultProfile,
  birthYear: 1995,
  birthMonth: 1,
  monthlySalary: 8_000,
  annualBonus: 20_000,
}
const breakdown = calculateTax(Q, rules)

/** `planBasis` then `plannedTax`, the sequence the app runs. */
const taxAfter = (profile: TaxProfile, headline: TaxBreakdown, plan: Plan) =>
  plannedTax(planBasis(profile, rules, headline, plan.extraDonation), rules, plan)

describe('withExtraDonation', () => {
  it('adds the extra to the donations already entered', () => {
    expect(withExtraDonation({ ...Q, donations: 300 }, 1_000).donations).toBe(1_300)
  })

  it('hands back the same profile when there is no extra, so nothing downstream is recomputed', () => {
    expect(withExtraDonation(Q, 0)).toBe(Q)
  })
})

describe('plannedTax', () => {
  it('is null when there are no top-ups and no extra donation', () => {
    expect(taxAfter(Q, breakdown, { levers: NO_CONTRIBUTION, extraDonation: 0 })).toBeNull()
  })

  it('is the tax after the top-ups', () => {
    const planned = taxAfter(Q, breakdown, {
      levers: { srs: 10_000, cpfSelf: 0, cpfFamily: 0 },
      extraDonation: 0,
    })
    expect(planned?.netTax).toBe(3_879)
    expect(planned).toEqual(calculateTax(Q, rules, 10_000))
  })

  it('is the tax after an extra donation alone', () => {
    const planned = taxAfter(Q, breakdown, { levers: NO_CONTRIBUTION, extraDonation: 1_000 })
    expect(planned).toEqual(calculateTax({ ...Q, donations: 1_000 }, rules))
    expect(planned?.netTax).toBe(4_741.5)
  })

  it('counts both together', () => {
    const planned = taxAfter(Q, breakdown, {
      levers: { srs: 10_000, cpfSelf: 8_000, cpfFamily: 2_000 },
      extraDonation: 1_000,
    })
    expect(planned).toEqual(calculateTax({ ...Q, donations: 1_000 }, rules, 20_000))
  })

  it('holds each lever to its room, as the sliders do', () => {
    const planned = taxAfter(Q, breakdown, {
      levers: { srs: 99_999, cpfSelf: 0, cpfFamily: 0 },
      extraDonation: 0,
    })
    expect(planned).toEqual(calculateTax(Q, rules, rules.srs.capCitizenPr))
  })

  it('is null when the room has run out, whatever the levers were set to', () => {
    const full = { ...Q, srsSoFar: rules.srs.capCitizenPr }
    const planned = taxAfter(full, calculateTax(full, rules), {
      levers: { srs: 5_000, cpfSelf: 0, cpfFamily: 0 },
      extraDonation: 0,
    })
    expect(planned).toBeNull()
  })
})

describe('plannedTax when there is nothing to save', () => {
  /** Reliefs of $81,400 against the $80,000 cap: more relief changes nothing. */
  const capped = { ...Q, otherReliefs: 60_000 }
  const cappedBreakdown = calculateTax(capped, rules)
  const srsOnly = { levers: { srs: 10_000, cpfSelf: 0, cpfFamily: 0 }, extraDonation: 0 }

  it('ignores the top-ups once the reliefs are at the cap, so there is no plan', () => {
    expect(cappedBreakdown.reliefs.capApplied).toBe(true)
    expect(taxAfter(capped, cappedBreakdown, srsOnly)).toBeNull()
  })

  it('counts the extra donation, but not the top-ups, at the cap', () => {
    const planned = taxAfter(capped, cappedBreakdown, { ...srsOnly, extraDonation: 1_000 })
    expect(planned).toEqual(calculateTax({ ...capped, donations: 1_000 }, rules))
    expect(planned?.reliefs.lines.some((line) => line.id === 'planned')).toBe(false)
  })

  it('counts the top-ups again as soon as there is something to save', () => {
    const planned = taxAfter(Q, breakdown, srsOnly)
    expect(planned).toEqual(calculateTax(Q, rules, 10_000))
  })

  it('ignores the top-ups once the tax is already $0 and no rebate is left to keep', () => {
    const none = { ...Q, monthlySalary: 2_000, annualBonus: 0 }
    expect(taxAfter(none, calculateTax(none, rules), srsOnly)).toBeNull()
  })

  it('keeps the top-ups while a rebate covers the tax, since they keep rebate for later years', () => {
    const rebate = { ...Q, parenthoodTaxRebateBalance: 10_000 }
    const planned = taxAfter(rebate, calculateTax(rebate, rules), srsOnly)
    expect(planned).toEqual(calculateTax(rebate, rules, 10_000))
  })
})

describe('planBasis', () => {
  /** Why the sliders are hidden for this profile and extra donation, or null while they show. */
  const say = (profile: TaxProfile, extraDonation = 0) =>
    planBasis(profile, rules, calculateTax(profile, rules), extraDonation).nothingToSave

  it('is null while top-ups would still save tax', () => {
    expect(say(Q)).toBeNull()
  })

  it('says the tax is already $0, also with a rebate that has no tax to cover', () => {
    const none = { ...Q, monthlySalary: 2_000, annualBonus: 0 }
    const already = "Your tax is already $0, so extra contributions won't save you any tax this year."
    expect(say(none)).toBe(already)
    expect(say({ ...none, parenthoodTaxRebateBalance: 1_000 })).toBe(already)
    // Nor does an extra donation get the credit for it.
    expect(say(none, 1_000)).toBe(already)
  })

  it('names only the SRS limit to a foreigner', () => {
    expect(say({ ...Q, residency: 'foreigner', srsSoFar: rules.srs.capForeigner })).toBe(
      "You've already reached your SRS contribution limit for this year.",
    )
  })

  it('names the relief cap when the reliefs are at it', () => {
    expect(say({ ...Q, otherReliefs: 60_000 })).toBe(
      "You've already reached the $80,000 personal relief cap, so extra contributions won't reduce your tax this year.",
    )
  })

  it('does not promise more rebate when a rebate covers the tax but the reliefs are at the cap', () => {
    // $116,000 less the $80,000 cap is taxed $410, which the rebate covers; no top-up can lower it.
    const rebateAtCap = { ...Q, otherReliefs: 60_000, parenthoodTaxRebateBalance: 10_000 }
    expect(say(rebateAtCap)).toBe(
      "Your Parenthood Tax Rebate covers this year's tax, and you've already reached the $80,000 relief cap, so extra contributions won't leave any more of your rebate to carry forward.",
    )
    expect(say({ ...rebateAtCap, otherReliefs: 50_000 })).toBeNull()
  })

  it('names the limits when no room is left', () => {
    const full = {
      ...Q,
      srsSoFar: rules.srs.capCitizenPr,
      cpfTopUpSelfSoFar: rules.cpfTopUp.selfCap,
      cpfTopUpFamilySoFar: rules.cpfTopUp.familyCap,
    }
    expect(say(full)).toBe(
      "You've already reached your SRS and CPF top-up limits for this year.",
    )
  })

  it('points to MediSave, not a limit, when it is the Full Retirement Sum that leaves no room', () => {
    const saFull = {
      ...Q,
      srsSoFar: rules.srs.capCitizenPr,
      cpfTopUpFamilySoFar: rules.cpfTopUp.familyCap,
      retirementBalance: rules.cpfTopUp.fullRetirementSum,
    }
    expect(say(saFull)).toBe(
      "No remaining contribution room in the accounts calculated here. Your Special Account (SA) has reached the Full Retirement Sum, so topping it up won't qualify for tax relief. You can still get relief from cash top-ups to your own MediSave up to the Basic Healthcare Sum, though MediSave room isn't calculated here.",
    )
    expect(say({ ...saFull, birthYear: 1965 })).toMatch(/Your Retirement Account \(RA\) has reached/)
  })

  it('says the extra donation clears the tax when it does', () => {
    const cleared = 'Your extra donation already brings your tax down to $0.'
    expect(say(Q, 100_000)).toBe(cleared)
    expect(say({ ...Q, parenthoodTaxRebateBalance: 5_000 }, 100_000)).toBe(cleared)
  })

  it('does not say so while a rebate still has tax to cover, since the top-ups keep rebate', () => {
    // A $5,000 rebate leaves $29 of tax; $200 more given takes the tax to $0 with $4,971.50 of rebate used.
    expect(say({ ...Q, parenthoodTaxRebateBalance: 5_000 }, 200)).toBeNull()
  })
})
