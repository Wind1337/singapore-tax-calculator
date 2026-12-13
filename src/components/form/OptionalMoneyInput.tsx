import { NumberInput } from '@mantine/core'

export interface OptionalMoneyInputProps {
  id: string
  label: string
  /** `null` means "not entered". */
  value: number | null
  onChange: (value: number | null) => void
  help?: string
  placeholder?: string
}

/** A dollar amount field that can be left blank: empty means "not entered" (`null`), not $0. */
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
        onChange(raw === '' || !Number.isFinite(amount) ? null : Math.max(0, amount))
      }}
      prefix="$"
      thousandSeparator=","
      allowNegative={false}
      allowLeadingZeros={false}
      decimalScale={2}
      hideControls
      selectAllOnFocus
      inputMode="decimal"
      autoComplete="off"
    />
  )
}
