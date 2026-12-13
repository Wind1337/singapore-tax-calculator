import { useState } from 'react'
import { NumberInput } from '@mantine/core'
import { roundToCents } from '@/domain/money'
import { MAX_MONEY_AMOUNT } from './limits'
import classes from './MoneyInput.module.css'

export interface MoneyInputProps {
  id: string
  label: string
  value: number
  onChange: (value: number) => void
  help?: string
  /** An example in the field's own format, such as "e.g. 6,000". Shown while the field is empty. */
  placeholder?: string
  /**
   * A lower limit than the overall one (`MAX_MONEY_AMOUNT`): an amount typed above it is held at it
   * (and the field shows it once the person leaves the field).
   */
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
 * A dollar amount field: empty means $0, and the amount is never negative or above
 * `MAX_MONEY_AMOUNT` (typing more digits than that is refused) or above `max`, when one is given
 * (a larger amount is held at `max`). A value of 0 shows as an empty field (with its
 * placeholder), never as "$0", so a blank form reads as not yet filled in.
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
  const limit = Math.min(max ?? MAX_MONEY_AMOUNT, MAX_MONEY_AMOUNT)
  // What was typed, while it is above `limit`. The amount reported is held at the limit, so the
  // value this field is given stops changing, and the number input then keeps whatever text it has
  // (it only re-reads its value when that changes). Feeding it the typed text while it is over,
  // and the real value again on blur, makes the text equal the value once the field is left,
  // without remounting it (which would lose focus).
  const [overLimit, setOverLimit] = useState<number | string | null>(null)
  return (
    <NumberInput
      id={id}
      label={label}
      description={help}
      placeholder={placeholder}
      // Shown to the cent: a value derived from something else (a yearly salary over 12 months) may
      // hold more decimals than a person would ever type.
      value={overLimit ?? (value === 0 ? '' : roundToCents(value))}
      onChange={(raw) => {
        const amount = toAmount(raw)
        setOverLimit(amount > limit ? raw : null)
        onChange(Math.min(amount, limit))
      }}
      onBlur={() => setOverLimit(null)}
      prefix="$"
      thousandSeparator=","
      allowNegative={false}
      allowLeadingZeros={false}
      decimalScale={2}
      hideControls
      // The up and down arrow keys would step the amount (and clamp it to the limit), changing a
      // figure the person only meant to look at.
      withKeyboardEvents={false}
      selectAllOnFocus
      inputMode="decimal"
      autoComplete="off"
      max={MAX_MONEY_AMOUNT}
      clampBehavior="strict"
      classNames={hideLabel ? { label: classes.hiddenLabel } : undefined}
    />
  )
}
