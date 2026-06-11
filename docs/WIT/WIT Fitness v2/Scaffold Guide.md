---
tags:
  - wit-fitness
  - stack
  - scaffold
status: active
last_reviewed: 2026-06-04
aliases:
  - Scaffold Guide
  - Setup
---

# Scaffold Guide

> [!info] Purpose
> Ordered, runnable steps to stand up the WIT Fitness iOS app: **single Expo app, iOS-only, SDK 56**. Versions are in [[Stack Deviations]]; the rationale is in [[Decisions]]. This guide assumes you run commands from the repo root. Read [[Stack Deviations]] gotchas alongside each step — they are not repeated here in full.

> [!warning] Scope: scaffold only
> This guide stands up the **plumbing** and proves it works end to end (providers mount, NativeWind renders, migrations run, navigation works). It builds **placeholder screens only** — no features. Browsing/adding exercises, logging sessions, history, etc. (the [[Project Brief]] milestones) come later, each with its own routes, schema tables, hooks, and domain logic.

## Target `src/` layout (scaffold)

```
src/
  app/                       # Expo Router routes (kebab-case files)
    _layout.tsx              # Stack root: providers + <PortalHost />
    (tabs)/
      _layout.tsx            # Gate: block on useMigrations, then NativeTabs
      index.tsx              # Home — placeholder screen
      history.tsx            # placeholder tab (proves a 2nd NativeTabs trigger)
    detail.tsx               # placeholder pushed screen (proves router.push to a non-tab route)
  components/
    ui/                      # RNR primitives, copied in as needed
  data/
    db.ts                    # Drizzle instance (THIS is the Jest mock seam)
    query-client.ts          # TanStack QueryClient singleton
  db/
    schema.ts                # ONE placeholder table — just enough to prove migrations
    migrations/              # generated .sql + migrations.js + migrations.d.ts
  lib/
    utils.ts                 # cn()
    theme.ts                 # THEME + NAV_THEME runtime mirror of tokens
  global.css                 # Tailwind v4 + token definitions
  nativewind-env.d.ts        # Auto-generated, MUST commit
```

> Added later, per milestone (not now): feature routes (`exercise/*`, `training*`), `data/seed.ts`, `data/hooks/`, `domain/`, feature components, `lib/haptics.ts`.

## 1. Prerequisites

- **Node 22** — add `.nvmrc` with `22`.
- **pnpm** via Corepack: `corepack enable && corepack prepare pnpm@9.15.4 --activate`.
  - **Gotcha (cost real time):** a `packageManager` field in any *parent* `package.json` (e.g. `~/package.json` set to `yarn@...`) makes every `pnpm` command in this repo abort with `This project is configured to use yarn`. pnpm walks up the tree and obeys the nearest field. Fix: add `"packageManager": "pnpm@9.15.4"` to *this* project's `package.json` as the very first thing after `create-expo-app` runs (the template's `package.json` has no such field). To run pnpm *before* that field exists (the scaffold step itself), prefix with `npm_config_package_manager_strict=false`.
- **Xcode** + iOS simulator.
- **CocoaPods** (Homebrew formula is broken on this Mac under Ruby 4.0):
  ```bash
  /opt/homebrew/opt/ruby@3.4/bin/gem install --user-install ffi cocoapods
  ```
  iOS builds then run with: `pnpm exec expo run:ios`.
- **Disk**: keep ≥5 GB free before any native build. Never delete `ios/build`.

## 2. Create the app

```bash
echo Y | pnpm dlx create-expo-app . --template default
```

The default template is Expo SDK 56 (Expo Router 56, RN 0.85.3, React 19.2.3). The `echo Y` answers the interactive git-init prompt, which otherwise hangs inside an existing repo.

> [!warning] Three things bite here, in order:
> 1. **Non-empty dir conflict.** `create-expo-app .` aborts (`has files that might be overwritten`) if the dir contains anything outside its allowlist (`.git`, `docs`, `LICENSE`, `README` are fine; **`.claude/` and `.nvmrc` are not**). Move those two aside before running and restore them after. The template then **recreates** `.claude/settings.json` (enabling the Expo plugin) and adds `CLAUDE.md` + `AGENTS.md`, so merge, don't clobber: keep the template's `enabledPlugins` and re-add your own `settings.local.json` / `skills/` / `worktree` keys.
> 2. **Bundled install fails** from the same parent-`packageManager` issue above ("Something went wrong installing JavaScript dependencies"). It is non-fatal; the app still scaffolds. Add the `packageManager` field, then run `pnpm install` yourself.
> 3. **The default template is NOT a blank app.** It ships a full example (themed components, an `explore` tab, animated splash, `hooks/`, `constants/`). The target `src/` layout above means **deleting all of it** (`rm -rf src/components src/constants src/hooks` and the example `app/*` + `global.css`), then building the structure fresh. Do **not** use `npm run reset-project` (it produces a different blank layout, not ours).

## 3. Configure `app.json`

Set **before any prebuild** (later edits need `expo prebuild --clean`):
- `expo.slug`: `wit-fitness`
- `expo.ios.bundleIdentifier`: `com.mkaczkowski.witfitness` *(confirm before first build)*

> Config plugins and iOS permission strings (`expo-audio`, `expo-image-picker`, camera/photo library) are added when those feature modules land, not in the scaffold.

## 4. Install dependencies

Use the pinned versions from [[Stack Deviations]]. Install only what the scaffold needs to prove the stack; add feature deps per milestone.

```bash
# Data layer (proves migrations + query provider)
pnpm add @tanstack/react-query drizzle-orm expo-sqlite
pnpm add -D drizzle-kit babel-plugin-inline-import

# Styling
pnpm add nativewind@5.0.0-preview.4 react-native-css@3.0.7 tailwindcss@^4 @tailwindcss/postcss

# UI support (cn() + tab icons; lucide pulls react-native-svg; portal backs <PortalHost />)
pnpm add class-variance-authority clsx tailwind-merge lucide-react-native react-native-svg @rn-primitives/portal

# Root-view gesture context (expo-router, reanimated, safe-area-context ship with the template)
pnpm add react-native-gesture-handler

# Testing
pnpm add -D @testing-library/react-native
```

Do **not** install `tailwindcss-animate` (v3-only).

> [!warning] Pin `lightningcss@1.30.1` **proactively**, do not wait for the error.
> `react-native-css@3.0.7` declares `lightningcss: >=1.27.0` as a peer, so pnpm auto-installs the latest (1.32.0), which crashes the Metro CSS transform at first bundle: `failed to deserialize; expected an object-like struct named Specifier, found ()`. The native build *succeeds* and the app installs; it only fails when Metro bundles, so it is easy to miss until launch. **The `pnpm.overrides` entry alone does not fix it**: pnpm keeps the auto-installed peer at 1.32.0. The working fix is both of: (a) `"pnpm": { "overrides": { "lightningcss": "1.30.1" } }`, and (b) add `lightningcss@1.30.1` as a direct `devDependency` so the peer resolves to it. Then reinstall, **clear the Metro cache** (`rm -rf $TMPDIR/metro-*`), and re-bundle. Confirm with `pnpm why lightningcss` showing zero `1.32.0` refs.

> Deferred until the matching feature lands (each is a native module that forces an `expo run:ios` rebuild, so add them with the feature that uses them): `react-hook-form` + `@hookform/resolvers` + `zod` (forms), `expo-image-picker` + `expo-file-system` (media), `expo-video` (playback), `expo-audio` (rest cue), `expo-keep-awake` (training), `expo-haptics`, and the other `@rn-primitives/*` (select/tabs/dropdown-menu).

## 5. NativeWind + Tailwind v4

- `metro.config.js`: wrap with `withNativewind(config, { input: './src/global.css', inlineRem: 16, typescriptEnvPath: 'src/nativewind-env.d.ts' })`. The `inlineRem: 16` is required (RNR math assumes 16px). Pass `typescriptEnvPath` explicitly: without it the generator writes `nativewind-env.d.ts` at the repo root (and auto-edits `tsconfig.json#include`), not under `src/` where our layout wants it.
- **No babel preset for styling.** NativeWind v5 is purely Metro-driven: `withNativewind` enables `globalClassNamePolyfill` (so `className` works on raw RN components) and emits the env file. There is no `nativewind/babel` step to add; `babel.config.js` only needs `babel-plugin-inline-import` (step 6). Do not chase a missing babel preset.
- `postcss.config.mjs`: enable `@tailwindcss/postcss`.
- `src/global.css`: `@import "tailwindcss";` then define tokens. **Dark mode must use** `@media (prefers-color-scheme: dark) { :root { ... } }` plus `@theme inline` (the `inline` keyword is mandatory — see [[Stack Deviations]]).
- Commit the generated `src/nativewind-env.d.ts` and reference it in `tsconfig.json#include`.
- Add `__mocks__/nativewind.js` exporting `styled = (c) => c` for Jest.

## 6. Drizzle + expo-sqlite

- `src/db/schema.ts`: **one placeholder table** (e.g. `appMeta` with `id` + a `createdAt`), just enough to generate a real migration and prove the pipeline. Feature tables (`exercises`, `sessions`, `sets`) arrive with their milestones. Always pair `.notNull()` with `.default()` / `.$defaultFn()` (see the NOT NULL migration gotcha).
- `src/data/db.ts`: open the database and export the Drizzle instance (this module is the **Jest mock seam**, not `expo-sqlite`).
- `drizzle.config.ts`: point at `src/db/schema.ts` and `src/db/migrations/`. Keep it **outside** `tsconfig.include` (tsc complains otherwise; Drizzle handles it).
- `babel.config.js`: add `babel-plugin-inline-import` for `['.sql']` so migrations inline into the bundle.
- Generate the initial migration non-interactively (drizzle-kit needs a TTY):
  ```bash
  /usr/bin/expect -c '
    set timeout 30
    spawn pnpm drizzle-kit generate --name=initial
    expect { -re {(?i)created or renamed} { send "\r"; exp_continue } eof }
  '
  ```
  **Read the generated `.sql` before committing.**
- Hand-write `src/db/migrations/migrations.d.ts` (the generated `migrations.js` has no types).
- Call `useMigrations(db, migrations)` from exactly one place: `src/app/(tabs)/_layout.tsx`. The scaffold gate just blocks rendering until `success` (the first-run onboarding render-switch lands with that feature, [[Decisions]] #11).

## 7. React Native Reusables

- Initialize RNR and copy **only what the placeholder screens use** (e.g. `text`, `button`) into `src/components/ui/`. Copy the rest per feature later. **Ignore RNR's `tailwind.config.js` / `@tailwind` snippets** — they target v3; utilities resolve through `global.css` + `@theme inline`.
- `src/lib/utils.ts`: `cn()` = `twMerge(clsx(...))`.
- Mount `<PortalHost />` once in `src/app/_layout.tsx` (for Dialog/DropdownMenu/Tooltip).
- `src/lib/theme.ts`: export `THEME` + `NAV_THEME` runtime mirrors of the CSS tokens for APIs that take color props (NativeTabs, ThemeProvider).
- When you first add a text input (a feature step, not the scaffold), wrap RN `TextInput` once in `src/components/ui/text-input.tsx` and import that everywhere (raw `react-native` `TextInput` crashes on style classes — see [[Stack Deviations]]).

## 8. Navigation skeleton

- `src/app/_layout.tsx`: Stack root wrapping `GestureHandlerRootView` + `QueryClientProvider` + `ThemeProvider` + `<PortalHost />`. Register `(tabs)` and `detail` as `Stack.Screen`s.
- `src/app/(tabs)/_layout.tsx`: block on `useMigrations`, then render NativeTabs with two placeholder triggers (`index` → Home, `history`). A route is only reachable if it has a tab trigger. For icons, use SF Symbols via `<NativeTabs.Trigger.Icon sf={{ default: 'house', selected: 'house.fill' }} />` (iOS-only): no PNG assets and no lucide needed for the tab bar. Surface a non-null `useMigrations` `error` by throwing it (do not swallow).
- Placeholder screens render a single styled heading (proves NativeWind), nothing more. Put a button on Home that calls `router.push('/detail')` so the **Stack-root + tabs-group** push path is exercised (the NativeTabs gotcha in [[Stack Deviations]]). `detail.tsx` is a `Stack.Screen` at the root, not a tab.

## 9. Testing setup

Wire the config now so feature tests can run later; do not write feature tests during scaffolding.
- **Pin Jest to v29.** `jest-expo@56` is built on the Jest 29 toolchain (`@jest/globals@29`, `jest-watch-typeahead@2` which peer-caps at `<=29`). A bare `pnpm add -D jest` pulls Jest 30 and mismatches. Install `jest@^29`, `@types/jest@^29`, `jest-expo`. (`@testing-library/react-native@13` pulls `react-test-renderer@19.2.7`; its `react@^19.2.7` peer warning against the SDK's `19.2.3` is harmless.)
- `jest.config.js`: `preset: 'jest-expo'`; `transformIgnorePatterns` allowlisting ESM native deps (e.g. `@react-native-community`, `expo-modules-core`, plus `react-native-css`, `nativewind`, `drizzle-orm`, `@rn-primitives/.*`); `moduleNameMapper` wiring `__mocks__/nativewind.js` and the `src/data/db.ts` mock (order the `^@/data/db$` entry **before** the generic `^@/(.*)$` alias, first match wins).
- **Never put test files under `src/app/`** — Expo Router treats every file there as a route. Co-locate tests beside `src/components/` / `src/data/` instead.
- Pure helpers run under the same Jest setup. (Add Vitest only if `domain` is later extracted into its own package.)
- When feature modules arrive, mock native ones per-file as [[Stack Deviations]] notes (e.g. `expo-video` boots native at import).

## 10. Verify

```bash
pnpm typecheck
pnpm lint
pnpm exec expo run:ios
```

> [!warning] `pnpm typecheck` fails *before the first native run* on two generated/absent things, handle both up front:
> - **`import '@/global.css'` → TS2882.** The `*.css` ambient declaration lives in `expo/types`, loaded via `expo-env.d.ts` (`/// <reference types="expo/types" />`), which Expo only generates on `expo start`/prebuild and which is **git-ignored**. Hand-create `expo-env.d.ts` with that one reference line so tsc passes before you ever run the app.
> - **`Theme` is not exported from `expo-router`.** For `lib/theme.ts`'s `NAV_THEME`, derive the type with `type NavTheme = typeof DefaultTheme` instead of importing a `Theme` type. (`DefaultTheme` / `DarkTheme` / `ThemeProvider` *are* exported.)
>
> Add `"typecheck": "tsc --noEmit"` to `scripts` (the template ships only `lint`). Set `tsconfig#exclude` to `["node_modules", "drizzle.config.ts"]` so tsc skips the drizzle config.

Smoke on the simulator — the scaffold is proven when all of these hold, with no feature built:
- App boots past the migration gate (loading → tabs), confirming Drizzle migrations ran.
- Both placeholder tabs render styled headings (confirms providers + NativeWind), and switching between them works.
- The Home button pushes to `/detail` and back (confirms the Stack-root + tabs-group navigation).

Skip the RNR `doctor` (false positives against v4 + v5).
