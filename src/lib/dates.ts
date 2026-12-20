const MS_PER_HOUR = 3_600_000
const MS_PER_DAY = 24 * MS_PER_HOUR
/** Singapore keeps UTC+8 all year. */
const SINGAPORE_UTC_OFFSET_MS = 8 * MS_PER_HOUR

/**
 * The calendar day in Singapore at the moment `now`, as an ISO date `YYYY-MM-DD`. The deadlines are
 * Singapore dates, so a visitor elsewhere is counted by them too.
 */
export function singaporeDate(now: Date): string {
  return new Date(now.getTime() + SINGAPORE_UTC_OFFSET_MS).toISOString().slice(0, 10)
}

/** Calendar days from one ISO date `YYYY-MM-DD` to another: 0 on the day itself, negative once it has passed. */
export function daysUntil(isoDate: string, today: string): number {
  // A date with no time is read as midnight UTC, so the days between are always whole.
  return (Date.parse(isoDate) - Date.parse(today)) / MS_PER_DAY
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** An ISO date `YYYY-MM-DD` as people write it here: `2026-12-31` → `31 Dec 2026`. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return `${day} ${MONTHS[month - 1]} ${year}`
}

const MONTHS_IN_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

/** An ISO date as month and year: `2022-07-01` → `July 2022`. */
export function formatMonthYear(isoDate: string): string {
  const [year, month] = isoDate.split('-').map(Number)
  return `${MONTHS_IN_FULL[month - 1]} ${year}`
}

/** The calendar day before an ISO date: `2026-07-01` → `2026-06-30`. */
export function previousDay(isoDate: string): string {
  const [year, month, day] = isoDate.split('-').map(Number)
  return new Date(Date.UTC(year, month - 1, day - 1)).toISOString().slice(0, 10)
}
