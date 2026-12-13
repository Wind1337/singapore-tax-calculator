import { NumberInput } from '@mantine/core'
import { MAX_MONEY_AMOUNT } from './limits'

export interface OptionalMoneyInputProps {
  id: string
  label: string
  /** `null` means "not entered". */
  value: number | null
  onChange: (value: number | null) => void
  help?: string
  placeholder?: string
}

/**
 * A dollar amount field that can be left blank: empty means "not entered" (`null`), not $0. Like
 * `MoneyInput`, it is never negative or above `MAX_MONEY_AMOUNT`.
 */
export function OptionalMoneyInput({
  id,
  label,
  value,
  onChange,
  help,
  placeholder,
}: OptionalMoneyInputProps) {
  return (
    <NumberInput
      id={id}
      label={label}
      description={help}
      placeholder={placeholder}
      value={value ?? ''}
      onChange={(raw) => {
        const amount = typeof raw === 'number' ? raw : Number(raw)
        onChange(
          raw === '' || !Number.isFinite(amount)
            ? null
            : Math.min(Math.max(0, amount), MAX_MONEY_AMOUNT),
        )
      }}
      prefix="$"
      thousandSeparator=","
      allowNegative={false}
      allowLeadingZeros={false}
      decimalScale={2}
      max={MAX_MONEY_AMOUNT}
      clampBehavior="strict"
      hideControls
      // The up and down arrow keys would step the amount (and clamp it to the limit), changing a
      // figure the person only meant to look at.
      withKeyboardEvents={false}
      selectAllOnFocus
      inputMode="decimal"
      autoComplete="off"
    />
  )
}
