import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { CONTENT_SECURITY_POLICY, contentSecurityPolicy } from './csp.ts'
import config from './vite.config.ts'

/** The directives as name -> sources. */
function directives(policy: string): Record<string, string[]> {
  return Object.fromEntries(
    policy
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name, sources]),
  )
}

describe('content security policy', () => {
  const policy = directives(CONTENT_SECURITY_POLICY)

  it('is the policy of the design brief, word for word', () => {
    expect(CONTENT_SECURITY_POLICY).toBe(
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'",
    )
  })

  it('blocks every way of sending data out of the page', () => {
    expect(policy['connect-src']).toEqual(["'none'"])
    expect(policy['form-action']).toEqual(["'none'"])
    expect(policy['object-src']).toEqual(["'none'"])
  })

  it('only runs scripts from the page itself, with no inline or eval escape hatch', () => {
    expect(policy['script-src']).toEqual(["'self'"])
    expect(CONTENT_SECURITY_POLICY).not.toMatch(/unsafe-eval|https?:|\*/)
  })

  it('allows only what the page needs to draw itself', () => {
    expect(policy['default-src']).toEqual(["'self'"])
    expect(policy['style-src']).toEqual(["'self'", "'unsafe-inline'"])
    expect(policy['img-src']).toEqual(["'self'", 'data:'])
    expect(policy['font-src']).toEqual(["'self'"])
    expect(policy['base-uri']).toEqual(["'self'"])
  })
})

describe('contentSecurityPolicy plugin', () => {
  const plugin = contentSecurityPolicy()

  it('applies to the production build only, so the dev server keeps working', () => {
    expect(plugin.apply).toBe('build')
  })

  it('puts the policy in a meta tag at the very start of the head', () => {
    const transform = plugin.transformIndexHtml as () => unknown
    expect(transform()).toEqual([
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
    ])
    expect(CONTENT_SECURITY_POLICY).toContain("connect-src 'none'")
  })
})

describe('the page before any script runs', () => {
  it('tells the browser both colour schemes are supported, so a dark device gets no white flash', () => {
    const html = readFileSync(path.join(import.meta.dirname, 'index.html'), 'utf8')
    expect(html).toContain('<meta name="color-scheme" content="light dark" />')
  })

  it('has no module-preload polyfill, so the built bundle has no fetch() in it', () => {
    expect(config.build?.modulePreload).toEqual({ polyfill: false })
  })
})

