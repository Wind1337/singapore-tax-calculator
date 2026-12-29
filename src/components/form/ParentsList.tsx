import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { Button, Group, Stack, Switch, Text, Title } from '@mantine/core'
import type { Parent } from '@/domain/profile'
import { formatSGD } from '@/lib/format'
import { SegmentedField } from './SegmentedField'
import type { FormSectionProps } from './types'
import classes from './lists.module.css'

const SHARE_OPTIONS = [
  { value: 100, label: '100%' },
  { value: 50, label: '50%' },
]

export function ParentsList({ profile, update, rules }: FormSectionProps) {
  const { parents } = profile
  const addButton = useRef<HTMLButtonElement>(null)
  const maxParents = rules.parentRelief.maxDependants
  const [rowKeys, setRowKeys] = useState<number[]>(() => parents.map((_, index) => index))

  const nextRowKey = (keys: number[]) => (keys.length === 0 ? 0 : Math.max(...keys) + 1)
  if (rowKeys.length !== parents.length) {
    const start = nextRowKey(rowKeys)
    setRowKeys(
      parents.length > rowKeys.length
        ? [
            ...rowKeys,
            ...Array.from({ length: parents.length - rowKeys.length }, (_, i) => start + i),
          ]
        : rowKeys.slice(0, parents.length),
    )
  }

  const setParent = (index: number, patch: Partial<Parent>) =>
    update({ parents: parents.map((p, i) => (i === index ? { ...p, ...patch } : p)) })

  const addParent = () => {
    setRowKeys((keys) => [...keys, nextRowKey(keys)])
    update({ parents: [...parents, { livingTogether: false, disabled: false, sharePct: 100 }] })
  }

  const removeParent = (index: number) => {
    // The button pressed may go with the parent, which would drop the focus. A full list has "Add" disabled
    // until it is drawn again, so draw it first.
    flushSync(() => {
      setRowKeys((keys) => keys.filter((_, i) => i !== index))
      update({ parents: parents.filter((_, i) => i !== index) })
    })
    addButton.current?.focus()
  }

  return (
    <Stack gap="md">
      <Title order={3}>Parents and grandparents</Title>
      <Text c="dimmed" size="sm">
        {`For parents, grandparents, parents-in-law or grandparents-in-law living in Singapore, aged ${rules.parentRelief.minAge} or older with income of ${formatSGD(rules.dependantIncomeLimit)} or less in ${rules.incomeYear}. The age and income limits don't apply if they have a disability. If they don't live with you, you must have spent at least ${formatSGD(rules.parentRelief.minSupportIfNotLivingTogether)} supporting them. You can claim up to ${maxParents} dependants.`}
      </Text>

      {parents.map((parent, index) => {
        const id = `parent-${index + 1}`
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
                Parent {index + 1}
              </Title>
              <Button
                variant="subtle"
                aria-label={`Remove parent ${index + 1}`}
                onClick={() => removeParent(index)}
              >
                Remove
              </Button>
            </Group>
            <Switch
              id={`${id}-living-together`}
              label="Lives with you"
              checked={parent.livingTogether}
              onChange={(event) =>
                setParent(index, { livingTogether: event.currentTarget.checked })
              }
            />
            <Switch
              id={`${id}-disabled`}
              label="Has a disability"
              checked={parent.disabled}
              onChange={(event) => setParent(index, { disabled: event.currentTarget.checked })}
            />
            <SegmentedField
              id={`${id}-share`}
              label="Your share of the relief"
              help="Choose 50% if a sibling claims the other half."
              data={SHARE_OPTIONS}
              value={parent.sharePct}
              onChange={(sharePct) => setParent(index, { sharePct })}
            />
          </Stack>
        )
      })}

      <Group>
        <Button
          ref={addButton}
          variant="outline"
          onClick={addParent}
          disabled={parents.length >= maxParents}
        >
          Add a parent
        </Button>
      </Group>
    </Stack>
  )
}
