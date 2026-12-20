import { describe, expect, it, vi } from 'vitest'
import { offeredYears } from './index'

// YA2026 with a different rate in the 2% band, so the two years' tax rules differ.
vi.mock('./ya2026', async (importOriginal) => {
  const { ya2026 } = await importOriginal<typeof import('./ya2026')>()
  return {
    ya2026: {
      ...ya2026,
      taxBrackets: ya2026.taxBrackets.map((b, i) => (i === 1 ? { ...b, rate: 0.025 } : b)),
    },
  }
})

describe('offeredYears when the previous year has different tax rules', () => {
  it('offers the previous year first, then the current one, even after filing has closed', () => {
    expect(offeredYears(2027, '2026-12-21')).toEqual([2026, 2027])
  })

  it('still offers only the given year when the year before it is not supported', () => {
    expect(offeredYears(2026, '2025-12-21')).toEqual([2026])
  })
})
