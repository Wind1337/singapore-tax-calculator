import { describe, expect, it } from 'vitest'

/**
 * Everything the page ships, as text, keyed by path from this folder (`./App.tsx`): the source
 * files, with the tests and the test helpers under `test/` left out. Read through the build tool
 * rather than the file system, so this file needs no Node types.
 */
const shipped = import.meta.glob<string>(
  ['./**/*.{ts,tsx,css}', '!./**/*.test.{ts,tsx}', '!./test/**'],
  { query: '?raw', import: 'default', eager: true },
)

/*
 * The page promises that nothing you type is stored or sent. The security policy blocks sending,
 * and the colour scheme and the plan are held in memory. This keeps the code honest too: none of
 * the browser's ways of keeping or sending data is written anywhere in what ships.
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
    // Reading is not empty: a stylesheet and a module both come back as their text.
    expect(shipped['./App.tsx']).toContain('function App')
    expect(shipped['./index.css']).toContain('html')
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
