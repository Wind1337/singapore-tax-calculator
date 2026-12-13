/**
 * Rounds an SGD amount to whole cents, half-up. Scaling to cents can leave float noise
 * (256.525 * 100 = 25652.499999999996), so the product is snapped to 12 significant digits
 * before rounding.
 */
export function roundToCents(x: number): number {
  return Math.round(Number((x * 100).toPrecision(12))) / 100
}
