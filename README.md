# Singapore Income Tax Optimiser

> “Claude, optimise my tax savings. Make no mistakes.”

A small web app that works out your Singapore income tax for a Year of Assessment, then shows how
much a top-up to your Supplementary Retirement Scheme (SRS) account or your CPF Special or
Retirement Account would save, so you can decide before the year-end deadline how much to put in.
It runs entirely in your browser. I built it for my own tax planning, and for friends and family.

It gives an estimate only. It is not tax advice, and your Notice of Assessment from IRAS is what
counts. Check the figures against IRAS before you act.

## Privacy

- Nothing you type is stored. The app uses no `localStorage`, `sessionStorage`, cookies or
  IndexedDB. The colour scheme you pick is held in memory and forgotten when you close the tab.
- Nothing you type is sent anywhere. There is no server, no account and no analytics. The
  production build carries a Content-Security-Policy with `connect-src 'none'` (and
  `form-action 'none'`), which stops the page from connecting anywhere or loading anything except
  its own files. Fonts are served from the site, not from a third party.
- Two checks fail if code that uses the common ways to store data, send it, or navigate away with
  it is added: one on the source (`src/privacy.test.ts`, part of `npm test`, so CI and the deploy
  too) and one on the built page (`npm run check:bundle`, which CI and the deploy run after the
  build). They look for storage, network, navigation, worker and WebRTC APIs such as
  `localStorage`, `fetch(` and `window.location`.
- The host (GitHub Pages) can still see ordinary page requests, but never what you enter.

## Features

- Employment-income tax for Singapore citizens and PRs, and for foreigners who are tax residents.
  Non-residents are told the calculator is only for Singapore tax residents, and get no number.
- Employee CPF is estimated for you, or you can enter the amount you actually paid.
- Guided reliefs: spouse, children (Qualifying Child Relief and Working Mother's Child Relief),
  parents, grandparent caregiver and NSman. An "other reliefs" box takes anything else.
- Donations at the 2.5x deduction, and the Parenthood Tax Rebate.
- An exact savings curve for SRS and CPF cash top-ups, with sliders to choose your amounts.
- An automatic suggestion. Choose the goal (most tax saved, or best rate per $1) and the order
  (CPF first, or SRS first), then apply it to the sliders.
- Extra donations as a third lever.
- Tax by band, and a side-by-side "Now" and "With your plan" breakdown.
- An SRS versus CPF top-up comparison: yearly limits, what each earns, taking the money out and
  the tax on it.
- Light, dark or automatic theme.
- Opens on the Year of Assessment that a top-up made today counts for, going by the date in
  Singapore, so it moves on by itself on 1 January. A switch offers the previous year too while it
  can still be filed (until 18 April), or when its tax rules differ. Otherwise the page just says
  which year it is calculating.
- Says what the estimate leaves out, such as income other than salary and bonus.

## Quick start

Use Node 26 (CI uses Node 26). Node 24.15 or newer 24.x and Node 22.22.2 or newer 22.x also work.
Odd-numbered releases (23, 25) are not supported by the test tools.

```sh
npm ci
npm run dev
```

Then open the address Vite prints (usually http://localhost:5173).

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Start the Vite dev server |
| `npm run build` | Type-check, then build the site into `dist/` |
| `npm run check:bundle` | Check the built `dist/` for storage, network and navigation APIs and for the Content-Security-Policy (run it after `npm run build`) |
| `npm run preview` | Serve the built site locally |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run the TypeScript compiler without emitting files |
| `npm test` | Run the tests once |
| `npm run test:watch` | Run the tests and re-run them on change |

Two environment variables are read at build time. Both are optional.

- `VITE_BASE`: the path the site is served from, such as `/singapore-tax-calculator/`. It defaults
  to `/`.
- `VITE_REPO_URL`: the address of the source code. When set, the footer and the "Why should I trust
  this with my numbers?" answer link to it.

## Project structure

```
src/
  domain/       Pure TypeScript, no React: tax, CPF, reliefs, the optimizer and the yearly rules
    rules/        One file per Year of Assessment (such as ya2028.ts) and the registry
    tax/          Progressive tax, rebates and the full tax calculation
    cpf/          Employee CPF estimate
    reliefs/      One module per relief
    optimizer/    Savings curve, levers and suggestions
  components/   React components: form/, optimizer/, results/ and the page furniture
  hooks/        Profile and plan state held in memory, and the glide of the chart marker
  lib/          Small helpers for dates, money formatting, the repository URL and the frame check
  theme/        In-memory colour scheme manager
csp.ts          Vite plugin that adds the Content-Security-Policy to the built page
scripts/        check-bundle.mjs: the privacy check on the built page (`npm run check:bundle`);
                forbidden.json: the browser features neither privacy check allows
```

## Adding a new Year of Assessment

The rules for each year live in one file, and the rest of the app reads them through the registry
in `src/domain/rules/index.ts`.

1. Add the year to the `YearOfAssessment` type in `src/domain/rules/types.ts`.
2. Copy the latest rules file, for example `ya2028.ts`, to `ya2029.ts`. Rename the export, then set
   `ya`, `incomeYear`, `contributionDeadline`, `filingDeadline` and `rulesCheckedOn`, and update
   every figure from IRAS and CPF. While the tax rates, reliefs and caps are still the year before's,
   say so in `carriedOver`, which the page shows; set it to `null` once they are published. Update the
   source links in the comment at the top, and say there which figures are carried over.
3. In `src/domain/rules/index.ts`, import the new rules, add the year to `SUPPORTED_YEARS` and to
   `RULES_BY_YEAR`, and set `LATEST_YEAR` to it.
4. Extend `src/domain/rules/rules.test.ts` with the new year's pinned values, and update the tests
   there that name the latest year.

Add the year before 1 January: there is nothing else to switch on. `yearFor()` opens the page on the
first year whose top-up deadline has not passed, and `offeredYears()` keeps the previous year in the
switch until its `filingDeadline`, or for as long as `taxRulesDiffer()` finds a difference in tax
rates, rebate, reliefs or top-up caps. The page tests set their own date (`setToday` in
`src/test/app.ts`), so they do not depend on the day they are run.

## Deploying to GitHub Pages

1. Create the repository on GitHub. In Settings, then Pages, set Source to GitHub Actions.
2. Push the code. Pushing to `main` runs the "Deploy to GitHub Pages" workflow, which you can also
   run by hand from the Actions tab. It lints, type-checks and tests, builds with the right
   `VITE_BASE` and `VITE_REPO_URL`, runs `npm run check:bundle` on the result, and publishes
   `dist/`.
3. If you pushed `main` before switching Pages on, the first run fails at the configure-pages
   step. Switch Pages on, then re-run it.

GitHub Pages on a private repository needs a paid GitHub plan, so on a free plan the repository
has to be public.

The site appears at `https://<user>.github.io/<repo>/`. The CI workflow runs the same checks on
pull requests and on pushes to other branches.

Both workflows install with `npm ci --ignore-scripts`, run `npm audit signatures` and
`npm audit --audit-level=high`, and run `npm run check:bundle` after the build. Every action is
pinned to a full commit SHA, with its version in a comment. Dependabot (`.github/dependabot.yml`)
opens one weekly pull request per ecosystem (npm and GitHub Actions) for minor and patch updates
together, and a separate pull request for each major update. That keeps the pins current.

### Hosting note

Project sites under `<user>.github.io` share one origin with your other GitHub Pages sites, so
another site on that origin could in principle embed this one or script it. GitHub Pages
cannot send response headers such as `frame-ancestors`, so the page defends itself: it refuses to
run inside a frame and shows a link to open it on its own instead. That does not stop a page on
the same origin from opening this one in a new window and scripting it. For full isolation, serve
it from a custom domain, or from a host that can send `frame-ancestors 'none'`.

To check a sub-path build on your machine:

```sh
VITE_BASE=/singapore-tax-calculator/ npm run build
npm run preview -- --base /singapore-tax-calculator/
```

Then open http://localhost:4173/singapore-tax-calculator/.

## Data sources

The tax rates, reliefs, CPF rates and caps live in `src/domain/rules/`, one file per Year of
Assessment, with links to the IRAS and CPF pages they come from at the top of each file.
