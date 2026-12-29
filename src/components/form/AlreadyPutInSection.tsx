import { hasRetirementAccount } from '@/domain/profile'
import { formatSGD } from '@/lib/format'
import { FormSection } from './FormSection'
import { MoneyInput } from './MoneyInput'
import { familyTopUpRule } from './family-top-up'
import { OptionalMoneyInput } from './OptionalMoneyInput'
import type { FormSectionProps } from './types'

export function AlreadyPutInSection({ profile, update, rules }: FormSectionProps) {
  const isCitizenPr = profile.residency === 'citizen-pr'
  const hasRa = hasRetirementAccount(profile, rules)

  return (
    <FormSection id="already-put-in" title="Already contributed this year">
      <MoneyInput
        id="srs-so-far"
        label="SRS contributions"
        help={`Amount already contributed to your SRS account in ${rules.incomeYear}.`}
        placeholder="e.g. 5,000"
        value={profile.srsSoFar}
        onChange={(srsSoFar) => update({ srsSoFar })}
      />
      {isCitizenPr && (
        <>
          <MoneyInput
            id="cpf-top-up-self"
            label="CPF top-up for yourself"
            help="Cash top-ups to your own Special, Retirement or MediSave Account."
            placeholder="e.g. 2,000"
            value={profile.cpfTopUpSelfSoFar}
            onChange={(cpfTopUpSelfSoFar) => update({ cpfTopUpSelfSoFar })}
          />
          <MoneyInput
            id="cpf-top-up-family"
            label="CPF top-up for family"
            help={`Cash top-ups for ${familyTopUpRule(rules)}`}
            placeholder="e.g. 2,000"
            value={profile.cpfTopUpFamilySoFar}
            onChange={(cpfTopUpFamilySoFar) => update({ cpfTopUpFamilySoFar })}
          />
          <OptionalMoneyInput
            id="retirement-balance"
            label={hasRa ? 'Retirement Account (RA) balance' : 'Special Account (SA) balance'}
            help={`Optional. Tax relief stops once your ${hasRa ? 'RA' : 'SA'} reaches the Full Retirement Sum (${formatSGD(rules.cpfTopUp.fullRetirementSum)}). Enter your current balance, ${hasRa ? 'including amounts withdrawn from your RA and leaving out interest and government grants,' : 'including any SA funds invested under CPFIS,'} to check your remaining room.`}
            placeholder="e.g. 80,000"
            value={profile.retirementBalance}
            onChange={(retirementBalance) => update({ retirementBalance })}
          />
        </>
      )}
    </FormSection>
  )
}
