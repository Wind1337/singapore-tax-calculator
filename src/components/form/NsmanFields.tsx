import { Select, Stack, Switch, Title } from '@mantine/core'
import type { TaxProfile } from '@/domain/profile'
import type { FormSectionProps } from './types'

type NsmanStatus = TaxProfile['nsman']['status']

const STATUS_OPTIONS: { value: NsmanStatus; label: string }[] = [
  { value: 'none', label: 'Not an NSman' },
  { value: 'nsman', label: 'NSman' },
  { value: 'key-appointment', label: 'NSman with a key appointment' },
]

export function NsmanFields({ profile, update, rules }: FormSectionProps) {
  const { nsman } = profile
  const setNsman = (patch: Partial<TaxProfile['nsman']>) => update({ nsman: { ...nsman, ...patch } })

  return (
    <Stack gap="md">
      <Title order={3}>National Service</Title>
      <Select
        id="nsman-status"
        label="NSman status"
        data={STATUS_OPTIONS}
        value={nsman.status}
        onChange={(status) => {
          if (status) setNsman({ status: status as NsmanStatus })
        }}
        allowDeselect={false}
        autoComplete="off"
      />
      {nsman.status !== 'none' && (
        <Switch
          id="nsman-active"
          label={`I did NS activities (e.g. in-camp training) between 1 Apr ${rules.incomeYear} and 31 Mar ${rules.ya}`}
          checked={nsman.activeLastYear}
          onChange={(event) => setNsman({ activeLastYear: event.currentTarget.checked })}
        />
      )}
      <Switch
        id="nsman-wife"
        label="I'm the wife of an NSman"
        checked={nsman.wife}
        onChange={(event) => setNsman({ wife: event.currentTarget.checked })}
      />
      <Switch
        id="nsman-parent"
        label="I'm the parent of an NSman"
        checked={nsman.parent}
        onChange={(event) => setNsman({ parent: event.currentTarget.checked })}
      />
    </Stack>
  )
}
