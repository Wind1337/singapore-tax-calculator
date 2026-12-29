import { useRef, useState } from 'react'
import { NumberInput } from '@mantine/core'

export interface IntegerInputProps {
  id: string
  label: string
  /** Null shows an empty field. */
  value: number | null
  /** Null when the field is emptied. */
  onChange: (value: number | null) => void
  min: number
  max: number
  help?: string
  /** An example in the field's own format, such as "e.g. 1990". Shown while the field is empty. */
  placeholder?: string
}

/**
 * A whole-number field (a year, a number of months). Half-typed text such as the "19" on the way
 * to "1985" stays in the field but is not passed on, so the profile only ever holds a value in
 * range. A number that ends up out of range is dropped for the value the field had before: the "2" on
 * the way to "24" months is in range, but it is not what the person meant.
 */
export function IntegerInput({
  id,
  label,
  value,
  onChange,
  min,
  max,
  help,
  placeholder,
}: IntegerInputProps) {
  const [draft, setDraft] = useState<number | string | null>(null)
  // The value when the person came to the field.
  const before = useRef(value)

  const goBack = () => {
    if (value !== before.current) onChange(before.current)
  }
  const inRange = (raw: number | string): raw is number =>
    typeof raw === 'number' && Number.isInteger(raw) && raw >= min && raw <= max

  return (
    <NumberInput
      id={id}
      label={label}
      description={help}
      placeholder={placeholder}
      value={draft ?? value ?? ''}
      onChange={(raw) => {
        setDraft(raw)
        if (raw === '') {
          onChange(null)
        } else if (inRange(raw)) {
          onChange(raw)
        } else if (Number(raw) > max) {
          // More digits cannot bring it back into range.
          goBack()
        }
      }}
      onFocus={() => {
        before.current = value
      }}
      onBlur={() => {
        if (draft !== null && draft !== '' && !inRange(draft)) goBack()
        setDraft(null)
      }}
      min={min}
      max={max}
      // Out-of-range text is not clamped to a different value on blur; it is dropped instead.
      clampBehavior="none"
      allowDecimal={false}
      allowNegative={false}
      allowLeadingZeros={false}
      hideControls
      withKeyboardEvents={false}
      inputMode="numeric"
      autoComplete="off"
    />
  )
}
