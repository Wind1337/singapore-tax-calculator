import type { NumberInputProps } from '@mantine/core'

/**
 * The most a dollar field takes, in SGD. An input bound, not a tax rule: it keeps an absurd
 * entry (or a pasted number) from turning a figure on the page into "$∞" or "NaN". It is far
 * above any real income, so no real entry is ever held back.
 */
export const MAX_MONEY_AMOUNT = 999_999_999

/** The settings every dollar field shares: how it reads, and what it takes. */
export const MONEY_FIELD = {
  prefix: '$',
  thousandSeparator: ',',
  allowNegative: false,
  allowLeadingZeros: false,
  decimalScale: 2,
  max: MAX_MONEY_AMOUNT,
  clampBehavior: 'strict',
  hideControls: true,
  // The up and down arrow keys would step the amount (and clamp it to the limit), changing a
  // figure the person only meant to look at.
  withKeyboardEvents: false,
  selectAllOnFocus: true,
  inputMode: 'decimal',
  autoComplete: 'off',
} satisfies NumberInputProps
