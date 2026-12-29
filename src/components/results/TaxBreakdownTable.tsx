import { Accordion, List, Table, Text, Title } from '@mantine/core'
import type { TaxBreakdown } from '@/domain/results'
import type { YearRules } from '@/domain/rules'
import { taxByBand } from '@/domain/tax/progressive'
import { formatPercent, formatSGD, formatSGDAuto } from '@/lib/format'
import accordion from '@/components/accordion.module.css'
import classes from './TaxBreakdownTable.module.css'

type RowKind = 'line' | 'relief' | 'band' | 'subtotal' | 'total' | 'group'

/** Plain `line` rows need no styling of their own. */
const ROW_CLASS: Partial<Record<RowKind, string>> = {
  relief: classes.relief,
  band: classes.band,
  subtotal: classes.subtotal,
  total: classes.total,
  group: classes.group,
}

interface Row {
  key: string
  label: string
  /** Small print beside the label. */
  note?: string
  /** Absent on a row that only names a group. */
  amount?: number
  kind: RowKind
}

/** Income to net tax, one step per row, in the order IRAS works it out. */
function breakdownRows(breakdown: TaxBreakdown, rules: YearRules): Row[] {
  const { reliefs } = breakdown
  const rows: Row[] = [
    { key: 'income', label: 'Employment income', amount: breakdown.employmentIncome, kind: 'line' },
  ]
  if (breakdown.donationsDeduction > 0) {
    rows.push({
      key: 'donations',
      label: 'Less: donations',
      note: `${rules.donationMultiplier}× deduction`,
      amount: breakdown.donationsDeduction,
      kind: 'line',
    })
  }
  rows.push({ key: 'assessable', label: 'Assessable income', amount: breakdown.assessableIncome, kind: 'subtotal' })

  if (reliefs.lines.length > 0) {
    rows.push({ key: 'reliefs', label: 'Less: reliefs', kind: 'group' })
    for (const line of reliefs.lines) {
      rows.push({ key: line.id, label: line.label, amount: line.amount, kind: 'relief' })
    }
    rows.push({
      key: 'reliefs-total',
      label: 'Total reliefs',
      note: reliefs.capApplied ? `capped at ${formatSGD(rules.reliefCap)}` : undefined,
      amount: reliefs.total,
      kind: 'subtotal',
    })
  }

  rows.push({
    key: 'chargeable',
    label: 'Chargeable income',
    amount: breakdown.chargeableIncome,
    kind: 'subtotal',
  })
  // The tax in each band the income reaches; these add up to the tax before rebates.
  taxByBand(breakdown.chargeableIncome, rules.taxBrackets).forEach((band, index) => {
    rows.push({
      key: `band-${band.from}`,
      label: `${index === 0 ? 'First' : 'Next'} ${formatSGDAuto(band.to - band.from)} at ${formatPercent(band.rate)}`,
      amount: band.tax,
      kind: 'band',
    })
  })
  rows.push({ key: 'gross', label: 'Tax before rebates', amount: breakdown.grossTax, kind: 'line' })
  if (breakdown.pitRebate > 0) {
    rows.push({ key: 'pit', label: 'Personal income tax rebate', amount: breakdown.pitRebate, kind: 'line' })
  }
  if (breakdown.parenthoodRebateUsed > 0) {
    rows.push({
      key: 'ptr',
      label: 'Parenthood Tax Rebate',
      amount: breakdown.parenthoodRebateUsed,
      kind: 'line',
    })
  }
  rows.push({ key: 'net', label: 'Net tax', amount: breakdown.netTax, kind: 'total' })
  return rows
}

/** One line of the table, with the figure on each side it exists on. */
interface SideBySideRow {
  key: string
  kind: RowKind
  now?: Row
  plan?: Row
}

/**
 * The rows of both breakdowns, each once, in the existing order. A row is the same row on both
 * sides when it has the same key (reliefs by id, bands by where they start). A row only the plan
 * has goes right after the plan's row before it, so it lands next to its neighbours.
 */
function sideBySide(now: Row[], plan: Row[]): SideBySideRow[] {
  const merged: SideBySideRow[] = now.map((row) => ({ key: row.key, kind: row.kind, now: row }))
  plan.forEach((row, index) => {
    const same = merged.find((other) => other.key === row.key)
    if (same) {
      same.plan = row
      return
    }
    const after = index === 0 ? 0 : merged.findIndex((other) => other.key === plan[index - 1].key) + 1
    merged.splice(after, 0, { key: row.key, kind: row.kind, plan: row })
  })
  return merged
}

/**
 * What to call a row. Both sides usually word it the same; where they differ (a band that holds
 * less income with the plan, a relief cap only one side reaches), the plan's wording goes in the
 * small print, so the figure in each column still has its own description.
 */
function wording({ now, plan }: SideBySideRow): { label: string; note?: string } {
  if (!now) return plan ? { label: plan.label, note: plan.note } : { label: '' }
  if (!plan) return { label: now.label, note: now.note }
  const notes =
    now.note === plan.note
      ? [now.note]
      : [now.note && `${now.note} now`, plan.note && `${plan.note} with your plan`]
  if (plan.label !== now.label) notes.push(`${plan.label} with your plan`)
  return { label: now.label, note: notes.filter(Boolean).join('; ') || undefined }
}

/** An amount, or a dash where the row does not exist on that side. */
function cell(row: Row | undefined): string {
  return row?.amount === undefined ? '—' : formatSGD(row.amount, { cents: true })
}

interface TaxBreakdownTableProps {
  /** The tax now. */
  breakdown: TaxBreakdown
  /** The tax after the person's plan; with it, the table has a column for each. */
  planned?: TaxBreakdown | null
  rules: YearRules
}

export function TaxBreakdownTable({ breakdown, planned = null, rules }: TaxBreakdownTableProps) {
  const rows = sideBySide(breakdownRows(breakdown, rules), planned ? breakdownRows(planned, rules) : [])
  const columns = planned ? (['now', 'plan'] as const) : (['now'] as const)
  const assumptions = [...new Set([...breakdown.assumptions, ...(planned?.assumptions ?? [])])]

  return (
    <Accordion order={2} keepMounted={false} transitionDuration={0} classNames={accordion}>
      <Accordion.Item value="breakdown">
        <Accordion.Control>How your tax is calculated</Accordion.Control>
        <Accordion.Panel>
          <div className={classes.scroller}>
            <Table
              className={planned ? `${classes.table} ${classes.sideBySide}` : classes.table}
              withRowBorders
              aria-label="Tax calculation breakdown"
            >
              {planned && (
                <Table.Thead>
                  <Table.Tr>
                    <Table.Td />
                    <Table.Th scope="col" className={classes.amountHeading}>
                      Now
                    </Table.Th>
                    <Table.Th scope="col" className={classes.amountHeading}>
                      With your plan
                    </Table.Th>
                  </Table.Tr>
                </Table.Thead>
              )}
              <Table.Tbody>
                {rows.map((row) => {
                  const { label, note } = wording(row)
                  // A row that only names a group has no figure on either side.
                  const names = row.now?.amount === undefined && row.plan?.amount === undefined
                  return (
                    <Table.Tr key={row.key} className={ROW_CLASS[row.kind]}>
                      <Table.Th scope="row" className={classes.label} colSpan={names ? columns.length + 1 : 1}>
                        {label}
                        {note && <span className={classes.note}>{note}</span>}
                      </Table.Th>
                      {!names &&
                        columns.map((column) => (
                          <Table.Td key={column} className={classes.amount}>
                            {cell(row[column])}
                          </Table.Td>
                        ))}
                    </Table.Tr>
                  )
                })}
              </Table.Tbody>
            </Table>
          </div>

          {assumptions.length > 0 && (
            <div className={classes.assumptions}>
              <Title order={3} mb="sm">
                What this estimate assumes
              </Title>
              <List size="sm" spacing={4}>
                {assumptions.map((note) => (
                  <List.Item key={note}>
                    <Text size="sm" component="span">
                      {note}
                    </Text>
                  </List.Item>
                ))}
              </List>
            </div>
          )}
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  )
}
