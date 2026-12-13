import { describe, expect, it } from 'vitest'
import appCss from './App.module.css?raw'

/** The stylesheet as written: css modules are not applied under jsdom, so read the source. */
const css = appCss
  // Comments say what a rule is for, and may mention what it is not.
  .replace(/\/\*[\s\S]*?\*\//g, '')

describe('App layout styles', () => {
  it('has no sticky element: both columns scroll with the page, at every size', () => {
    expect(css).not.toMatch(/position:\s*sticky/)
    expect(css).not.toMatch(/position:\s*fixed/)
  })

  it('paints the non-resident notice in the page palette, and takes no colour of its own', () => {
    expect(css).toMatch(/border-color:\s*var\(--sg-edge\)/)
    expect(css).toMatch(/color:\s*var\(--sg-ink\)/)
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/)
  })
})
