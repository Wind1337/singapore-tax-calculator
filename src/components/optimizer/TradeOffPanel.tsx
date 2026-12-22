import { Accordion, Table, Text, VisuallyHidden } from '@mantine/core'
import type { YearRules } from '@/domain/rules'
import { formatDate, formatMonthYear, previousDay } from '@/lib/dates'
import { formatSGD } from '@/lib/format'
import accordion from '@/components/accordion.module.css'
import classes from './TradeOffPanel.module.css'

type RetirementAgeSchedule = YearRules['retirementFacts']['srsRetirementAgeSchedule']

/** "Your retirement age is locked in when you make your first contribution (62 before July 2022, 63 up to June 2026, ...)." */
function srsAgeSentence(schedule: RetirementAgeSchedule): string {
  const parts = schedule.map(({ age }, index) => {
    const next = schedule[index + 1]?.firstContributionFrom
    const from = schedule[index].firstContributionFrom
    if (next && !from) return `${age} before ${formatMonthYear(next)}`
    if (next) return `${age} up to ${formatMonthYear(previousDay(next))}`
    return from ? `${age} from ${formatMonthYear(from)}` : `${age}`
  })
  return `Your retirement age is locked in when you make your first contribution (${parts.join(', ')}).`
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
      label: 'Annual limit',
      srs: `${formatSGD(srs.capCitizenPr)} for citizens and PRs; ${formatSGD(srs.capForeigner)} for foreigners.`,
      cpf: `${formatSGD(cpfTopUp.selfCap)} for yourself (across your Special, Retirement and MediSave Accounts) and ${formatSGD(cpfTopUp.familyCap)} for family. Tax relief stops once your Special or Retirement Account reaches the Full Retirement Sum (${formatSGD(cpfTopUp.fullRetirementSum)}), or your MediSave reaches the Basic Healthcare Sum.`,
    },
    {
      label: 'Interest and returns',
      srs: "Idle cash in an SRS account earns minimal interest. You'll need to invest it yourself, and returns aren't guaranteed.",
      cpf: `At least ${facts.cpfInterestFloorPct}% a year on Special and Retirement Account savings until ${formatDate(facts.cpfInterestFloorUntil)}, plus extra interest on the first tier of your combined CPF balances.`,
    },
    {
      label: 'Withdrawals',
      srs: `Any time, though withdrawing before your SRS retirement age means the full amount is taxed plus a ${facts.srsEarlyPenaltyPct}% penalty. ${srsAgeSentence(facts.srsRetirementAgeSchedule)}`,
      cpf: `Cannot be withdrawn in cash. Funds stay in your Special Account until age ${cpfTopUp.retirementAccountFromAge} (top-ups from ${cpfTopUp.retirementAccountFromAge} go to your Retirement Account) and later pay out as monthly retirement income.`,
    },
    {
      label: 'Tax on withdrawals',
      srs: `From your SRS retirement age, only ${facts.srsTaxablePct}% of each withdrawal is taxable. You can spread withdrawals over up to ${facts.srsWithdrawalYears} years. With no other taxable income, withdrawing up to ${formatSGD(facts.srsTaxFreeWithdrawalPerYear)} a year means you pay no tax.`,
      cpf: 'Tax-free.',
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
            Both give you the same dollar-for-dollar tax relief. The main difference is what happens
            to your money once it's in.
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
            Cash top-ups are irreversible. Any top-up that receives a government matching grant
            (MRSS or MMSS) doesn't qualify for tax relief.
          </Text>
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  )
}
