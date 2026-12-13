import { describe, expect, it } from 'vitest'
import { cssVariablesResolver, theme } from './theme'

describe('theme', () => {
  it('uses the design hex as shade 6 of route, kept and notice', () => {
    expect(theme.colors?.route?.[6]).toBe('#005EC4')
    expect(theme.colors?.kept?.[6]).toBe('#00813A')
    expect(theme.colors?.notice?.[6]).toBe('#FA9E0D')
    for (const name of ['route', 'kept', 'notice']) {
      expect(theme.colors?.[name]).toHaveLength(10)
    }
  })

  it('makes route the primary colour', () => {
    expect(theme.primaryColor).toBe('route')
    expect(theme.primaryShade).toBe(6)
  })

  it('has no shadows and a 10 px radius', () => {
    expect(Object.values(theme.shadows ?? {})).toEqual(Array(5).fill('none'))
    expect(theme.radius?.md).toBe('calc(0.625rem * var(--mantine-scale))')
    expect(theme.defaultRadius).toBe('md')
  })

  it('uses the Edge colour for control borders', () => {
    expect(theme.colors?.gray?.[4]).toBe('#838D96')
    const { light } = cssVariablesResolver({} as never)
    expect(light['--mantine-color-default-border']).toBe('var(--sg-edge)')
  })

  it('sets the type in Plus Jakarta Sans, with no monospace fallback', () => {
    expect(theme.fontFamily).toMatch(/^'Plus Jakarta Sans Variable'/)
    expect(theme.fontFamily).not.toMatch(/mono|atkinson/i)
    expect(theme.headings?.fontFamily).toBe(theme.fontFamily)
  })
})

/** The `--sg-*` entries of one scheme's variables. */
function sgVariables(set: Record<string, string>) {
  return Object.fromEntries(Object.entries(set).filter(([name]) => name.startsWith('--sg-')))
}

describe('cssVariablesResolver', () => {
  const { variables, light, dark } = cssVariablesResolver({} as never)

  it('exposes the nine design colours as --sg-* variables in the light scheme', () => {
    expect(sgVariables(light)).toEqual({
      '--sg-concourse': '#F3F5F4',
      '--sg-paper': '#FFFFFF',
      '--sg-ink': '#1F2A33',
      '--sg-platform': '#5F6B75',
      '--sg-rule': '#D9DEE2',
      '--sg-edge': '#838D96',
      '--sg-route': '#005EC4',
      '--sg-kept': '#00813A',
      '--sg-notice': '#FA9E0D',
    })
  })

  it('exposes the same nine names with the design dark values in the dark scheme', () => {
    expect(sgVariables(dark)).toEqual({
      '--sg-concourse': '#172026',
      '--sg-paper': '#1E2930',
      '--sg-ink': '#E6ECEF',
      '--sg-platform': '#A3AFB8',
      '--sg-rule': '#2E3A42',
      '--sg-edge': '#6B7882',
      '--sg-route': '#5AA2F0',
      '--sg-kept': '#3CC07A',
      '--sg-notice': '#FA9E0D',
    })
    expect(Object.keys(sgVariables(dark))).toEqual(Object.keys(sgVariables(light)))
  })

  it('keeps colours out of the shared set, so nothing is defined outside a scheme', () => {
    expect(sgVariables(variables)).toEqual({})
  })

  it('points the page, text, hint and control-border colours at the --sg-* ones in both schemes', () => {
    for (const set of [light, dark]) {
      expect(set['--mantine-color-body']).toBe('var(--sg-concourse)')
      expect(set['--mantine-color-text']).toBe('var(--sg-ink)')
      expect(set['--mantine-color-dimmed']).toBe('var(--sg-platform)')
      expect(set['--mantine-color-placeholder']).toBe('var(--sg-platform)')
      expect(set['--mantine-color-default-border']).toBe('var(--sg-edge)')
    }
  })

  it('draws filled route controls in the dark route blue, with dark page-coloured text', () => {
    expect(dark['--mantine-color-route-filled']).toBe('var(--sg-route)')
    expect(dark['--mantine-color-white']).toBe('var(--sg-concourse)')
    expect(light['--mantine-color-route-filled']).toBeUndefined()
  })
})
