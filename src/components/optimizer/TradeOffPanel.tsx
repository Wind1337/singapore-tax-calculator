import { Accordion, Table, Text, VisuallyHidden } from '@mantine/core'
import type { YearRules } from '@/domain/rules'
import { formatDate, formatMonthYear, previousDay } from '@/lib/dates'
import { formatSGD } from '@/lib/format'
import accordion from '@/components/accordion.module.css'
import classes from './TradeOffPanel.module.css'

type RetirementAgeSchedule = YearRules['retirementFacts']['srsRetirementAgeSchedule']

/** "That age is fixed by your first contribution: 62 if before July 2022, 63 until June 2026, ..." */
function srsAgeSentence(schedule: RetirementAgeSchedule): string {
  const parts = schedule.map(({ age }, index) => {
    const next = schedule[index + 1]?.firstContributionFrom
    const from = schedule[index].firstContributionFrom
    if (next && !from) return `${age} if before ${formatMonthYear(next)}`
    if (next) return `${age} until ${formatMonthYear(previousDay(next))}`
    return from ? `${age} from ${formatMonthYear(from)}` : `${age}`
  })
  return `That age is fixed by your first contribution: ${parts.join(', ')}.`
}

interface Row {
  label: string
  srs: string
  cpf: string
}

/** What differs between the two ways of getting the same relief, from the rules alone. */
function tradeOffRows(rules: YearRules): Row[] {
  const { srs, cpfTopUp, retirementFacts: facts } = rules
  return [
    {
      label: 'Yearly limit',
      srs: `${formatSGD(srs.capCitizenPr)} for citizens and PRs, ${formatSGD(srs.capForeigner)} for foreigners.`,
      cpf: `${formatSGD(cpfTopUp.selfCap)} for yourself, across your Special, Retirement and MediSave Accounts, and ${formatSGD(cpfTopUp.familyCap)} for family. Relief stops once your Special or Retirement Account reaches the Full Retirement Sum (${formatSGD(cpfTopUp.fullRetirementSum)}), or your MediSave reaches the Basic Healthcare Sum.`,
    },
    {
      label: 'What it earns',
      srs: 'Cash in an SRS account earns little interest. You choose how to invest it, so the return is up to you and can go down.',
      cpf: `Interest of at least ${facts.cpfInterestFloorPct}% a year on Special and Retirement Account savings until ${formatDate(facts.cpfInterestFloorUntil)}, plus extra interest on the first part of your combined balances.`,
    },
    {
      label: 'Taking the money out',
      srs: `Any time, but before your SRS retirement age the whole withdrawal is taxed and a ${facts.srsEarlyPenaltyPct}% penalty applies. ${srsAgeSentence(facts.srsRetirementAgeSchedule)}`,
      cpf: `Locked in. It stays in your Special Account until age ${cpfTopUp.retirementAccountFromAge} (top-ups after ${cpfTopUp.retirementAccountFromAge} go to your Retirement Account), then pays out as monthly income from your payout age.`,
    },
    {
      label: 'Tax when you take it out',
      srs: `From that age only ${facts.srsTaxablePct}% of each withdrawal is taxed. Spreading withdrawals over up to ${facts.srsWithdrawalYears} years keeps each year's tax low: about ${formatSGD(facts.srsTaxFreeWithdrawalPerYear)} a year costs roughly no tax if you have no other income.`,
      cpf: 'None.',
    },
    {
      label: 'Who can use it',
      srs: 'Citizens, PRs and foreigners.',
      cpf: 'Citizens and PRs only.',
    },
  ]
}

export function TradeOffPanel({ rules }: { rules: YearRules }) {
  return (
    <Accordion order={2} keepMounted={false} transitionDuration={0} classNames={accordion}>
      <Accordion.Item value="trade-offs">
        <Accordion.Control>SRS or CPF top-up?</Accordion.Control>
        <Accordion.Panel>
          <Text maw="68ch" mb="md">
            Both lower your tax by the same amount for each dollar. They differ in what happens to
            the money afterwards.
          </Text>
          <Table className={classes.table} layout="fixed" verticalSpacing="sm" withRowBorders>
            <Table.Thead>
              <Table.Tr>
                <Table.Th className={classes.rowLabel}>
                  <VisuallyHidden>What differs</VisuallyHidden>
                </Table.Th>
                <Table.Th scope="col">SRS</Table.Th>
                <Table.Th scope="col">CPF top-up</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {tradeOffRows(rules).map((row) => (
                <Table.Tr key={row.label}>
                  <Table.Th scope="row" className={classes.rowLabel}>
                    {row.label}
                  </Table.Th>
                  <Table.Td data-label="SRS">{row.srs}</Table.Td>
                  <Table.Td data-label="CPF top-up">{row.cpf}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
          <Text size="sm" c="dimmed" maw="68ch" mt="md">
            Top-ups can't be undone. A top-up that earns a government match (MRSS or MMSS) gets no
            tax relief.
          </Text>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  )
}
