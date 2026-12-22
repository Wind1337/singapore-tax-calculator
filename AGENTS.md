# AGENTS.md

Singapore Income Tax Optimiser: a Singapore income tax calculator with an SRS / CPF top-up optimizer, for one Year
of Assessment at a time. It runs entirely in the browser (Vite 8, React 19, TypeScript, Mantine 9) and is hosted on
GitHub Pages. `README.md` says what the app does for a user; this file says how to work in the code. Use Node 26.

## Commands

| Command | Purpose |
|---|---|
| `npm ci` | Install exactly what the lockfile says |
| `npm run dev` | Dev server (Vite) |
| `npm test` | Run all tests once (Vitest) |
| `npx vitest run --project logic` | Run only the tests that need no window, in about a second |
| `npm run test:watch` | Re-run tests on change |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc -b`, no emit |
| `npm run build` | Type-check, then build into `dist/` |
| `npm run check:bundle` | Scan the built `dist/` for forbidden APIs and the CSP tag (run after `npm run build`) |
| `npm run preview` | Serve the built site |

`@/` is an alias for `src/` (UI code uses it; `src/domain` imports relatively). TypeScript is strict, with
`verbatimModuleSyntax` (use `import type`) and `erasableSyntaxOnly` (no `enum` or `namespace`).

## Definition of done

Run `npm run lint && npm run typecheck && npm test && npm run build && npm run check:bundle`. All five must pass. CI runs
the same on every pull request and branch push.

## Folder map

```
src/
  domain/          Pure TypeScript (see rules below). Tests sit beside the code.
    rules/           One file per Year of Assessment (ya2026.ts to ya2028.ts), types.ts, and the registry in index.ts
    tax/             calculate.ts (the full computation), progressive.ts (bands), rebates.ts
    cpf/             Employee CPF estimate
    reliefs/         One module per relief; index.ts sums them and applies the cap
    optimizer/       levers.ts (room per lever), savings-curve.ts (exact curve), recommend.ts (suggestion)
    profile.ts       TaxProfile (the person's inputs), defaultProfile, scope check
    results.ts       Result types: TaxBreakdown, SavingsCurve, LeverCapacity
    money.ts         roundToCents; months.ts and deep-freeze.ts are small helpers
  components/      React UI
    form/            The five input sections and their fields (limits.ts: the cap and settings of a dollar field)
    optimizer/       Savings chart, sliders, suggestion controls, donation lever, trade-off panel, plan.ts
    results/         Tax sentence, breakdown table, bottom tax bar
    (top level)      Footer, ThemeToggle, TrustFaq, YearControl, FramedNotice (shown instead of the app in a frame)
  hooks/           use-tax-profile and use-plan (in-memory state), use-glide (chart marker animation)
  lib/             format.ts (SGD, percent and cents-per-dollar text), dates.ts (today in Singapore, days to a deadline), repo-url.ts,
                   framing.ts (isFramed)
  theme.ts         The one place for design tokens (Mantine theme and the light and dark --sg-* variables)
  theme/           color-scheme-manager.ts: keeps the colour scheme in memory
  test/            Test setup (setup.ts), the render helper (render.tsx), helpers for whole-page tests (app.ts), a fake
                   IntersectionObserver
  App.tsx          The page: owns the profile and plan, composes everything. Its tests are split so they run side by
                   side: App.test.tsx (the page), App.plan.test.tsx, App.salary.test.tsx, App.year.test.tsx
  AppProviders.tsx MantineProvider with the theme; main.tsx mounts it
  privacy.test.ts  Fails if a storage, network or navigation API appears in shipped source
csp.ts             Vite plugin adding the Content-Security-Policy meta tag to the built page (csp.test.ts checks it)
scripts/           check-bundle.mjs: the same privacy check on the built dist/ (npm run check:bundle), with its test;
                   forbidden.json: the APIs that both privacy checks look for
vite.config.ts     Vite and Vitest config (the two test projects, `@` alias, VITE_BASE; tests may read a stylesheet with
                   `?raw`)
docs/              Local only and git-ignored: design.md (design authority), tax-rules.md (research notes)
.github/           workflows/ci.yml (checks), workflows/deploy.yml (checks, build, GitHub Pages), dependabot.yml (weekly
                   npm and Actions updates; the Actions are pinned to commit SHAs that Dependabot keeps current)
```

`docs/` is never committed. When it is present, `docs/feedback.md` is the owner's running notes: leave it alone unless
asked.

## Conventions

**Rules are data.** Each Year of Assessment is one deep-frozen file in `src/domain/rules/`. No tax, CPF or SRS number may
appear anywhere else, tests excepted. UI copy that quotes a figure reads it from `rules` (`getRules(ya)`), never a
literal.

**`src/domain/**` is pure TypeScript.** No React, no DOM, and no imports from `components/`, `hooks/` or `lib/`. Functions
take a `TaxProfile` and a `YearRules` and return plain data, so they are cheap to call repeatedly.

**Money.** A dollar field stops at `MAX_MONEY_AMOUNT` (`components/form/limits.ts`, an input bound, not a tax rule).
Round with `roundToCents` from `src/domain/money.ts` (true half-up; it snaps float noise first), never with
`toFixed` or a bare `Math.round(x * 100) / 100`. The savings curve is exact: its breakpoints are evaluated with
`calculateTax`, never sampled.

**Tests come first, and sit beside the code** as `*.test.ts(x)`. Where IRAS publishes a worked example, pin it in a test
(see the "Mrs Chua" example in `src/domain/reliefs/index.test.ts`); otherwise work the expected value out by hand from
the rules, not from the code under test. Vitest globals are off: import `describe`, `it` and `expect` from `vitest`.
Component tests render with `render` from `@/test/render`, which wraps the real theme and colour scheme manager. Do not
use bare `@testing-library/react` `render`.

Tests run in two projects (`vite.config.ts`): `logic` in plain Node, and `dom` in jsdom with the setup file. A `.test.tsx`
file goes to `dom` and a `.test.ts` file to `logic`; a `.test.ts` file that needs a window ("window is not defined") is
listed in `NEEDS_WINDOW`. A test of one section's copy or fields belongs beside that section (`SectionHarness` in
`components/form/test-harness.tsx` renders one), not in the App tests, which render the whole page.

**UI is Mantine only.** No other UI kit, and no `Card`, `Paper` or shadows. Style with CSS modules (`*.module.css`) that
read the `--sg-*` variables. All design tokens live in `src/theme.ts`: no hex colours anywhere else. The variables flip
with the colour scheme, so components and their styles do not branch on it (only the Mantine control overrides in
`theme.module.css` look at the scheme). Copy and layout follow `docs/design.md` (when present): plain verbs,
sentence case, inputs start empty with example placeholders, colour only where it means something (blue acts, green is
money kept, orange is the deadline strip).

**Privacy is a hard rule.** Nothing the person types is stored or sent. No `localStorage`, `sessionStorage`, cookies,
IndexedDB, service workers, network calls, or navigation (`location` changes, `window.open`, `document.domain`), and no
WebRTC, workers or `postMessage`. Profile, plan and colour scheme live in React state or memory only. The production
build carries `connect-src 'none'` (see `csp.ts`), which blocks requests but not navigation. So `src/privacy.test.ts`
fails `npm test` (so CI and the deploy too) if a forbidden API appears in shipped source or `index.html`, and
`npm run check:bundle` fails if one appears in the built `dist/` (dependencies included; its few allowances are counted
exactly in `scripts/check-bundle.mjs`) or the CSP tag is missing. Both read `scripts/forbidden.json`. Do not weaken either to make
a feature work; change the feature.

**Commits.** Plain conventional-commit messages (`feat(ui): ...`, `fix: ...`, `docs: ...`). No AI attribution lines and no
co-author trailers.

## How a calculation flows

1. `App.tsx` reads today's date in Singapore once and opens on `yearFor(today)`, the year that top-ups made today count
   for. `useTaxProfile` (in-memory) holds the `TaxProfile`, starting on that year; the rules are `getRules(profile.ya)`. It
   only calls `calculateTax` when `isInScope(profile)` holds: a non-resident gets a notice and no breakdown.
2. `calculateTax(profile, rules, extraRelief = 0)` in `src/domain/tax/calculate.ts` follows IRAS's order: employment
   income, less donations at `rules.donationMultiplier`, gives assessable income. Less capped reliefs (`computeReliefs`) gives
   chargeable income. Progressive tax, less the PIT rebate, less the Parenthood Tax Rebate, gives net tax. Every step is in
   whole cents, so the breakdown adds up as shown. It returns a `TaxBreakdown`, including the plain-language
   `assumptions`: what the estimate assumes and what it leaves out.
3. `extraRelief` is the optimizer's lever: voluntary SRS and CPF top-ups, relieved dollar for dollar.
4. `getLeverCapacity` (`levers.ts`) says how much room each lever has left.
5. `buildSavingsCurve(profile, rules)` (`savings-curve.ts`) finds every contribution where the slope of net tax can
   change (band edges, the relief cap, the PIT rebate switch, the Parenthood Tax Rebate, each lever's capacity),
   evaluates each with `calculateTax`, and returns exact points plus merged segments of saving per $1.
   `taxSavedAt` interpolates between points.
6. `recommendContributions` (`recommend.ts`) turns the curve and capacity into a suggested split (goal: most saved or
   best rate; order: CPF first or SRS first).
7. `usePlan` holds the chosen amounts; `components/optimizer/plan.ts` computes the tax with the plan applied, which
   `TaxBreakdownTable` and `TaxBar` set beside the tax now. Its `planBasis` also says whether there is anything left to
   save: while the panel hides the sliders for that reason, the top-ups are left out of the plan (the values are kept).

## Adding a Year of Assessment

Full steps are in `README.md` ("Adding a new Year of Assessment"). In short: add the year to `YearOfAssessment` in
`rules/types.ts`; copy the latest rules file, set `ya`, `incomeYear`, `contributionDeadline`, `filingDeadline` and
`rulesCheckedOn`, and update every figure and source link (the header says which figures are carried over because they
are not published yet; set `carriedOver` so the page says it too, and back to `null` once they are); register it in
`rules/index.ts` (`SUPPORTED_YEARS`, `RULES_BY_YEAR`, `LATEST_YEAR`); extend `rules.test.ts` with pinned values. Nothing
needs switching on: `yearFor()` moves the page to the new year on 1 January, and `offeredYears()` keeps the previous
year in the switch until its `filingDeadline`, or while `taxRulesDiffer()` finds a real difference. Page tests set their own date with `setToday` (`test/app.ts`); never let one depend on the real day.

## Where the facts live

The code in `src/domain/rules/` is the source of truth: one file per year, with its IRAS and CPF source links in
the header comment and `rulesCheckedOn` as a data field (shown in the footer). The footer tells users to look there
for sources. Local research notes, when present, are in `docs/tax-rules.md` (git-ignored).

## Deployment

Pushing to `main` runs `.github/workflows/deploy.yml`: lint, typecheck, test, build, `check:bundle`, then publish `dist/`
to GitHub Pages. Both workflows install with `npm ci --ignore-scripts` and run `npm audit`. Every action is pinned to a
full commit SHA (version in a comment); Dependabot keeps the pins and the npm packages current, weekly: minor and patch
updates are grouped into one pull request per ecosystem, and each major update comes as its own. The workflow sets
`VITE_BASE` (the site's sub-path) and `VITE_REPO_URL` (the footer and FAQ link to the source); both are optional locally. Check a sub-path build with `VITE_BASE=/singapore-tax-calculator/ npm run build`.

GitHub Pages cannot send `frame-ancestors`, and a meta CSP ignores it, so `main.tsx` shows `FramedNotice` instead of the
app when `isFramed()` says the page is in a frame.
