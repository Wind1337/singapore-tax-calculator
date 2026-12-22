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
        help={`Any reliefs not listed above, such as Life Insurance Relief or Sibling Relief (Disability). Don't include SRS or CPF top-ups. If you have a disability, add your extra ${formatSGD(disabilityExtra(ageAtEndOfIncomeYear(profile, rules), rules))} Earned Income Relief here.`}
        placeholder="e.g. 2,000"
        value={profile.otherReliefs}
        onChange={(otherReliefs) => update({ otherReliefs })}
      />
      <MoneyInput
        id="donations"
        label="Donations"
        help={`Cash donations to approved charities (IPCs) in ${rules.incomeYear} qualify for a ${rules.donationMultiplier}× tax deduction.`}
        placeholder="e.g. 500"
        value={profile.donations}
        onChange={(donations) => update({ donations })}
      />
      <MoneyInput
        id="parenthood-rebate"
        label="Parenthood Tax Rebate balance"
        help="Your remaining Parenthood Tax Rebate balance. It's deducted from your tax payable after any other rebates."
        placeholder="e.g. 5,000"
        value={profile.parenthoodTaxRebateBalance}
        onChange={(parenthoodTaxRebateBalance) => update({ parenthoodTaxRebateBalance })}
      />
    </FormSection>
  )
}
