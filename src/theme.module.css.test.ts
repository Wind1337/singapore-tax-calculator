import { describe, expect, it } from 'vitest'
import themeCss from './theme.module.css?raw'

/** The stylesheet as written: css modules are not applied under jsdom, so read the source. */
const css = themeCss
  // Comments say what a rule is for, and may mention what it is not.
  .replace(/\/\*[\s\S]*?\*\//g, '')

/** The declarations of the first rule whose selector is exactly `selector`. */
function declarationsOf(selector: string): string {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = new RegExp(`(?:^|[}{])\\s*${escaped}\\s*{([^}]*)}`).exec(css)
  return match?.[1] ?? ''
}

describe('segmented control styles', () => {
  it('rings the whole control, 2 px out, when a segment has keyboard focus', () => {
    // Mantine's own ring sits on the segment with no offset, so it vanishes on the selected
    // (route blue) segment; the design asks for a visible 2 px route ring with a 2 px offset.
    const ring = declarationsOf('.segmentedRoot:has(input:focus-visible)')
    expect(ring).toMatch(/outline:\s*2px solid var\(--sg-route\)/)
    expect(ring).toMatch(/outline-offset:\s*2px/)
    expect(declarationsOf('.segmentedLabel')).toMatch(/outline:\s*none/)
  })

  it('keeps a hovered segment in the text colour, which is legible in both schemes', () => {
    // Mantine's dark hover colour is the "white" variable, which the theme maps to the dark page colour.
    expect(css).toMatch(
      /\.segmentedLabel:not\(\[data-disabled\], \[data-active\], \[data-read-only\]\):hover\s*{[^}]*color:\s*var\(--sg-ink\)/,
    )
  })

  it('makes every segment as tall as the row, with its text centred, when one of them wraps', () => {
    expect(declarationsOf('.segmentedControl')).toMatch(/flex-direction:\s*column/)
    const label = declarationsOf('.segmentedLabel')
    expect(label).toMatch(/flex:\s*1/)
    expect(label).toMatch(/align-items:\s*center/)
  })
})
