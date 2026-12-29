import { SegmentedControl, useMantineColorScheme } from '@mantine/core'
import type { MantineColorScheme, SegmentedControlItem } from '@mantine/core'

const SCHEMES: SegmentedControlItem<MantineColorScheme>[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
]

/** Auto follows the device. A choice here lasts for this visit only: nothing is stored. */
export function ThemeToggle() {
  const { colorScheme, setColorScheme } = useMantineColorScheme()
  return (
    <SegmentedControl<MantineColorScheme>
      aria-label="Colour scheme"
      size="sm"
      data={SCHEMES}
      value={colorScheme}
      onChange={setColorScheme}
    />
  )
}
