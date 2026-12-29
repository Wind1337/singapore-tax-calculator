import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'

/**
 * Test fixture: citizen / PR, YA2027, bonus-only income with CPF overridden to 0, so chargeable
 * income = `ci` (Earned Income Relief of $1,000 is the only relief).
 */
export function withCI(ci: number, overrides: Partial<TaxProfile> = {}): TaxProfile {
  return {
    ...defaultProfile,
    ya: 2027,
    residency: 'citizen-pr',
    monthlySalary: 0,
    annualBonus: ci + 1_000,
    cpfOverride: 0,
    ...overrides,
  }
}
