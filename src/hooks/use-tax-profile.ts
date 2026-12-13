import { useCallback, useState } from 'react'
import { defaultProfile } from '@/domain/profile'
import type { TaxProfile } from '@/domain/profile'

/**
 * The person's inputs, held in memory only: nothing is stored or sent, so closing the tab
 * forgets them.
 */
export function useTaxProfile() {
  const [profile, setProfile] = useState<TaxProfile>(defaultProfile)

  const update = useCallback((patch: Partial<TaxProfile>) => {
    setProfile((current) => ({ ...current, ...patch }))
  }, [])

  const reset = useCallback(() => {
    setProfile(defaultProfile)
  }, [])

  return { profile, update, reset }
}
