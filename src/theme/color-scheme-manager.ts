import type { MantineColorScheme, MantineColorSchemeManager } from '@mantine/core'

/**
 * Mantine's default manager saves the chosen colour scheme in the browser's storage. This one
 * keeps it in a variable instead, so a choice lasts until the page is closed and nothing is
 * stored.
 */
export function memoryColorSchemeManager(): MantineColorSchemeManager {
  let chosen: MantineColorScheme | undefined

  return {
    get: (defaultValue) => chosen ?? defaultValue,
    set: (value) => {
      chosen = value
    },
    clear: () => {
      chosen = undefined
    },
    // Nothing outside this page can change the choice, so there is nothing to listen for.
    subscribe: () => {},
    unsubscribe: () => {},
  }
}
