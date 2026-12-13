import { describe, expect, it } from 'vitest'
import bannerCss from './DeadlineBanner.module.css?raw'

/** The stylesheet as written: css modules are not applied under jsdom, so read the source. */
const css = bannerCss
  // Comments say what a rule is for, and may mention what it is not.
  .replace(/\/\*[\s\S]*?\*\//g, '')

describe('DeadlineBanner styles', () => {
  it('lets the text run the full width of the strip, so it wraps only at the strip edge', () => {
    // The strip is one notice, not a block of prose: a 68ch measure broke it in two on a wide
    // screen with half the strip empty.
    expect(css).not.toMatch(/max-width/)
  })
})
