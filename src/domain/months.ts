export const MONTHS_IN_YEAR = 12

/** Months worked in the income year: a blank (null) answer means the whole year. */
export function monthsWorked(monthsEmployed: number | null): number {
  return monthsEmployed ?? MONTHS_IN_YEAR
}
