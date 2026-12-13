import type { TaxProfile } from '@/domain/profile'
import type { YearRules } from '@/domain/rules'

export interface FormSectionProps {
  profile: TaxProfile
  update: (patch: Partial<TaxProfile>) => void
  rules: YearRules
}
