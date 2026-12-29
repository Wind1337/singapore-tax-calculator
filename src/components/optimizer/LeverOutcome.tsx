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
            ? 'Adjust the sliders to see how much of your Parenthood Tax Rebate you can carry forward.'
            : 'Adjust the sliders to see how much tax you can save.'}
        </Text>
      ) : rebateCovers ? (
        <Text fw={600} c="var(--sg-kept)">
          {rebateKept > 0
            ? `Contributing ${formatSGDAuto(total)} leaves ${formatSGD(rebateKept, { cents: true })} more of your Parenthood Tax Rebate for future years.`
            : `Contributing ${formatSGDAuto(total)} won't carry forward any more of your Parenthood Tax Rebate.`}
        </Text>
      ) : (
        <>
          <Text fw={600} c="var(--sg-kept)">
            {`Contributing ${formatSGDAuto(total)} saves you ${formatSGD(saved, { cents: true })} in tax (${formatCentsPerDollar(saved / total)} back per $1).`}
          </Text>
          <Text>
            {`${withExtraDonation ? 'Including your extra donation, your' : 'Your'} estimated tax drops from ${formatSGD(headline.netTax, { cents: true })} to ${formatSGD(withTopUps.netTax, { cents: true })}.`}
          </Text>
          {rebateKept > 0 && (
            <Text>{`This also leaves ${formatSGD(rebateKept, { cents: true })} more of your Parenthood Tax Rebate for future years.`}</Text>
          )}
        </>
      )}
    </div>
  )
}
