import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { CONTENT_SECURITY_POLICY, contentSecurityPolicy } from './csp.ts'
import config from './vite.config.ts'

describe('content security policy', () => {
  it('is exactly this policy, word for word', () => {
    expect(CONTENT_SECURITY_POLICY).toBe(
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'none'; object-src 'none'; worker-src 'none'; frame-src 'none'; media-src 'none'; manifest-src 'none'; base-uri 'none'; form-action 'none'",
    )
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

