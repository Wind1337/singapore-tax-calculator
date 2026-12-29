import { describe, expect, it } from 'vitest'
import postcssConfig from '../postcss.config.cjs?raw'
import { cssVariablesResolver, theme } from './theme'

/** The `--sg-*` entries of one scheme's variables. */
function sgVariables(set: Record<string, string>) {
  return Object.fromEntries(Object.entries(set).filter(([name]) => name.startsWith('--sg-')))
}

describe('cssVariablesResolver', () => {
  const { variables, light, dark } = cssVariablesResolver({} as never)

  it('gives every --sg-* colour a value in both schemes', () => {
    expect(Object.keys(sgVariables(light))).toHaveLength(9)
    expect(Object.keys(sgVariables(dark))).toEqual(Object.keys(sgVariables(light)))
    expect(dark['--sg-concourse']).not.toBe(light['--sg-concourse'])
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

describe('breakpoints', () => {
  it('stays in step with postcss.config.cjs', () => {
    for (const [name, value] of Object.entries(theme.breakpoints ?? {})) {
      expect(postcssConfig).toContain(`'mantine-breakpoint-${name}': '${value}'`)
    }
  })
})
