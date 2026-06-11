---
name: testing
description: Add or modify tests in the WIT Fitness repo. Use when writing/editing files under src/**/*.test.ts(x), .maestro/*.yaml (once scaffolded), or jest.config.js. Also use when reasoning about coverage, mock seams, or whether a change needs a test at all.
---

# Testing - WIT Fitness

One active runner (**Jest** via `jest-expo`), one policy. WIT is a single Expo SDK 56, iOS-only app - there is no monorepo, no Vitest, and no `.maestro/` yet. Mock seams are listed below; `@/data/db` is the one shared seam.

> **Policy:** write tests for the categories in "Test policy" below (algorithms, data hooks, non-obvious Zod schemas, qualifying smoke renders) whenever a change adds or touches one. Outside those categories, don't write a test, and never write one just to raise coverage (global CLAUDE.md). The category list - not a blanket default - decides *whether*; this skill owns *how*.

## Source of truth (read these first)

| File | Owns |
|---|---|
| `CLAUDE.md` | Conventions, the "never put tests under `src/app/`" rule, build/test commands |
| `docs/WIT/WIT Fitness/Stack Deviations.md` | Pinned versions + the gotchas already paid for (expo-sqlite OO API, NativeWind v5, NOT NULL migrations, TextInput crash, native-module Jest mocks) |
| `jest.config.js` | `jest-expo` preset + `transformIgnorePatterns` + the `@/data/db` and `nativewind` mock seams |
| `__mocks__/db.ts` | Stand-in for the Drizzle instance; never loads `expo-sqlite` |
| `__mocks__/nativewind.js` | `styled` stub so module-level `styled(...)` HOCs don't throw in the Jest VM |

**There are no test files in the repo yet.** The first test of each kind (algorithm, data hook, smoke render) becomes the canonical example the next author copies. Until then, the patterns below (and the worked hook-test example under "Hook-test conventions") are the reference. Note: `jest.config.js` already sets `passWithNoTests: true`, so an empty run exits **0** ("No tests found, exiting with code 0") - a passing baseline, not a failure. Do not "fix" the green exit by removing that flag.

## Runner per layer

| Layer | Runner | Where tests live |
|---|---|---|
| `src/**` (RN components, hooks, route logic) | **Jest** via `jest-expo` preset + `@testing-library/react-native` v13 | Co-located `src/**/*.test.tsx` - but **never inside `src/app/`**. Expo Router's `require.context` treats every file under `src/app/` as a route candidate; test files there get bundled into the native app and crash. Place smoke renders for route screens in `src/components/` alongside the component they test. File name mirrors the file under test (`useExercises.ts` → `useExercises.test.tsx`; the `.tsx` is intentional even for a `.ts` hook - `renderHook` needs a JSX wrapper, so the test file carries JSX). |
| Pure functions (Zod schemas, calc, parsers) | **Jest** (same runner; no separate Vitest project) | Co-located `src/**/*.test.ts` next to the function |
| End-to-end (iOS) | **Maestro - the intended E2E runner (`docs/WIT/WIT Fitness/Decisions.md`, decision #10), but NOT yet wired** (no `.maestro/` dir). Pinned at CLI **2.6.0**, which **requires Java 17** (`export JAVA_HOME=$(/usr/libexec/java_home -v 17)`). | n/a until `.maestro/` + `config.yaml` are scaffolded |

**Never** introduce a second JS runner (Vitest, Detox, Playwright). Jest is it.

## Test policy

Test logic that's invisible in the UI and easy to silently break. Skip structure that's obvious by looking at it. The four categories below are the bar: if a change adds or touches one, write the test; if it fits none, don't.

**Write a test for (when the change adds or touches one):**

- **Algorithms** - pure functions with non-trivial math or invariants: 1RM, plate solver, recurrence, filter pipeline, URL/param builders, cycle math. Cover canonical values, boundary cases, and throws.
- **Data hooks** - a new hook that owns a cache key, optimistic mutation, rollback, or FK-safe delete order. The contract is invisible in the UI; a renamed query key or wrong invalidation target is a silent regression.
- **Zod schemas with non-obvious rules** - coercions, cross-field refinements, custom error messages. If the rule can be misread, test it.
- **Smoke render** for a route that composes **≥ 2 data hooks** *and* has a non-trivial branch (gating, loading/empty/error/list). One assertion that the screen mounts without throwing, targeted by **testID**, not by visible text. Stay in the cheapest branch (loading via a never-resolving DB mock) when the rendered branch would drag heavy primitives into the VM.

**Never write a test for:**

- UI strings, layout, styling, token usage, or route titles - RNR + tokens + copy evolve fast; these assertions break constantly and catch nothing real. Asserting a screen title to "smoke-test" a route is the most common failure mode; use a `testID` on a structural element instead.
- Pass-through components, trivial formatters, or wrappers with no logic.
- Coverage padding - if you can't name which policy category it falls under, don't write it.
- Snapshot tests - brittle on an actively-churning UI.
- Android or Web code paths - WIT is iOS-only.

## Mock seams

| Module | Seam | Why |
|---|---|---|
| `@/data/db` | Workspace mock at `__mocks__/db.ts` (auto-applied by `jest.config.js` `moduleNameMapper` mapping `^@/data/db$`); per-test `jest.mock('@/data/db', ...)` for chainable fakes. | `expo-sqlite` pulls Reanimated/Worklets/native init into the Jest VM. `src/data/db.ts` is already a thin Drizzle wrapper - that's the seam. **Never mock `expo-sqlite` directly.** |

**Two layers, different jobs - don't confuse them.** The `moduleNameMapper` seam points every test at `__mocks__/db.ts`, whose `db` is a bare `{} as ExpoSQLiteDatabase`. That exists only to stop native SQLite booting when a test *transitively* imports the data layer (e.g. a smoke render). It has **no** `select()/__store` - a hook that calls `db.select()` against it throws `db.select is not a function`. So **every hook test supplies its own `jest.mock('@/data/db', factory)`**, whose factory return value takes precedence over the `moduleNameMapper` file for that test file. The auto-seam serves smoke renders; the per-test factory serves hook queries.
| `nativewind` | Mock via `moduleNameMapper` in `jest.config.js` → `__mocks__/nativewind.js`. | `styled` from nativewind is a module-level HOC backed by `react-native-css`; the full native runtime is absent in Jest. The stub exports `styled = (component) => component` so components that call `styled(...)` at module load don't throw. Without this, any screen importing a `styled`-based primitive crashes before the test runs. |
| `react-native-reanimated` | Per-file `jest.mock(...)` stubbing only the surface the test actually reaches (e.g. `FadeIn`, `FadeOut`, `default.View`). | The upstream `react-native-reanimated/mock` is broken at v4.x (boots Worklets at module load); the jest-expo SDK 56 preset does not auto-mock it. Without the stub, any screen that mounts an RNR portal-using primitive (`Select`, `DropdownMenu`, `Tabs`, `Dialog`, `Tooltip`, `Popover`, `native-only-animated-view`) crashes on import. `react-native-reanimated` must also be in the `transformIgnorePatterns` allow list. **Do not** centralise the stub in a setup file (each test states its own surface), and **do not** stub Worklets directly. |
| `react-native-worklets` | Don't mock - covered by the Reanimated stub above. | Worklets is transitive of Reanimated; mocking Reanimated above it is the right level. |
| `expo-video` / `expo-audio` (and any native module that boots at import) | Per-file `jest.mock('expo-video', ...)`. | These boot native code at module load; any test that transitively imports a component using them crashes at import. Mock only the surface the test reaches. See `docs/WIT/WIT Fitness/Stack Deviations.md`. |
| `expo-sqlite` | Don't mock. | Reach the data layer through `@/data/db` instead. |

### Hook-test conventions (use this shape)

A new hook test should follow this pattern:

- **`__store: Row[]` exposed on the mock** for test introspection. The factory returned by `jest.mock('@/data/db', ...)` returns `{ db: <chainable>, __store }`. Tests reach in via `jest.requireMock('@/data/db')` to seed it.
- **A local `seed(rows)` helper** in each test file, not a shared one (see "Don't share too early"). Shape:
  ```ts
  function seed(rows: Row[]) {
    const mod = jest.requireMock('@/data/db') as { __store: Row[] };
    mod.__store.length = 0;
    mod.__store.push(...rows);
  }
  ```
  Use `beforeEach(() => seed([]))` to reset between cases when the hook reads.
- **Per-hook chainable mock** matching the exact call shape the hook makes (`select().from().where().orderBy().limit()` etc.). The chain shape documents what the hook actually calls; do not flatten it into a generic helper. If `tsc` complains a chain method is missing on the mock, the **hook** changed shape, not the test setup - read the hook's query first, then update the chain.
- **`QueryClientProvider` wrapper** with `retry: false` for both queries and mutations, instantiated fresh per test (not shared, to avoid cache leakage). The single app `QueryClient` lives in `src/data/query-client.ts`; in tests build a throwaway one with `retry: false`.

#### Worked example (the canonical shape until a real one lands)

A complete test for a read hook shaped like `useExercises` (`db.select().from().orderBy(asc(...))`). Copy this skeleton, then narrow the chain to the exact calls *your* hook makes:

```tsx
import { renderHook, waitFor } from '@testing-library/react-native';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Per-test factory: overrides the moduleNameMapper seam for this file only.
// `__store` is the introspection handle; the chain returns it in INSERTION
// order, untransformed (see "fake-assertion trap" - the hook does the sorting,
// not the mock).
jest.mock('@/data/db', () => {
  const __store: unknown[] = [];
  const db = {
    select: () => ({
      from: () => ({
        orderBy: () => Promise.resolve([...__store]),
      }),
    }),
  };
  return { db, __store };
});

import { useExercises } from './exercises';

// Local seed helper - intentionally NOT shared (see "Don't share too early").
function seed(rows: unknown[]) {
  const mod = jest.requireMock('@/data/db') as { __store: unknown[] };
  mod.__store.length = 0;
  mod.__store.push(...rows);
}

// Fresh client per test; retry off so a thrown queryFn fails fast.
function wrapper({ children }: { children: React.ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => seed([]));

it('exposes the cached catalog under the exercises key', async () => {
  seed([{ id: 1, name: 'Squat' }]);
  const { result } = renderHook(() => useExercises(), { wrapper });
  await waitFor(() => expect(result.current.isSuccess).toBe(true));
  expect(result.current.data).toEqual([{ id: 1, name: 'Squat' }]);
});
```

Note what this asserts: the hook's **boundary contract** (it reads through the seam and surfaces the rows under its query key), not the ordering - that lives in Drizzle's `orderBy(asc(...))` and the iOS sim covers it. Assert sort here only if the hook sorts in JS *after* the query.

### The fake-assertion trap (read this before writing the mock)

The mock returns whatever you put in it. If the mock does work the hook is supposed to do, the test is asserting against itself, not the hook.

Concrete example: if `orderBy` is mocked as `() => Promise.resolve([...store].sort(byName))`, then asserting "results are sorted" passes even if the hook never calls `orderBy()`. The hook contribution is zero.

**Rule**: the mock returns rows in **insertion order**, untransformed. The hook's transformations (sort, filter, parse) must happen in real code paths, where the test can observe them. If the transformation lives inside Drizzle (sort via `orderBy(asc(...))`), don't assert it in the unit test - it's not your code, and the iOS sim catches a regression. Assert what the hook itself does at the boundary (cache key, `JSON.parse`, field rename, optimistic-update rollback).

### Smoke-render conventions

Different shape from hook tests - no `__store`, no chainable cache assertions:

- **Stay in the cheapest render branch.** Use a never-resolving DB mock (`orderBy: () => new Promise(() => {})`) so `useQuery` parks in `isPending` and the screen renders its loading-branch shell. Avoids dragging `FlatList` → row → `DropdownMenu` → Reanimated through the Jest VM. (The promise never settles by design; with `retry: false` and no timers it just GCs at teardown - if Jest warns about an open handle, it's a real leak elsewhere, not this.)
- **Stub Reanimated per-file.** A few lines: `FadeIn`, `FadeOut`, `default.View`. Add or remove members only when the test reaches them.
- **Wrap with the providers the screen actually uses.** `QueryClientProvider` (always) + `SafeAreaProvider` with synthetic `initialMetrics` (when the screen mounts a `SafeAreaView`). Skip `<PortalHost />` - the loading branch doesn't open portals.
- **Assert by `testID`.** Add the testID to the rendered element; `expect(screen.getByTestId(...)).toBeOnTheScreen()`. Visible-text assertions are forbidden by policy.

### Don't share too early

It is tempting to extract `wrapper`, the chainable mock factory, the `seed()` helper, or the Reanimated stub into a shared helpers dir. **Resist until a third *mechanically identical* caller appears.** Reasons:

- The chain shape is per-hook; a generic version hides the assertion surface ("does this hook actually call `.where()`?") rather than expressing it.
- The Reanimated stub differs per smoke (each test reaches a different surface). Centralising forces every smoke to import the union of every other smoke's needs.
- A short duplicated `wrapper` costs less than a shared file with its own discovery and import overhead.
- Each test stating its own mock shape is a feature: the next author reads one file and knows exactly what's mocked.

## Adding a test - checklist

1. **Name the category** the change falls under (algorithm / data hook / Zod schema / smoke render). If it adds or touches one, a test is warranted; if it fits none, don't write it (and never to pad coverage).
2. **For a hook test**: place it next to the hook under test. Mirror the `seed()` helper, the per-hook chainable mock, and the `QueryClientProvider` wrapper. The mock store returns rows in insertion order - see "fake-assertion trap" before adding a transform inside the mock.
3. **For a smoke render**: place it in `src/components/<feature>/` (never in `src/app/`). Use a never-resolving DB mock to stay in the loading branch, the per-file Reanimated stub, and assert one `testID`. No layout / snapshot / visible-text assertions.
4. **For an algorithm / Zod schema**: co-locate the `.test.ts` next to the function; assert canonical values (`toBeCloseTo` for floats) and the throws.

## Maestro (deferred)

Not wired yet (no `.maestro/`). Before writing any flow: scaffold `.maestro/` + `config.yaml`, install the CLI (**2.6.0, needs Java 17** - see the runner table), and flag the new native-test dependency to the user. The iOS authoring quirks (`tapOn: "Back"` over `pressKey: Back`, `eraseText` before `inputText`, `accessible={false}` on list-row `Pressable`s, `extendedWaitUntil` instead of a removed `timeout`) are already captured in `docs/WIT/WIT Fitness/Stack Deviations.md` under "Maestro quirks" - follow those when the time comes.

## Running tests

```bash
# Everything:
pnpm test

# Just one file or name pattern:
pnpm test -- <path-or-name-pattern>

# Maestro (once scaffolded; requires installed CLI + booted iOS sim with the dev client):
# maestro test .maestro/
```

## Common failure modes

| Symptom | Cause | Fix |
|---|---|---|
| `SyntaxError: Cannot use import statement outside a module` from `node_modules/...` | A new RN/Expo dep ships ESM and isn't in `transformIgnorePatterns`. | Add the package to the allow list in `jest.config.js`. |
| `openDb() called inside Jest` / data layer touched without a mock | A test reached `src/data/db.ts` without mocking `@/data/db`. | Add `jest.mock('@/data/db', ...)`. |
| `Route "X" is missing required default export` / console-module error on device | A test file landed in `src/app/`. Expo Router's `require.context` treats it as a route. | Move the test to `src/components/<feature>/`. Test files must never live in `src/app/`. |
| `(0, _nativewind.styled) is not a function` / `cssInterop is not a function` in Jest | `nativewind` mock missing or stale. | Confirm `moduleNameMapper` maps `^nativewind$` to `__mocks__/nativewind.js` and that it exports `styled`. |
| `Cannot use import statement` from `react-native-worklets/...` during a screen smoke | Reanimated's upstream mock is broken at v4.x; without a per-file stub the import chain boots Worklets. | Add the per-file Reanimated stub (see Mock seams) and confirm `react-native-reanimated` is in the `transformIgnorePatterns` allow list. |
| RTL matcher missing (`toHaveTextContent` etc.) | RTL v13 auto-extends matchers globally; v12-style helper imports break. | Use the v13 API: `screen.getByText`, `expect(node).toBeOnTheScreen()`. Don't add `@testing-library/jest-native`. |

## Reference

- jest-expo: <https://docs.expo.dev/develop/unit-testing/>
- @testing-library/react-native v13: <https://callstack.github.io/react-native-testing-library/>
- Maestro: <https://maestro.mobile.dev/>
