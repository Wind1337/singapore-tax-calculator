import { useEffect, useMemo } from 'react'
import { Text, Title } from '@mantine/core'
import type { LeverValues } from '@/domain/optimizer/levers'
import { roundToCents } from '@/domain/money'
import type { TaxProfile } from '@/domain/profile'
import type { TaxBreakdown } from '@/domain/results'
import type { YearRules } from '@/domain/rules'
import { calculateTax } from '@/domain/tax/calculate'
import { DonationLever } from './DonationLever'
import { LeverOutcome } from './LeverOutcome'
import { LeverSliders } from './LeverSliders'
import { SavingsCurveChart } from './SavingsCurveChart'
import { SavingsSegments } from './SavingsSegments'
import { SuggestionControls } from './SuggestionControls'
import { SAVINGS_HEADING_ID, SAVINGS_SECTION_ID } from './anchors'
import { clampLevers, sameLevers, totalOf } from './lever-values'
import { retirementAccountName } from './retirement-account'
import { planBasis } from './plan'
import type { PlanBasis } from './plan'
import classes from './OptimizerPanel.module.css'

interface OptimizerPanelProps {
  profile: TaxProfile
  rules: YearRules
  /** The profile's tax with no extra contribution. */
  breakdown: TaxBreakdown
  /** Precomputed plan basis when the parent already holds it; computed internally if omitted. */
  basis?: PlanBasis
  /** The top-ups the person has set, which the owner of the plan keeps. */
  levers: LeverValues
  onLeversChange: (levers: LeverValues) => void
  /** Donations the person is weighing up on top of those they entered. */
  extraDonation: number
  onExtraDonationChange: (extraDonation: number) => void
}

const REBATE_COVERS_TAX =
  "Your Parenthood Tax Rebate already covers this year's tax. Contributing won't change this year's bill, but it leaves more of your rebate to carry forward."

export function OptimizerPanel({
  profile,
  rules,
  breakdown,
  basis: providedBasis,
  levers: picked,
  onLeversChange,
  extraDonation,
  onExtraDonationChange,
}: OptimizerPanelProps) {
  // The top-ups' savings are measured from the tax after any extra donation, and the final tax
  // is compared with the headline tax.
  const basis = useMemo(
    () => providedBasis ?? planBasis(profile, rules, breakdown, extraDonation),
    [providedBasis, profile, rules, breakdown, extraDonation],
  )
  const { baseline, capacity, curve, nothingToSave: nothing } = basis

  // When a lever's room shrinks (say they log more SRS so far), the setting is pulled back with
  // it and stays there: drawn at once, and handed to the owner of the plan to keep.
  const levers = useMemo(() => clampLevers(picked, capacity), [picked, capacity])
  const needsClamp = !sameLevers(levers, picked)
  useEffect(() => {
    if (needsClamp) onLeversChange(levers)
  }, [needsClamp, levers, onLeversChange])

  const total = totalOf(levers)
  const withTopUps = useMemo(
    () => (total === 0 ? baseline : calculateTax(basis.profile, rules, total)),
    [basis.profile, baseline, rules, total],
  )
  // What the extra donations alone save, from the headline tax: the three figures shown (donation,
  // top-ups, final tax) then add up to the headline.
  const donationSaved = extraDonation > 0 ? roundToCents(breakdown.netTax - baseline.netTax) : 0
  const donationRebateKept =
    extraDonation > 0
      ? roundToCents(breakdown.parenthoodRebateUsed - baseline.parenthoodRebateUsed)
      : 0
  const headlineRebateCovers = breakdown.netTax === 0 && breakdown.parenthoodRebateUsed > 0

  // The rebate already covers the tax: there are no savings to chart, only rebate to keep.
  const rebateCovers = baseline.netTax === 0
  // A suggestion needs tax to save and room in the person's own levers to put it in.
  const canSuggest = !rebateCovers && capacity.srs + capacity.cpfSelf > 0

  return (
    <section id={SAVINGS_SECTION_ID} aria-labelledby={SAVINGS_HEADING_ID} className={classes.panel}>
      <Title order={2} id={SAVINGS_HEADING_ID} tabIndex={-1} mb="md">
        {profile.residency === 'foreigner'
          ? 'Reduce your tax with SRS contributions'
          : 'Reduce your tax with SRS or CPF top-ups'}
      </Title>

      <div className={classes.body}>
        {nothing ? (
          <Text maw="68ch">{nothing}</Text>
        ) : (
          <>
            {rebateCovers ? (
              <Text maw="68ch">{REBATE_COVERS_TAX}</Text>
            ) : (
              <SavingsCurveChart curve={curve} selected={total} />
            )}
            {canSuggest && (
              <SuggestionControls
                capacity={capacity}
                curve={curve}
                familyAmount={levers.cpfFamily}
                // Suggestions are for the person's own levers; the family slider stays as set.
                onApply={(suggestion) =>
                  onLeversChange({ ...suggestion, cpfFamily: levers.cpfFamily })
                }
              />
            )}
            {/* The sliders and what they save read as one group. */}
            <div className={classes.leverGroup}>
              <LeverSliders
                capacity={capacity}
                value={levers}
                onChange={onLeversChange}
                retirementLabel={retirementAccountName(profile, rules)}
                rules={rules}
              />
              <LeverOutcome
                total={total}
                headline={breakdown}
                baseline={baseline}
                withTopUps={withTopUps}
                withExtraDonation={extraDonation > 0}
                rebateCovers={rebateCovers}
              />
            </div>
          </>
        )}

        {/* Always shown, so a gift that brings the tax to $0 can still be changed back. */}
        <DonationLever
          extra={extraDonation}
          onChange={onExtraDonationChange}
          saved={donationSaved}
          rebateKept={donationRebateKept}
          rebateCovers={headlineRebateCovers}
        />

        {!nothing && !rebateCovers && (
          <div>
            <Title order={3} mb="sm">
              How your savings break down
            </Title>
            <SavingsSegments curve={curve} />
          </div>
        )}
      </div>
    </section>
  )
}
