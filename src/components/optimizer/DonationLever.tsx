import { Text, Title } from '@mantine/core'
import { MoneyInput } from '@/components/form/MoneyInput'
import { roundToCents } from '@/domain/money'
import { formatCentsPerDollar, formatSGD, formatSGDAuto } from '@/lib/format'
import classes from './DonationLever.module.css'

interface DonationLeverProps {
  /** Donations the person would add on top of what they have entered, in SGD. */
  extra: number
  onChange: (extra: number) => void
  /** The tax the extra donations would save, in SGD. */
  saved: number
  /** Parenthood Tax Rebate freed up for future years by the extra donations, in SGD. */
  rebateKept?: number
  /** The Parenthood Tax Rebate already covers the headline tax before donations. */
  rebateCovers?: boolean
}

/** An "extra donations" field and, once there is an extra, what it saves in tax or keeps in rebate. */
export function DonationLever({
  extra,
  onChange,
  saved,
  rebateKept = 0,
  rebateCovers = false,
}: DonationLeverProps) {
  const netCost = Math.max(0, roundToCents(extra - saved))
  return (
    <div className={classes.donation}>
      <Title order={3}>Or donate to charity</Title>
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
        {extra > 0 &&
          (rebateCovers ? (
            <Text>
              {rebateKept > 0
                ? `Donating ${formatSGDAuto(extra)} more leaves ${formatSGD(rebateKept, { cents: true })} more of your Parenthood Tax Rebate for future years.`
                : `Donating ${formatSGDAuto(extra)} more won't carry forward any more of your Parenthood Tax Rebate.`}
            </Text>
          ) : (
            <>
              <Text>
                {`Donating ${formatSGDAuto(extra)} more saves you ${formatSGD(saved, { cents: true })} in tax (${formatCentsPerDollar(saved / extra)} per $1), with a net cost of ${formatSGD(netCost, { cents: true })}.`}
              </Text>
              {rebateKept > 0 && (
                <Text>{`This also leaves ${formatSGD(rebateKept, { cents: true })} more of your Parenthood Tax Rebate for future years.`}</Text>
              )}
            </>
          ))}
      </div>
    </div>
  )
}
