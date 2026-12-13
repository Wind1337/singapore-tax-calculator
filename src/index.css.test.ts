import { describe, expect, it } from 'vitest'
import indexCss from './index.css?raw'

/** The stylesheet as written: css is not applied under jsdom, so read the source. */
const css = indexCss.replace(/\/\*[\s\S]*?\*\//g, '')

/** The declarations of the first rule whose selector is exactly `selector`. */
function declarationsOf(selector: string): string {
  const match = new RegExp(`(?:^|})\\s*${selector}\\s*{([^}]*)}`).exec(css)
  return match?.[1] ?? ''
}

describe('page styles', () => {
  it('keeps a focused field clear of the bottom tax bar (WCAG 2.4.11)', () => {
    // The bar sits over the foot of the screen; a field scrolled into view must stop above it.
    const padding = /scroll-padding-bottom:\s*([\d.]+)rem/.exec(declarationsOf('html'))
    expect(padding).not.toBeNull()
    // The bar is 3 rem tall on one line, 4.6 rem when its text wraps on a phone and 6.1 rem at 320 px.
    expect(Number(padding![1])).toBeGreaterThanOrEqual(6.5)
  })
})
