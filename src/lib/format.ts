const LOCALE = 'en-SG'

const wholeDollars = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'SGD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
})

const dollarsAndCents = new Intl.NumberFormat(LOCALE, {
  style: 'currency',
  currency: 'SGD',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

const oneDecimal = new Intl.NumberFormat(LOCALE, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 1,
  useGrouping: false,
})

/** `5029` → `$5,029`; with `{ cents: true }`, `4741.5` → `$4,741.50`. */
export function formatSGD(n: number, opts: { cents?: boolean } = {}): string {
  return (opts.cents ? dollarsAndCents : wholeDollars).format(n)
}

/** Whole dollars, or dollars and cents when the amount has cents: `14600` → `$14,600`, `1000.5` → `$1,000.50`. */
export function formatSGDAuto(n: number): string {
  return formatSGD(n, { cents: Math.round(n * 100) % 100 !== 0 })
}

/**
 * A rate scaled to percent, with at most one decimal. Scaling can leave float noise
 * (0.2875 * 100 = 28.749999999999996, which would round down to 28.7), so the product is snapped
 * to 12 significant digits first.
 */
function percentOneDecimal(rate: number): string {
  return oneDecimal.format(Number((rate * 100).toPrecision(12)))
}

/** A rate as a percentage with at most one decimal: `0.115` → `11.5%`. */
export function formatPercent(rate: number): string {
  return `${percentOneDecimal(rate)}%`
}

/** A rate as cents per dollar with at most one decimal: `0.115` → `11.5¢`, `0.2875` → `28.8¢`. */
export function formatCentsPerDollar(rate: number): string {
  return `${percentOneDecimal(rate)}¢`
}
