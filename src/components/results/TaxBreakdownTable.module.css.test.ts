import { describe, expect, it } from 'vitest'
import tableCss from './TaxBreakdownTable.module.css?raw'

/** The stylesheet as written: css modules are not applied under jsdom, so read the source. */
const css = tableCss.replace(/\/\*[\s\S]*?\*\//g, '')

describe('TaxBreakdownTable styles', () => {
  it('lets the column headings wrap, rather than widen the columns', () => {
    const heading = /\.amountHeading\s*\{([^}]*)\}/.exec(css)?.[1]
    expect(heading).toContain('text-align: right')
    expect(heading).not.toContain('nowrap')
  })

  it('scrolls a table too wide for the screen in its own box, never the page, and never splits a figure', () => {
    expect(css).toMatch(/\.scroller\s*\{[^}]*overflow-x:\s*auto/)
    expect(css).not.toMatch(/overflow-wrap|word-break/)
  })
})
