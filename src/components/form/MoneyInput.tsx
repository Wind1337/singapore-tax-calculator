import { NumberInput } from '@mantine/core'
import { roundToCents } from '@/domain/money'
import classes from './MoneyInput.module.css'

export interface MoneyInputProps {
  id: string
  label: string
  value: number
  onChange: (value: number) => void
  help?: string
  /** An example in the field's own format, such as "e.g. 6,000". Shown while the field is empty. */
  placeholder?: string
  max?: number
  /** Keep the label for screen readers only, when something else on the page names the field. */
  hideLabel?: boolean
}

/** Mantine hands back a number, or a string while the text is empty or half-typed ("", "12."). */
function toAmount(raw: number | string): number {
  const amount = typeof raw === 'number' ? raw : Number(raw)
  return Number.isFinite(amount) && amount > 0 ? amount : 0
}

/**
 * A dollar amount field: empty means $0, and the amount is never negative. A value of 0 shows as
 * an empty field (with its placeholder), never as "$0", so a blank form reads as not yet filled in.
 */
export function MoneyInput({
  id,
  label,
  value,
  onChange,
  help,
  placeholder,
  max,
  hideLabel,
}: MoneyInputProps) {
  return (
    <NumberInput
      id={id}
      label={label}
      description={help}
      placeholder={placeholder}
      // Shown to the cent: a value derived from something else (a yearly salary over 12 months) may
      // hold more decimals than a person would ever type.
      value={value === 0 ? '' : roundToCents(value)}
      onChange={(raw) => onChange(toAmount(raw))}
      prefix="$"
      thousandSeparator=","
      allowNegative={false}
      allowLeadingZeros={false}
      decimalScale={2}
      hideControls
      selectAllOnFocus
      inputMode="decimal"
      autoComplete="off"
      max={max}
      classNames={hideLabel ? { label: classes.hiddenLabel } : undefined}
    />
  )
}
