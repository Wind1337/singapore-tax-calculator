import { Anchor, Stack, Text } from '@mantine/core'
import { carriedOverNote } from '@/domain/rules'
import type { YearRules } from '@/domain/rules'
import { formatDate } from '@/lib/dates'
import { repoUrl } from '@/lib/repo-url'
import classes from './Footer.module.css'

const IRAS_RATES_URL =
  'https://www.iras.gov.sg/taxes/individual-income-tax/basics-of-individual-income-tax/tax-residency-and-tax-rates/individual-income-tax-rates'

export function Footer({ rules }: { rules: YearRules }) {
  const url = repoUrl()
  return (
    <footer className={classes.footer}>
      <Stack gap="xs" maw="68ch">
        <Text size="sm" c="dimmed">
          This is an estimate, not tax advice. Nothing you type is sent anywhere or saved. Check your
          figures against{' '}
          <Anchor href={IRAS_RATES_URL} target="_blank" rel="noreferrer">
            IRAS's individual income tax rates
          </Anchor>{' '}
          before you act.
        </Text>
        <Text size="sm" c="dimmed">
          {[`Rules last checked ${formatDate(rules.rulesCheckedOn)}.`, carriedOverNote(rules)].filter(Boolean).join(' ')}
        </Text>
        <Text size="sm" c="dimmed">
          Sources: listed at the top of each file in src/domain/rules/ in{' '}
          {url ? (
            <Anchor href={url} target="_blank" rel="noreferrer">
              this project's repository
            </Anchor>
          ) : (
            "this project's repository"
          )}
          .
        </Text>
      </Stack>
    </footer>
  )
}
