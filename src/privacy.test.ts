import { describe, expect, it } from 'vitest'

/**
 * Everything the page ships, as text, keyed by path from this folder (`./App.tsx`): the source
 * files, with the tests and the test helpers under `test/` left out, and the page itself
 * (`/index.html`, from the project root). Read through the build tool rather than the file system,
 * so this file needs no Node types.
 */
const shipped = {
  ...import.meta.glob<string>(['./**/*.{ts,tsx,css}', '!./**/*.test.{ts,tsx}', '!./test/**'], {
    query: '?raw',
    import: 'default',
    eager: true,
  }),
  ...import.meta.glob<string>('/index.html', { query: '?raw', import: 'default', eager: true }),
}

/*
 * The page promises that nothing you type is stored or sent. The security policy blocks requests
 * (fetch, XHR, sockets, beacons) but not navigation: `location.href = url` (or a bare
 * `location = url`, `self.location`, `open(url)`) or a `<form>` post could carry data out in an
 * address, and a WebRTC connection or a worker can open other channels. The bare words `location`
 * and `open(` are listed to catch the common spellings; this is a tripwire on the source text, not
 * a proof, so a determined rewrite (an alias, `open?.(url)`) could still get past it. The colour
 * scheme and the plan are held in memory. This keeps the code honest: none of the common ways of
 * keeping data, sending it, or navigating away with it is written anywhere in what ships.
 *
 * `scripts/check-bundle.mjs` carries the same list for the built page (Node cannot import this
 * file). Keep the two in step.
 */
const FORBIDDEN = [
  'localStorage',
  'sessionStorage',
  'indexedDB',
  'document.cookie',
  'caches.',
  'serviceWorker',
  'sendBeacon',
  'fetch(',
  'XMLHttpRequest',
  'WebSocket',
  'EventSource',
  'window.open',
  'open(',
  'location.href',
  'location.assign',
  'location.replace',
  'document.location',
  'window.location',
  'top.location',
  'location',
  'document.domain',
  'RTCPeerConnection',
  'WebTransport',
  'navigator.share',
  'Worker(',
  'importScripts',
  'postMessage',
]

describe('privacy guard', () => {
  const names = Object.keys(shipped)

  it('looks at the source files, and not at tests', () => {
    expect(names).toContain('./App.tsx')
    expect(names).toContain('./main.tsx')
    expect(names).toContain('./hooks/use-plan.ts')
    expect(names).toContain('./domain/tax/calculate.ts')
    expect(names).toContain('./App.module.css')
    expect(names).toContain('./index.css')
    expect(names).toContain('/index.html')
    // Reading is not empty: a stylesheet and a module both come back as their text.
    expect(shipped['./App.tsx']).toContain('function App')
    expect(shipped['./index.css']).toContain('html')
    expect(shipped['/index.html']).toContain('<div id="root">')
    expect(names.filter((name) => /\.test\./.test(name))).toEqual([])
    expect(names.filter((name) => name.startsWith('./test/'))).toEqual([])
  })

  it('finds no way to store or send data in the source', () => {
    const found = Object.entries(shipped).flatMap(([name, text]) =>
      FORBIDDEN.filter((word) => text.includes(word)).map((word) => `${name}: ${word}`),
    )
    expect(found).toEqual([])
  })
})
