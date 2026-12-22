import type { YearRules } from './types'

/** What to tell the person while a year still uses the figures of the year before; null when it does not. */
export function carriedOverNote({ ya, carriedOver }: YearRules): string | null {
  if (carriedOver === null) return null
  return `YA${ya}'s tax rates, reliefs and top-up caps aren't published yet, so we used YA${carriedOver.from}'s. ${carriedOver.until} may change them.`
}
