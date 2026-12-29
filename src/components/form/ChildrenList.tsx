import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button, Group, Stack, Switch, Text, Title } from '@mantine/core'
import type { Child } from '@/domain/profile'
import { formatSGD } from '@/lib/format'
import { IntegerInput } from './IntegerInput'
import { SegmentedField } from './SegmentedField'
import type { FormSectionProps } from './types'
import classes from './lists.module.css'

/** The most children the form lets you add. */
const MAX_CHILDREN = 10
const EARLIEST_CHILD_BIRTH_YEAR = 1900

const SHARE_OPTIONS = [
  { value: 100, label: '100%' },
  { value: 50, label: '50%' },
  { value: 0, label: '0%' },
]

export function ChildrenList({ profile, update, rules }: FormSectionProps) {
  const { children } = profile
  const addButton = useRef<HTMLButtonElement>(null)
  const [rowKeys, setRowKeys] = useState<number[]>(() => children.map((_, index) => index))

  const nextRowKey = (keys: number[]) => (keys.length === 0 ? 0 : Math.max(...keys) + 1)
  if (rowKeys.length !== children.length) {
    const start = nextRowKey(rowKeys)
    setRowKeys(
      children.length > rowKeys.length
        ? [
            ...rowKeys,
            ...Array.from({ length: children.length - rowKeys.length }, (_, i) => start + i),
          ]
        : rowKeys.slice(0, children.length),
    )
  }

  const setChild = (index: number, patch: Partial<Child>) =>
    update({ children: children.map((c, i) => (i === index ? { ...c, ...patch } : c)) })

  const addChild = () => {
    setRowKeys((keys) => [...keys, nextRowKey(keys)])
    update({
      children: [
        ...children,
        {
          birthYear: null,
          eligible: true,
          disabled: false,
          qcrSharePct: 100,
        },
      ],
    })
  }

  const removeChild = (index: number) => {
    // The button pressed may go with the child, which would drop the focus. A full list has "Add" disabled
    // until it is drawn again, so draw it first.
    flushSync(() => {
      setRowKeys((keys) => keys.filter((_, i) => i !== index))
      update({ children: children.filter((_, i) => i !== index) })
    })
    addButton.current?.focus()
  }

  return (
    <Stack gap="md">
      <Title order={3}>Children</Title>
      <Switch
        id="working-mother"
        label="Working mother"
        description="Includes Working Mother's Child Relief for each child (assumes they are Singapore citizens)."
        checked={profile.isWorkingMother}
        onChange={(event) => {
          const isWorkingMother = event.currentTarget.checked
          // The grandparent caregiver relief only exists for working mothers.
          update(
            isWorkingMother
              ? { isWorkingMother }
              : { isWorkingMother, grandparentCaregiver: false },
          )
        }}
      />

      {profile.isWorkingMother && (
        <Switch
          id="grandparent-caregiver"
          label="Grandparent looks after your child"
          description={`Applies if your Singapore Citizen child is ${rules.grandparentCaregiverChildMaxAge} or under (or unmarried with a disability) and cared for by a parent, parent-in-law, grandparent or grandparent-in-law who isn't working (or earns ${formatSGD(rules.dependantIncomeLimit)} or less).`}
          checked={profile.grandparentCaregiver}
          onChange={(event) => update({ grandparentCaregiver: event.currentTarget.checked })}
        />
      )}

      {children.length === 0 && (
        <Text c="dimmed" size="sm">
          Add each child you can claim relief for.
        </Text>
      )}

      {children.map((child, index) => {
        const id = `child-${index + 1}`
        return (
          <Stack
            key={rowKeys[index] ?? id}
            gap="md"
            role="group"
            aria-labelledby={`${id}-title`}
            className={classes.item}
          >
            <Group justify="space-between" wrap="nowrap">
              <Title order={4} id={`${id}-title`}>
                Child {index + 1}
              </Title>
              <Button
                variant="subtle"
                aria-label={`Remove child ${index + 1}`}
                onClick={() => removeChild(index)}
              >
                Remove
              </Button>
            </Group>
            <IntegerInput
              id={`${id}-birth-year`}
              label="Birth year"
              placeholder="e.g. 2018"
              value={child.birthYear}
              onChange={(birthYear) => setChild(index, { birthYear })}
              min={EARLIEST_CHILD_BIRTH_YEAR}
              max={rules.incomeYear}
            />
            <Switch
              id={`${id}-eligible`}
              label="Qualifies for relief this year"
              description={`Unmarried, with income of ${formatSGD(rules.dependantIncomeLimit)} or less, and either under ${rules.childRelief.qualifyingUnderAge} at any point in ${rules.incomeYear} or studying full-time. Children with a disability qualify regardless of age or income.`}
              checked={child.eligible}
              onChange={(event) => setChild(index, { eligible: event.currentTarget.checked })}
            />
            <Switch
              id={`${id}-disabled`}
              label="Has a disability"
              checked={child.disabled}
              onChange={(event) => {
                const disabled = event.currentTarget.checked
                // A child with a disability qualifies at any age and income.
                setChild(index, disabled ? { disabled, eligible: true } : { disabled })
              }}
            />
            <SegmentedField
              id={`${id}-share`}
              label="Your share of the child relief"
              help="Choose 50% if you and your spouse split it, or 0% if only your spouse claims it."
              data={SHARE_OPTIONS}
              value={child.qcrSharePct}
              onChange={(qcrSharePct) => setChild(index, { qcrSharePct })}
            />
          </Stack>
        )
      })}

      <Group>
        <Button
          ref={addButton}
          variant="outline"
          onClick={addChild}
          disabled={children.length >= MAX_CHILDREN}
        >
          Add a child
        </Button>
      </Group>
    </Stack>
  )
}
