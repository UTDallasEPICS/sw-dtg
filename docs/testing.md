# Testing guide (Vitest baseline)

This guide teaches you how to run, read, write, review, and troubleshoot the automated
tests in this template. **It assumes no prior testing experience.** If a word looks
unfamiliar, check [Words you'll see](#words-youll-see) first.

The project ships with a small **Vitest** baseline: component tests for the home button,
the homepage, deck selection and the card page (`tests/nuxt/`), and a server test that runs a
room through joining, starting, removing players, host reloads and skipped turns against a
mocked Socket.IO server (`tests/server/`).
Vitest is the test runner (the program that finds and runs your tests).

> **What this baseline needs:** nothing external. It runs with **no `.env` file, no
> database, no real email, no browser installation, no dev server, and no customer data.**
> You can clone the repo, install dependencies, and run the tests immediately.

> **Playwright note:** browser/end-to-end testing with Playwright is intentionally **not**
> part of this template. That work lives separately (NPTS). This guide is Vitest-only.

---

## Words you'll see

Read these once; refer back as needed.

- **Repository (repo):** the project's folder of code, tracked by Git.
- **Repository root:** the top folder of the repo — the one containing `package.json` and
  `README.md`. All commands in this guide are run from here.
- **Terminal:** the text window where you type commands (Terminal on macOS/Linux, or the
  integrated terminal in VS Code on any OS).
- **Command:** a line you type into the terminal and run by pressing Enter.
- **Package / dependency:** a reusable piece of code the project installs. Test tools like
  `vitest` are **dev dependencies** (needed to develop/test, not to run in production).
- **Automated test:** code that checks other code behaves as expected, so a human doesn't
  have to re-check by hand every time.
- **Test file:** a file containing tests. Here they live in `tests/nuxt/` (pages and
  components) or `tests/server/` (server logic) and end in `.test.ts`.
- **Test case:** one individual check, written with `it(...)` or `test(...)`.
- **Suite:** a group of related test cases, written with `describe(...)`.
- **Assertion:** the line that states what must be true, e.g. `expect(x).toBe(3)`. If it's
  not true, the test fails.
- **Expected value vs actual value:** _expected_ is what you told the test to require;
  _actual_ is what the code really produced. A failure prints both so you can compare.
- **Component test:** a test that renders a UI component (here, a Vue component) and checks
  what it produces — without running the whole app.
- **Mock / stub:** a stand-in for a real thing so a test stays isolated and fast. A **stub**
  is a placeholder (e.g. we stub `<NuxtPage />` so no real page loads). A **mock** is a
  fake whose calls you can inspect.
- **Headless mode:** running without a visible window/browser. These tests run headless — no
  UI pops up.
- **Watch mode:** the runner stays open and re-runs tests automatically when you save a
  file. Good while writing code.
- **Exit code:** the number a command returns when it finishes. **0 means success**; any
  other number means failure. Tools like CI read this to decide pass/fail.
- **Merge request (MR) / pull request (PR):** a proposed set of changes submitted for review
  before it's merged into the shared branch.

---

## Prerequisites

You need **Node.js** and **pnpm** installed. Check your versions:

```bash
node --version
pnpm --version
```

- Node.js 20 or newer is recommended (Nuxt 4 requires a modern Node).
- This project uses `pnpm`. If `pnpm --version` errors, install it: `npm install -g pnpm`.

If a command "isn't found," the tool isn't installed or isn't on your PATH — install it and
open a new terminal.

## Open a terminal at the repository root

1. Get the code and enter the folder:
   ```bash
   git clone <your-repo-url>
   cd nuxt-template
   ```
2. Confirm you're at the root — you should see `package.json`:
   ```bash
   ls package.json
   ```
   (In VS Code: **Terminal → New Terminal** opens at the folder you have open.)

## Install dependencies

Run this once (and again whenever dependencies change):

```bash
pnpm install
```

This downloads Vitest and the other tools into `node_modules/`. No `.env`, database, or
other setup is needed to run the tests.

## Your first green run

```bash
pnpm test
```

`pnpm test` runs every test **once** and then exits (this is one-shot mode). A successful run
ends with a summary like:

```
 Test Files  3 passed (3)
      Tests  11 passed (11)
```

Exact counts, timings, and version numbers will differ over time — that's fine. **What
matters:** it says _passed_, the number of tests is greater than zero, and the command
returns to your prompt with **exit code 0**.

### How do I know a command finished?

The command stops printing and your prompt (e.g. `$` or your folder name) comes back. To see
the exit code of the last command:

```bash
echo $?
```

`0` = success. Anything else = failure.

## Everyday commands

| Command                                                         | What it does                                                                 |
| --------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `pnpm test`                                                     | Run all tests once and exit (use this before opening an MR).                 |
| `pnpm test:watch`                                               | Run tests and **keep watching** — re-runs on save. Press **Ctrl+C** to stop. |
| `pnpm exec vitest run tests/nuxt/home-button.test.ts`           | Run just **one file**.                                                       |
| `pnpm exec vitest run -t "goes to the homepage without asking"` | Run just **one named test** (matches the text in `it(...)`).                 |

> Tip: to filter by name, use `pnpm exec vitest run -t "..."` (not `pnpm test -- -t`). The
> `pnpm exec` form passes the flag straight to Vitest.

---

## Reading the included test

The example test is [`tests/nuxt/home-button.test.ts`](../tests/nuxt/home-button.test.ts).
It renders the real home button (`app/components/HomeButton.vue`) and checks that it is
labelled for screen readers and that clicking it goes to the homepage, asking first only
when the page wants a confirmation.

Every test follows **Arrange → Act → Assert**:

- **Arrange:** set up the world the test needs.
- **Act:** do the thing you're testing.
- **Assert:** state what must be true.

```ts
// @vitest-environment nuxt          // run this file in the Nuxt environment
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest' // the toolkit
import { mockNuxtImport, mountSuspended } from '@nuxt/test-utils/runtime' // Nuxt helpers
import HomeButton from '../../app/components/HomeButton.vue' // the component under test

// A MOCK: replace navigateTo with a fake that only records how it was called.
const { navigateToMock } = vi.hoisted(() => ({ navigateToMock: vi.fn() }))
mockNuxtImport('navigateTo', () => navigateToMock)

describe('home button (HomeButton.vue)', () => {
  // a SUITE: a group of related cases
  const confirmSpy = vi.fn() // a fake confirm dialog (the test environment has none)

  beforeEach(() => {
    // ARRANGE: forget earlier navigations, and put the fake dialog in place.
    navigateToMock.mockClear()
    confirmSpy.mockReset()
    vi.stubGlobal('confirm', confirmSpy)
  })
  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('goes to the homepage without asking', async () => {
    // a TEST CASE
    // ACT: render the button and click it.
    const wrapper = await mountSuspended(HomeButton)
    await wrapper.get('button').trigger('click')

    // ASSERT: no dialog, and we were sent to "/homepage".
    expect(confirmSpy).not.toHaveBeenCalled() // matcher: never called
    expect(navigateToMock).toHaveBeenCalledWith('/homepage') // matcher: called with
  })
})
```

The pieces:

- **`import`** brings in the tools and the component you're testing.
- **`describe(name, fn)`** groups related cases into a suite.
- **`it(name, fn)`** (same as **`test`**) defines one test case; its `name` is what `-t`
  matches.
- **`expect(actual)`** starts an assertion about a value.
- **Matchers** finish it: `.toBe(x)` (exact equality), `.toHaveBeenCalledWith(x)` (a
  spy/mock was called with these arguments), `.not.toHaveBeenCalled()` (never used).
  There are many more.
- **`mountSuspended`** renders a Nuxt component with auto-imports and Nuxt UI available.
- **`mockNuxtImport`** swaps a Nuxt helper such as `navigateTo` for a fake, so the test
  checks where the button _would_ go without actually changing pages.

---

## Learn by doing: a reversible red → green → green exercise

This teaches you what a failure looks like. **You will undo every change — nothing here is
permanent.**

1. **Green.** Run `pnpm test`. Everything passes.
2. **Make it red.** In `tests/nuxt/home-button.test.ts`, in the test "goes to the homepage
   without asking", change the expected path from `'/homepage'` to `'/wrong'`:
   ```ts
   expect(navigateToMock).toHaveBeenCalledWith('/wrong')
   ```
   Run `pnpm test`. It **fails** with something like:
   ```
   AssertionError: expected "vi.fn()" to be called with arguments: [ '/wrong' ]

     1st vi.fn() call:

     [
   -   "/wrong",
   +   "/homepage",
     ]
   ```
   Read it as: _expected_ (`-`) `/wrong`, but the code actually produced (_received_, `+`) `/homepage`.
   The exact wording varies by Vitest version — focus on the expected-vs-received pair.
3. **Green again.** Change it back to `'/homepage'` and run `pnpm test`. It passes.

You just experienced the whole loop: a passing test, a failing test that explains itself, and
a fix. Real test-driven work is the same loop.

---

## What passing and failing look like

**Passing** (numbers/timings vary):

```
 Test Files  3 passed (3)
      Tests  11 passed (11)
```

**Failing** (numbers/wording vary):

```
 FAIL  tests/nuxt/home-button.test.ts > home button (HomeButton.vue) > goes to the homepage without asking
AssertionError: expected "vi.fn()" to be called with arguments: [ '/wrong' ]
 Test Files  1 failed | 2 passed (3)
      Tests  1 failed | 10 passed (11)
```

Don't match this output character-for-character across versions. The signal is the word
**FAIL**, the failing test's name, and the expected-vs-received values.

---

## Common failure categories

- **Assertion failure:** the code produced something other than what you expected. The most
  common and most useful — it prints expected vs received.
- **Setup/environment error:** the test crashes before assertions run (e.g. wrong import
  path, missing dependency). Usually a stack trace, not an expected-vs-received message.
- **No tests found:** the run fails on purpose (this project sets `passWithNoTests: false`).
  It means your file isn't under `tests/nuxt/` or `tests/server/`, or doesn't end in `.test.ts`.
- **Flaky/timeout:** a test hangs or intermittently fails. The baseline is designed to be
  deterministic; if you see this, suspect something reaching outside the test (a real timer,
  network, or shared state).

## Troubleshooting

- **`pnpm: command not found`** → install pnpm (`npm install -g pnpm`) and open a new terminal.
- **`Cannot find module` / import error** → check the import path in your test; run from the
  repository root; try `pnpm install` again.
- **"No test files found"** → your file must live in `tests/nuxt/` or `tests/server/` and end
  with `.test.ts`.
- **Watch mode won't stop** → press **Ctrl+C** in that terminal.
- **A test suddenly fails after `git pull`** → run `pnpm install` (dependencies may have
  changed), then re-run `pnpm test`.
- **Still stuck?** Use the help-request template below.

## Asking for help (copy this)

```
What I ran:
  <the exact command>

What I expected:
  <e.g. all tests to pass>

What happened:
  <paste the FULL terminal output, including the summary line>

Environment:
  node --version -> <paste>
  pnpm --version -> <paste>
  OS -> <macOS / Windows / Linux>

What I already tried:
  <e.g. pnpm install, ran from repo root>
```

Pasting the full output (not a screenshot of one line) gets you a faster answer.

---

## The testing expectation for merge requests

**Every merge request should include at least one meaningful test for the behavior it
changes**, unless a mentor explicitly records a waiver on the MR.

- **What a student provides:** for the behavior you added or changed, a test that would fail
  _before_ your change and passes _after_ it — plus a green `pnpm test` locally.
- **What a mentor verifies:** that the test actually exercises the changed behavior (not a
  trivial always-true check), that `pnpm test` passes, and that isolation is preserved (no
  real network/database/email). If tests are genuinely not applicable, the mentor records a
  short waiver noting why.

"Meaningful" means the test would catch a real regression — weakening assertions or isolation
just to get green does not count.

## Checklists

**Student — before opening an MR:**

- [ ] `pnpm install` runs cleanly.
- [ ] `pnpm test` passes locally (exit code 0, more than zero tests).
- [ ] I added/updated at least one meaningful test for my change (or have a mentor waiver).
- [ ] My test is isolated: no real network, database, email, or customer data.
- [ ] I pasted my local `pnpm test` summary into the MR description.

**Mentor — during review:**

- [ ] `pnpm test` passes on the branch.
- [ ] There is a meaningful test for the changed behavior (or a recorded waiver).
- [ ] Assertions are real (would fail if the behavior broke); isolation isn't weakened.
- [ ] Test files are in `tests/nuxt/` or `tests/server/` and named `*.test.ts`.

---

## Limitations of this baseline

This baseline **does not** cover:

- Playwright / browser end-to-end journeys (intentionally separate — NPTS)
- Deployment or production behavior

Those need a separately provisioned, disposable test environment with explicit provider
isolation. Start here, and grow coverage deliberately from this foundation.
