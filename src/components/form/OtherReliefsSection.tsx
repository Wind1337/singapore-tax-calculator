import { ageAtEndOfIncomeYear } from '@/domain/profile'
import { disabilityExtra } from '@/domain/reliefs/earned-income'
import { formatSGD } from '@/lib/format'
import { FormSection } from './FormSection'
import { MoneyInput } from './MoneyInput'
import type { FormSectionProps } from './types'

export function OtherReliefsSection({ profile, update, rules }: FormSectionProps) {
  return (
    <FormSection id="other-reliefs" title="Other reliefs">
      <MoneyInput
        id="other-reliefs-amount"
        label="Other reliefs"
        help={`Reliefs this page doesn't cover, such as Life Insurance Relief or Sibling Relief (Disability). Don't include reliefs already handled above, or SRS and CPF top-ups. If you have a disability, your Earned Income Relief is higher: add ${formatSGD(disabilityExtra(ageAtEndOfIncomeYear(profile, rules), rules))} here.`}
        placeholder="e.g. 2,000"
        value={profile.otherReliefs}
        onChange={(otherReliefs) => update({ otherReliefs })}
      />
      <MoneyInput
        id="donations"
        label="Donations"
        help={`Cash gifts to approved charities in ${rules.incomeYear}. ${rules.donationMultiplier}× tax deduction.`}
        placeholder="e.g. 500"
        value={profile.donations}
        onChange={(donations) => update({ donations })}
      />
      <MoneyInput
        id="parenthood-rebate"
        label="Parenthood Tax Rebate balance"
        help="What is left of your rebate for children born or adopted. It comes off your tax after other rebates."
        placeholder="e.g. 5,000"
        value={profile.parenthoodTaxRebateBalance}
        onChange={(parenthoodTaxRebateBalance) => update({ parenthoodTaxRebateBalance })}
      />
    </FormSection>
  )
}
