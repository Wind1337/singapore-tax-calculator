import { Text } from '@mantine/core'
import type { TaxBreakdown } from '@/domain/results'
import type { YearRules } from '@/domain/rules'
import { formatCentsPerDollar, formatPercent, formatSGD } from '@/lib/format'
import { TAX_SUMMARY_ID } from './anchors'
import classes from './TaxSummary.module.css'

/** What follows the tax figure: why it is $0 when it is, otherwise the rates. */
function explanation(breakdown: TaxBreakdown, rules: YearRules): string {
  const ya = `in tax for YA${breakdown.ya}`
  if (breakdown.netTax === 0 && breakdown.parenthoodRebateUsed > 0) {
    return `${ya}. Your Parenthood Tax Rebate covers this year's tax.`
  }
  const zeroBandTop = rules.taxBrackets.find((band) => band.rate === 0)?.upTo
  if (breakdown.grossTax === 0 && zeroBandTop != null) {
    return `${ya}. Your chargeable income is ${formatSGD(zeroBandTop)} or less.`
  }
  const share = `${ya} (${formatPercent(breakdown.effectiveRate)} of your income).`
  // At the cap another dollar of relief saves nothing, whatever the rate on the next dollar of income.
  if (breakdown.reliefs.total >= rules.reliefCap) {
    return `${share} You've already reached the ${formatSGD(rules.reliefCap)} relief cap.`
  }
  return `${share} Every extra $1 of tax relief saves you ${formatCentsPerDollar(breakdown.marginalRate)}.`
}

/** The tax as a sentence, not a dashboard tile. */
export function TaxSummary({ breakdown, rules }: { breakdown: TaxBreakdown; rules: YearRules }) {
  // No salary and no bonus: there is nothing to tax yet.
  if (breakdown.employmentIncome === 0) {
    return <Text>Enter your salary to see your tax.</Text>
  }

  return (
    <div id={TAX_SUMMARY_ID}>
      <Text>You'll pay about</Text>
      <p className={classes.figure}>{formatSGD(breakdown.netTax, { cents: true })}</p>
      <Text maw="68ch">{explanation(breakdown, rules)}</Text>
    </div>
  )
}
