import { describe, expect, it } from 'vitest'
import { roundToCents } from './money'

describe('roundToCents', () => {
  it('rounds half-up despite binary float error', () => {
    expect(roundToCents(1.005)).toBe(1.01)
  })

  it('leaves values already at cent precision unchanged', () => {
    expect(roundToCents(1391.5)).toBe(1391.5)
  })

  it('cleans up float noise', () => {
    expect(roundToCents(0.1 + 0.2)).toBe(0.3)
  })

  it('rounds exact half-cent tax amounts up at realistic magnitudes', () => {
    expect(roundToCents(256.525)).toBe(256.53)
    // 31,615 chargeable income: 200 + 1,615 x 3.5% is exactly 256.525, but float gives 256.52499999999997726
    expect(roundToCents(200 + 1615 * 0.035)).toBe(256.53)
  })
})
