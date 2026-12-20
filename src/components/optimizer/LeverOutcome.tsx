import { Text } from '@mantine/core'
import { roundToCents } from '@/domain/money'
import type { TaxBreakdown } from '@/domain/results'
import { formatCentsPerDollar, formatSGD, formatSGDAuto } from '@/lib/format'
import classes from './LeverOutcome.module.css'

interface LeverOutcomeProps {
  /** Total put into the levers, in SGD. */
  total: number
  /** The tax with no extra donation and no top-ups: the figure at the top of the page. */
  headline: TaxBreakdown
  /** The tax after any extra donation, before top-ups. Top-up savings are measured from here. */
  baseline: TaxBreakdown
  /** The tax after any extra donation and the top-ups. */
  withTopUps: TaxBreakdown
  /** Whether there is an extra donation, which the final line then says. */
  withExtraDonation: boolean
  /** The Parenthood Tax Rebate already covers the tax, so what the top-ups keep is rebate. */
  rebateCovers: boolean
}

/**
 * What the chosen top-ups do. The saving is measured from the tax after any extra donation, but
 * the final line compares with the headline tax, so the donation's saving, the top-ups' saving
 * and the final tax all reconcile with the number at the top.
 */
export function LeverOutcome({
  total,
  headline,
  baseline,
  withTopUps,
  withExtraDonation,
  rebateCovers,
}: LeverOutcomeProps) {
  const saved = roundToCents(baseline.netTax - withTopUps.netTax)
  const rebateKept = roundToCents(baseline.parenthoodRebateUsed - withTopUps.parenthoodRebateUsed)

  return (
    <div aria-live="polite" className={classes.outcome}>
      {total === 0 ? (
        <Text>
          {rebateCovers
            ? "Move a slider to see how much of the rebate you'd keep."
            : "Move a slider to see how much tax you'd save."}
        </Text>
      ) : rebateCovers ? (
        <Text fw={600} c="var(--sg-kept)">
          {rebateKept > 0
            ? `Putting in ${formatSGDAuto(total)} keeps ${formatSGD(rebateKept)} of Parenthood Tax Rebate for later years.`
            : `Putting in ${formatSGDAuto(total)} won't keep any more of your Parenthood Tax Rebate.`}
        </Text>
      ) : (
        <>
          <Text fw={600} c="var(--sg-kept)">
            {`Putting in ${formatSGDAuto(total)} saves ${formatSGD(saved, { cents: true })}: ${formatCentsPerDollar(saved / total)} back for every $1.`}
          </Text>
          <Text>
            {`${withExtraDonation ? 'With your extra donation, your' : 'Your'} tax would be ${formatSGD(withTopUps.netTax, { cents: true })} instead of ${formatSGD(headline.netTax, { cents: true })}.`}
          </Text>
          {rebateKept > 0 && (
            <Text>{`This keeps ${formatSGD(rebateKept)} of Parenthood Tax Rebate for later years.`}</Text>
          )}
        </>
      )}
    </div>
  )
}
