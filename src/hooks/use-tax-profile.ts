import { useCallback, useState } from 'react'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'
import type { YearOfAssessment } from '@/domain/rules'

/**
 * The person's inputs, held in memory only: nothing is stored or sent, so closing the tab
 * forgets them. They start blank, on the year `openingYear`, and go back to that on reset.
 */
export function useTaxProfile(openingYear: YearOfAssessment) {
  const [profile, setProfile] = useState<TaxProfile>({ ...defaultProfile, ya: openingYear })

  const update = useCallback((patch: Partial<TaxProfile>) => {
    setProfile((current) => ({ ...current, ...patch }))
  }, [])

  const reset = useCallback(() => {
    setProfile({ ...defaultProfile, ya: openingYear })
  }, [openingYear])

  return { profile, update, reset }
}
