// Checks the built page (`dist/`) the way `src/privacy.test.ts` checks the source: the page
// promises that nothing you type is stored, sent or carried away in an address, and the bundle
// includes every dependency, so a forbidden API can arrive that way without touching `src/`.
//
// Run after `npm run build`:  node scripts/check-bundle.mjs [dist-folder]
import { readdirSync, readFileSync, realpathSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
// `src/privacy.test.ts` says why each entry is in the list.
import FORBIDDEN from './forbidden.json' with { type: 'json' }

/**
 * Exactly how many times each forbidden token appears in the whole of `dist/`, measured on the
 * current build. Each one is a library's code that is never reached with data the person typed.
 * A count that grows means a dependency changed or code was added: look before raising it. A
 * count that shrinks fails too, so room that a dependency freed cannot be used up silently:
 * re-measure and lower it.
 */
export const ALLOWED = {
  // Mantine's default colour scheme manager, bundled as a default parameter but never called:
  // `AppProviders` passes the in-memory manager.
  localStorage: 4,
  // Two uses of the bare word. One is the `location.href` below (counted there too); the other
  // is the KeyboardEvent `location` field (`location: 0`, where on the keyboard a key sits).
  location: 2,
  // React DOM reads an iframe's `contentWindow.location.href` while restoring focus. A read, not
  // a navigation.
  'location.href': 1,
  // React's scheduler posts to its own MessageChannel.
  postMessage: 1,
}

/** Roughly this many characters of the line around a hit are shown. */
const CONTEXT = 80

/** The text around the match at `index`, on one line. */
function contextAround(text, index, token) {
  const before = Math.max(0, index - Math.floor(CONTEXT / 2))
  const after = index + token.length + Math.floor(CONTEXT / 2)
  return text.slice(before, after).replace(/\s+/g, ' ').trim()
}

/**
 * Counts every forbidden token over the files. A token must appear exactly as often as `allowed`
 * says (never, when it is not listed): each use past that is reported with its file and context,
 * and so is a count that has fallen short. `files` is a list of `{ name, text }`. Returns one
 * message per problem (empty means clean).
 */
export function findForbidden(files, allowed = ALLOWED, forbidden = FORBIDDEN) {
  const problems = []
  for (const token of forbidden) {
    const expected = allowed[token] ?? 0
    const hits = []
    for (const { name, text } of files) {
      for (let at = text.indexOf(token); at !== -1; at = text.indexOf(token, at + token.length)) {
        hits.push({ name, text, at })
      }
    }
    for (const { name, text, at } of hits.slice(expected)) {
      const why = expected === 0 ? 'not allowed' : `more than the ${expected} allowed`
      problems.push(`${name}: "${token}" ${why}: ...${contextAround(text, at, token)}...`)
    }
    if (hits.length < expected) {
      problems.push(
        `"${token}" found ${hits.length} time(s), but exactly ${expected} are allowed. A dependency or the build changed: re-measure, and lower ALLOWED["${token}"] in scripts/check-bundle.mjs to match.`,
      )
    }
  }
  return problems
}

/** The `content` of the Content-Security-Policy meta tag in a page, or undefined if there is none. */
function metaPolicy(html) {
  const tag = /<meta\b[^>]*\bhttp-equiv=["']?Content-Security-Policy["']?[^>]*>/i.exec(html)?.[0]
  const content = tag && /\bcontent=(?:"([^"]*)"|'([^']*)')/i.exec(tag)
  const raw = content && (content[1] ?? content[2])
  return raw?.replace(/&#0*39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&')
}

/** Security directives that must appear verbatim in the built page's Content-Security-Policy. */
const REQUIRED_DIRECTIVES = {
  'default-src': "'self'",
  'script-src': "'self'",
  'connect-src': "'none'",
  'object-src': "'none'",
  'worker-src': "'none'",
  'frame-src': "'none'",
  'base-uri': "'none'",
  'form-action': "'none'",
}

/** Problems with the policy in the built page: it must be there and carry every required directive. */
export function findPolicyProblems(html) {
  const policy = metaPolicy(html)
  if (policy === undefined) return ['index.html: no Content-Security-Policy meta tag']
  const directives = new Map(
    policy
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...values]) => [name, values.join(' ')]),
  )
  const problems = []
  for (const [name, expected] of Object.entries(REQUIRED_DIRECTIVES)) {
    if (directives.get(name) !== expected) {
      problems.push(`index.html: the policy must say ${name} ${expected}, but says: ${policy}`)
    }
  }
  return problems
}

/** Binary font files whose compressed bytes are not source text and should not be scanned as UTF-8. */
const BINARY_FONT = /\.woff2$/i

/** Every scannable file under a folder, as `{ name, text }` with `name` relative to the folder. */
function readFolder(root, folder = root) {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(folder, entry.name)
    if (entry.isDirectory()) return readFolder(root, full)
    if (BINARY_FONT.test(entry.name)) return []
    return [{ name: path.relative(root, full), text: readFileSync(full, 'utf8') }]
  })
}

function main() {
  const dist = path.resolve(process.argv[2] ?? fileURLToPath(new URL('../dist/', import.meta.url)))
  let files
  try {
    files = readFolder(dist)
  } catch {
    console.error(`check:bundle: cannot read ${dist}. Run "npm run build" first.`)
    process.exit(1)
  }
  const index = files.find((file) => file.name === 'index.html')
  const problems = [
    ...(index ? findPolicyProblems(index.text) : ['index.html: not found in the build']),
    ...findForbidden(files),
  ]
  if (problems.length > 0) {
    console.error(`check:bundle: ${problems.length} problem(s) in ${dist}`)
    for (const problem of problems) console.error(`  ${problem}`)
    process.exit(1)
  }
  console.log(`check:bundle: ${files.length} files in ${dist} are clean.`)
}

/** Whether this file is the one `node` was started with, also when started through a symlink. */
function isMain() {
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
  } catch {
    return false
  }
}

// Only when run as a script, not when a test imports the functions above.
if (isMain()) main()
