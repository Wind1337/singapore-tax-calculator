import { Slider, Text } from '@mantine/core'
import { MoneyInput } from '@/components/form/MoneyInput'
import { familyTopUpRule } from '@/components/form/family-top-up'
import type { LeverValues } from '@/domain/optimizer/levers'
import type { LeverCapacity } from '@/domain/results'
import type { YearRules } from '@/domain/rules'
import { formatSGDAuto } from '@/lib/format'
import classes from './LeverSliders.module.css'
import { accountFullNote } from './retirement-account'

export type { LeverValues } from '@/domain/optimizer/levers'

/** The slider's step, in SGD, unless there is less room than that. */
const STEP = 100

interface LeverSlidersProps {
  capacity: LeverCapacity
  value: LeverValues
  onChange: (value: LeverValues) => void
  /** "Special Account (SA)" or "Retirement Account (RA)", by the person's age. */
  retirementLabel: string
  rules: YearRules
}

interface LeverRowProps {
  id: string
  name: string
  max: number
  value: number
  help: string
  onChange: (value: number) => void
}

function LeverRow({ id, name, max, value, help, onChange }: LeverRowProps) {
  // Dragged, the slider only stops at whole steps, so it would end short of any room that is not a
  // whole number of them ($12,645.67 would stop at $12,600). Its last stop stands for all the room.
  const step = Math.min(STEP, max)
  const lastStop = Math.round(max / step) * step
  return (
    <div className={classes.lever}>
      <div className={classes.head}>
        <Text fw={500}>{name}</Text>
        <Text size="sm" c="dimmed">
          {help}
        </Text>
      </div>
      <Slider
        className={classes.slider}
        classNames={{ thumb: classes.thumb }}
        min={0}
        max={max}
        step={step}
        value={value}
        onChange={(next) => onChange(next >= lastStop ? max : next)}
        size={6}
        thumbSize={24}
        label={null}
        thumbLabel={name}
      />
      <div className={classes.amount}>
        <MoneyInput
          id={id}
          label={`${name} amount`}
          hideLabel
          placeholder="0"
          value={value}
          max={max}
          onChange={(amount) => onChange(Math.min(amount, max))}
        />
      </div>
    </div>
  )
}

/**
 * A slider and an amount field for each lever that still has room. CPF levers vanish at zero, with a
 * note when it is the Full Retirement Sum that leaves no room, as MediSave top-ups still count then.
 */
export function LeverSliders({ capacity, value, onChange, retirementLabel, rules }: LeverSlidersProps) {
  const set = (patch: Partial<LeverValues>) => onChange({ ...value, ...patch })
  const room = (max: number) => `Up to ${formatSGDAuto(max)} remaining this year.`

  return (
    <div className={classes.levers}>
      {capacity.srs > 0 ? (
        <LeverRow
          id="lever-srs"
          name="SRS"
          max={capacity.srs}
          value={value.srs}
          help={room(capacity.srs)}
          onChange={(srs) => set({ srs })}
        />
      ) : (
        <Text c="dimmed">You've reached this year's SRS contribution limit.</Text>
      )}
      {capacity.cpfSelf > 0 && (
        <LeverRow
          id="lever-cpf-self"
          name="CPF top-up (you)"
          max={capacity.cpfSelf}
          value={value.cpfSelf}
          help={
            capacity.cpfSelfLimitedByFrs
              ? `Up to ${formatSGDAuto(capacity.cpfSelf)} remaining before your ${retirementLabel} hits the Full Retirement Sum.`
              : room(capacity.cpfSelf)
          }
          onChange={(cpfSelf) => set({ cpfSelf })}
        />
      )}
      {capacity.cpfSelf === 0 && capacity.cpfSelfLimitedByFrs && (
        <Text c="dimmed" maw="68ch">
          {accountFullNote(retirementLabel)}
        </Text>
      )}
      {capacity.cpfFamily > 0 && (
        <div>
          <LeverRow
            id="lever-cpf-family"
            name="CPF top-up (family)"
            max={capacity.cpfFamily}
            value={value.cpfFamily}
            help={room(capacity.cpfFamily)}
            onChange={(cpfFamily) => set({ cpfFamily })}
          />
          <Text size="sm" c="dimmed" maw="68ch" mt={4}>
            {`Applies to ${familyTopUpRule(rules)}`}
          </Text>
        </div>
      )}
    </div>
  )
}
