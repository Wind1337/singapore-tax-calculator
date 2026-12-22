import type { YearRules } from './types'

/** What to tell the person while a year still uses the figures of the year before; null when it does not. */
export function carriedOverNote({ ya, carriedOver }: YearRules): string | null {
  if (carriedOver === null) return null
  return `Tax rates, reliefs and top-up caps for YA${ya} haven't been announced yet, so YA${carriedOver.from} figures are used for now. ${carriedOver.until} may change them.`
}
