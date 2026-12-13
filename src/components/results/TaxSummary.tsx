import { Text } from '@mantine/core'
import { getRules } from '@/domain/rules'
import type { TaxBreakdown } from '@/domain/results'
import { formatCentsPerDollar, formatPercent, formatSGD } from '@/lib/format'
import { TAX_SUMMARY_ID } from './anchors'
import classes from './TaxSummary.module.css'

/** What follows the tax figure: why it is $0 when it is, otherwise the rates. */
function explanation(breakdown: TaxBreakdown): string {
  const ya = `in tax for YA${breakdown.ya}.`
  if (breakdown.netTax === 0 && breakdown.parenthoodRebateUsed > 0) {
    return `${ya} Your Parenthood Tax Rebate covers this year's tax.`
  }
  const rules = getRules(breakdown.ya)
  const zeroBandTop = rules.taxBrackets.find((band) => band.rate === 0)?.upTo
  if (breakdown.grossTax === 0 && zeroBandTop != null) {
    return `${ya} Your reliefs already bring your taxable income below ${formatSGD(zeroBandTop)}.`
  }
  const share = `${ya} That's ${formatPercent(breakdown.effectiveRate)} of your income;`
  // At the cap another dollar of relief saves nothing, whatever the rate on the next dollar of income.
  if (breakdown.reliefs.total >= rules.reliefCap) {
    return `${share} your reliefs are already at the ${formatSGD(rules.reliefCap)} cap.`
  }
  return `${share} each extra $1 of relief now saves ${formatCentsPerDollar(breakdown.marginalRate)}.`
}

/** The tax as a sentence, not a dashboard tile. */
export function TaxSummary({ breakdown }: { breakdown: TaxBreakdown }) {
  // No salary and no bonus: there is nothing to tax yet.
  if (breakdown.employmentIncome === 0) {
    return <Text>Enter your salary to see your tax.</Text>
  }

  return (
    <div id={TAX_SUMMARY_ID}>
      <Text>You'll pay about</Text>
      <p className={classes.figure}>{formatSGD(breakdown.netTax, { cents: true })}</p>
      <Text maw="68ch">{explanation(breakdown)}</Text>
    </div>
  )
}
