import { Text, Title } from '@mantine/core'
import { MoneyInput } from '@/components/form/MoneyInput'
import { formatCentsPerDollar, formatSGD, formatSGDAuto } from '@/lib/format'
import classes from './DonationLever.module.css'

interface DonationLeverProps {
  /** Donations the person would add on top of what they have entered, in SGD. */
  extra: number
  onChange: (extra: number) => void
  /** The tax the extra donations would save, in SGD. */
  saved: number
}

/** An "extra donations" field and, once there is an extra, what it saves in tax. */
export function DonationLever({ extra, onChange, saved }: DonationLeverProps) {
  return (
    <div className={classes.donation}>
      <Title order={3}>Or give to charity</Title>
      <div className={classes.field}>
        <MoneyInput
          id="extra-donation"
          label="Extra donations this year"
          placeholder="e.g. 1,000"
          value={extra}
          onChange={onChange}
        />
      </div>
      <div aria-live="polite">
        {extra > 0 && (
          <Text>
            {`Giving ${formatSGDAuto(extra)} more saves ${formatSGD(saved, { cents: true })} in tax (${formatCentsPerDollar(saved / extra)} per $1 given). The rest is your gift.`}
          </Text>
        )}
      </div>
    </div>
  )
}
