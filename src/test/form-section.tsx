import { useState } from 'react'
import type { ComponentType } from 'react'
import type { FormSectionProps } from '@/components/form/types'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import { getRules } from '@/domain/rules'
import type { YearRules } from '@/domain/rules'

/**
 * Renders one form section against real in-memory state, as the app does, so a test can type
 * into it and see what the section does with the profile. `onUpdate` sees every patch.
 */
export function SectionHarness({
  Section,
  initial = {},
  rules = getRules(2027),
  onUpdate,
}: {
  Section: ComponentType<FormSectionProps>
  initial?: Partial<TaxProfile>
  rules?: YearRules
  onUpdate?: (patch: Partial<TaxProfile>) => void
}) {
  const [profile, setProfile] = useState<TaxProfile>({ ...defaultProfile, ...initial })
  const update = (patch: Partial<TaxProfile>) => {
    onUpdate?.(patch)
    setProfile((current) => ({ ...current, ...patch }))
  }
  return <Section profile={profile} update={update} rules={rules} />
}
