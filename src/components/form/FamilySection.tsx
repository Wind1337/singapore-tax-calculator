import { Stack, Switch, Title } from '@mantine/core'
import { formatSGD } from '@/lib/format'
import { ChildrenList } from './ChildrenList'
import { FormSection } from './FormSection'
import { NsmanFields } from './NsmanFields'
import { ParentsList } from './ParentsList'
import type { FormSectionProps } from './types'

export function FamilySection(props: FormSectionProps) {
  const { profile, update, rules } = props
  const { spouse } = profile

  return (
    <FormSection id="family" title="Family" gap="xl">
      <Stack gap="md">
        <Title order={3}>Spouse</Title>
        <Switch
          id="spouse-claim"
          label="Claim spouse relief"
          description={`Your spouse's income must be ${formatSGD(rules.dependantIncomeLimit)} or less in ${rules.incomeYear}, unless they have a disability.`}
          checked={spouse.claim}
          onChange={(event) => update({ spouse: { ...spouse, claim: event.currentTarget.checked } })}
        />
        {spouse.claim && (
          <Switch
            id="spouse-disabled"
            label="Spouse has a disability"
            checked={spouse.disabled}
            onChange={(event) =>
              update({ spouse: { ...spouse, disabled: event.currentTarget.checked } })
            }
          />
        )}
      </Stack>

      <ChildrenList {...props} />
      <ParentsList {...props} />

      {profile.residency === 'citizen-pr' && <NsmanFields {...props} />}
    </FormSection>
  )
}
