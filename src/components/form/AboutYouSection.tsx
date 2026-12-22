import { Select, SimpleGrid, Switch } from '@mantine/core'
import { FormSection } from './FormSection'
import { IntegerInput } from './IntegerInput'
import { SegmentedField } from './SegmentedField'
import type { FormSectionProps } from './types'

const MONTHS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
].map((label, index) => ({ value: String(index + 1), label }))

const EARLIEST_BIRTH_YEAR = 1900

export function AboutYouSection({ profile, update, rules }: FormSectionProps) {
  return (
    <FormSection id="about-you" title="About you">
      <SegmentedField
        id="residency"
        label="Residency"
        data={[
          { value: 'citizen-pr', label: 'Citizen or PR' },
          { value: 'foreigner', label: 'Foreigner' },
        ]}
        value={profile.residency}
        onChange={(residency) =>
          // Citizens and PRs are always tax residents, so a stale "no" cannot hide the results.
          update(
            residency === 'citizen-pr'
              ? { residency, isTaxResident: true }
              : { residency },
          )
        }
      />

      {profile.residency === 'foreigner' && (
        <Switch
          id="tax-resident"
          label="Are you a tax resident?"
          description={`Applies if you stayed or worked in Singapore for at least ${rules.taxResidentMinDays} days in ${rules.incomeYear}.`}
          checked={profile.isTaxResident}
          onChange={(event) => update({ isTaxResident: event.currentTarget.checked })}
        />
      )}

      <SimpleGrid cols={2} spacing="md">
        <IntegerInput
          id="birth-year"
          label="Birth year"
          placeholder="e.g. 1990"
          value={profile.birthYear}
          onChange={(birthYear) => update({ birthYear })}
          onClear={() => update({ birthYear: null })}
          min={EARLIEST_BIRTH_YEAR}
          max={rules.incomeYear}
        />
        <Select
          id="birth-month"
          label="Birth month"
          placeholder="Month"
          data={MONTHS}
          value={profile.birthMonth === null ? null : String(profile.birthMonth)}
          onChange={(month) => update({ birthMonth: month === null ? null : Number(month) })}
          // The clear button is hidden from keyboards and screen readers, so choosing the chosen
          // month again (allowDeselect) is their way to clear it.
          clearable
          allowDeselect
          clearButtonProps={{ 'aria-label': 'Clear birth month' }}
          autoComplete="off"
        />
      </SimpleGrid>
    </FormSection>
  )
}
