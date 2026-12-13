import { ageAtEndOfIncomeYear } from '@/domain/profile'
import { formatSGD } from '@/lib/format'
import { FormSection } from './FormSection'
import { MoneyInput } from './MoneyInput'
import { OptionalMoneyInput } from './OptionalMoneyInput'
import type { FormSectionProps } from './types'

export function AlreadyPutInSection({ profile, update, rules }: FormSectionProps) {
  const isCitizenPr = profile.residency === 'citizen-pr'
  // An unknown age is taken as the youngest group, which is under the Retirement Account age.
  const age = ageAtEndOfIncomeYear(profile, rules)
  const hasRetirementAccount = age !== null && age >= rules.cpfTopUp.retirementAccountFromAge

  return (
    <FormSection id="already-put-in" title="Already put in this year">
      <MoneyInput
        id="srs-so-far"
        label="SRS contributions"
        help={`Paid into your SRS account in ${rules.incomeYear}.`}
        placeholder="e.g. 5,000"
        value={profile.srsSoFar}
        onChange={(srsSoFar) => update({ srsSoFar })}
      />
      {isCitizenPr && (
        <>
          <MoneyInput
            id="cpf-top-up-self"
            label="CPF top-up for yourself"
            help="Cash top-ups to your own CPF account."
            placeholder="e.g. 2,000"
            value={profile.cpfTopUpSelfSoFar}
            onChange={(cpfTopUpSelfSoFar) => update({ cpfTopUpSelfSoFar })}
          />
          <MoneyInput
            id="cpf-top-up-family"
            label="CPF top-up for family"
            help="Cash top-ups to a family member's CPF account."
            placeholder="e.g. 2,000"
            value={profile.cpfTopUpFamilySoFar}
            onChange={(cpfTopUpFamilySoFar) => update({ cpfTopUpFamilySoFar })}
          />
          <OptionalMoneyInput
            id="retirement-balance"
            label={
              hasRetirementAccount
                ? 'Retirement Account (RA) balance'
                : 'Special Account (SA) balance'
            }
            help={`Optional. Top-ups only get tax relief until your ${hasRetirementAccount ? 'RA' : 'SA'} balance reaches the Full Retirement Sum (${formatSGD(rules.cpfTopUp.fullRetirementSum)}). Enter your current balance to see how much room is left.`}
            placeholder="e.g. 80,000"
            value={profile.retirementBalance}
            onChange={(retirementBalance) => update({ retirementBalance })}
          />
        </>
      )}
    </FormSection>
  )
}
