import { useState } from 'react'
import type { ReactNode } from 'react'
import { MantineProvider } from '@mantine/core'
import { cssVariablesResolver, theme } from '@/theme'
import { memoryColorSchemeManager } from '@/theme/color-scheme-manager'

/**
 * The theme and colour scheme for the whole page. The scheme starts on Auto (follow the device)
 * and a choice is held in memory only, so it is gone when the page is closed.
 */
export function AppProviders({ children }: { children: ReactNode }) {
  const [colorSchemeManager] = useState(memoryColorSchemeManager)
  return (
    <MantineProvider
      theme={theme}
      cssVariablesResolver={cssVariablesResolver}
      colorSchemeManager={colorSchemeManager}
      defaultColorScheme="auto"
    >
      {children}
    </MantineProvider>
  )
}
