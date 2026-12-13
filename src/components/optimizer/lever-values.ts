import { roundToCents } from '@/domain/money'
import type { LeverValues } from '@/domain/optimizer/levers'
import type { LeverCapacity } from '@/domain/results'

/** Each lever held to the room it has left; a lever with no room goes back to $0. */
export function clampLevers(values: LeverValues, capacity: LeverCapacity): LeverValues {
  const clamp = (value: number, room: number) => Math.min(Math.max(value, 0), room)
  return {
    srs: clamp(values.srs, capacity.srs),
    cpfSelf: clamp(values.cpfSelf, capacity.cpfSelf),
    cpfFamily: clamp(values.cpfFamily, capacity.cpfFamily),
  }
}

export function sameLevers(a: LeverValues, b: LeverValues): boolean {
  return a.srs === b.srs && a.cpfSelf === b.cpfSelf && a.cpfFamily === b.cpfFamily
}

/** Total extra contribution across the levers, in whole cents. */
export function totalOf(values: LeverValues): number {
  return roundToCents(values.srs + values.cpfSelf + values.cpfFamily)
}
