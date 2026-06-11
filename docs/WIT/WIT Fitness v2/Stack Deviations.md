---
tags:
  - wit-fitness
  - stack
status: active
last_reviewed: 2026-06-05
aliases:
  - Stack Deviations
  - Deviations
---

# Stack Deviations

> [!info] Purpose
> The *why* and the *what to watch out for*. This file documents:
> - **Pinned versions** of every dependency that matters.
> - **Conventions we adopt** that extend or override framework/skill defaults.
> - **Gotchas**: bugs and surprises that cost real time on the sibling Gymlog project. Each is a landmine already stepped on; the fix is given so we don't step on it again.
>
> Decisions live in [[Decisions]]. This file is for context, not for "what was decided". Versions are pinned to Gymlog's SDK 56 set so every gotcha maps 1:1.

## Pinned versions

> Target stack: single Expo app, iOS-only (Web deferred). Pin exactly

| Dependency | Version | Notes |
|---|---|---|
| Node | 22 | `.nvmrc` in repo |
| Expo SDK | 56 | Core framework |
| Expo Router | 56 | Bundled with SDK 56 |
| React | 19.2.3 | Bundled with SDK 56 |
| React Native | 0.85.3 | Bundled with SDK 56 |
| TypeScript | ~6.0.3 | Ships with the SDK 56 template |
| react-native-reanimated | 4.3.1 | Required for NativeWind v5 + New Architecture |
| nativewind | 5.0.0-preview.4 | **NOT preview.2** — preview.2 + nightly react-native-css crashes Metro on SDK 56 |
| react-native-css | 3.0.7 | Stable peer of nativewind@5.0.0-preview.4 |
| tailwindcss | ^4 | CSS-first config (no JS `tailwind.config.js`) |
| @tailwindcss/postcss | ^4.3.0 | PostCSS plugin for Tailwind v4 |
| lightningcss | 1.30.1 | Pin in resolutions *only if* Metro/CSS compile errors surface; a mismatched transitive version can break NativeWind v5 |
| drizzle-orm | ^0.45.2 | Local-first DB over expo-sqlite |
| drizzle-kit | ^0.31.10 | Migration generator (needs a TTY, see Gotchas) |
| expo-sqlite | ~56.0.4 | **Object-oriented `File`/`Paths` API only**; legacy async fns throw |
| @tanstack/react-query | ^5.62.10 | Server/cache state |
| react-hook-form | ^7.54.2 | Forms |
| @hookform/resolvers | ^3.10.0 | Zod resolver for RHF |
| zod | ^3.24.1 | Schema validation + type source |
| babel-plugin-inline-import | ^3.0.0 | Inlines Drizzle `.sql` migrations into the JS bundle |
| class-variance-authority | ^0.7.1 | RNR component variants |
| @rn-primitives/* | ^1.4.0 | Primitives backing RNR (portal, select, tabs, dropdown-menu) |
| lucide-react-native | ^1.16.0 | Icons |
| clsx | ^2.1.1 | `cn()` input |
| tailwind-merge | ^3.6.0 | `cn()` output merger |
| react-native-svg | 15.15.4 | SVG rendering; native module (needs `expo run:ios`) |
| expo-audio | ~56.0.11 | Rest-timer cue; config plugin in `app.json`; native module |
| expo-keep-awake | ~56.0.3 | Keep screen on during a workout; native module |
| expo-image-picker | ~56.0.15 | Exercise media; config plugin adds iOS permissions; native module |
| expo-file-system | ~56.0.7 | Media storage; **object-oriented API** (`File`, `Paths`, `.copy()`, `.delete()`, `.exists`) |
| expo-video | ~56.1.2 | Exercise video; **boots native at module import** (needs Jest mock) |
| expo-haptics | (SDK 56) | Tactile feedback; always via `lib/haptics.ts` wrapper |
| @testing-library/react-native | 13 | Auto-extends Jest matchers; **do not add `@testing-library/jest-native`** |
| Maestro CLI | 2.6.0 | iOS E2E; **requires Java 17** (`export JAVA_HOME=$(/usr/libexec/java_home -v 17)`) |

## Conventions we adopt

> Extensions/overrides of defaults. Reason given only where it prevents a mistake. Each links its [[Decisions]] row.

| Area | Convention | Reason / link |
|---|---|---|
| UI library | React Native Reusables, copy-pasted under `src/components/ui/` | Own every component, no runtime UI dep ([[Decisions]] #8) |
| Dark mode | `@media (prefers-color-scheme: dark)` + `@theme inline` in `global.css` | Only form that produces reactive utilities on native ([[Decisions]] #7) |
| rem base | `withNativewind({ inlineRem: 16 })` in `metro.config.js` | RNR math assumes 16px; default 14 produces visibly-off spacing |
| Status colors | Semantic CSS-variable tokens (`--success`/`--warning`/`--info`/`--destructive`) used as `bg-X/15 border-X text-X` | One source, auto-flips in dark mode ([[Decisions]] #7) |
| Haptics | Always via `src/lib/haptics.ts`; never import `expo-haptics` in features | Single seam, no scattered `Platform.OS` guards ([[Decisions]] #12) |
| Navigation | Stack root + `(tabs)` route group | `router.push()` to a non-trigger route silently fails inside NativeTabs ([[Decisions]] #11) |
| Test seam | Mock the local Drizzle module (`src/data/db.ts`), not `expo-sqlite` | Mocking `expo-sqlite` drags Reanimated/Worklets/native into the Jest VM ([[Decisions]] #10) |
| Test runner | Jest (jest-expo) for the whole app; Maestro for iOS E2E | One runner in a single app; Vitest only if `domain` is later extracted to a package ([[Decisions]] #10) |

## Gotchas

> One bullet per surprise that cost time on Gymlog. Symptom → fix.

- **expo-sqlite SDK 56 API**: `.copyAsync()` / `.deleteAsync()` throw at runtime. Use only the object-oriented API: `new File(uri).copy(new File(Paths.document, name))`, `new File(uri).delete()`, `new File(uri).exists` (all sync).
- **expo-video boots native at import**: any Jest test that transitively imports a component using it crashes at module load. Add a per-file `jest.mock('expo-video', ...)`.
- **Jest `transformIgnorePatterns` under pnpm**: pnpm resolves every dep to its real path under `node_modules/.pnpm/<name>@<version>/...`, so the default jest-expo allowlist anchored on the first `node_modules/` ignores everything under `.pnpm` (including RN's own `@react-native/js-polyfills` preset) and fails every suite at setup. Anchor the negative-lookahead on `node_modules/.pnpm/` and match by package-name prefix.
- **react-native-css TextInput crash**: `TypeError: undefined is not a function (path.split)` when RN's `TextInput` gets a real style class (`text-center`, `text-3xl`, `font-semibold`, `min-w-[...]`). Variable classes like `text-foreground` don't crash. Fix: import the wrapped `TextInput` from `@/components/ui/text-input`, never from `react-native`. (Upstream react-native-css#288.)
- **NativeWind v5 styling API**: it's `styled` (module-level HOC, call once at module load, store the result, never in render). `cssInterop` does not exist in v5. Requires a Jest mock at `__mocks__/nativewind.js` exporting `styled = (c) => c`, wired via `moduleNameMapper`.
- **`flex-1` no-ops on shells**: it does not apply to `SafeAreaView` or a root `ScrollView` in v5-preview.4. Keep inline `style={{ flex: 1 }}` on shell containers; use `className` for backgrounds, padding, gap, typography.
- **Dark mode wiring**: `.dark:root` is dropped entirely from native output, and non-inline `@theme { --color-x: var(--x) }` bakes utilities to static light constants. Use `@media (prefers-color-scheme: dark) { :root { --color-x: ... } }` + `@theme inline` (the `inline` keyword is required). No `.dark` className wiring needed; app follows system scheme.
- **SQLite NOT NULL migration crash**: drizzle-kit emits `ALTER TABLE ... ADD COLUMN ... NOT NULL` with no DEFAULT when you use `.notNull()` without `.default()`. Passes fresh-install, typecheck, lint, Jest — then crashes on any device with existing rows. Always pair `.notNull()` with `.default(...)` or `.$defaultFn(...)`, and **read the generated SQL before committing any migration**.
- **drizzle-kit generate needs a TTY**: `Interactive prompts require a TTY terminal` in non-interactive shells. Wrap with `expect` to auto-press Enter, then verify the generated `.sql` (rename vs add+drop).
- **Drizzle `migrations.js` has no types**: `useMigrations` types as `any`. Hand-write a `migrations.d.ts` beside it.
- **`nativewind-env.d.ts` must be committed**: auto-generated by react-native-css; without it, TS errors on ambient `className`. Reference it in `tsconfig.json#include`.
- **Native modules need a rebuild**: adding expo-video / expo-keep-awake / react-native-svg etc. requires `expo run:ios`, not a JS hot reload — the native code won't link otherwise.
- **CocoaPods on this Mac**: the Homebrew formula is broken under Ruby 4.0 (`ffi` fails to compile). Install via user gem: `/opt/homebrew/opt/ruby@3.4/bin/gem install --user-install ffi cocoapods`, then run iOS builds with `pnpm exec expo run:ios`. Keep ≥5 GB free. Never delete `ios/build` (holds pod codegen); clear `~/Library/Developer/Xcode/DerivedData` instead.
- **Metro cache poisoning**: `Unexpected end of MessagePack data` after dependency swaps. Remove the metro-cache / metro-file-map temp dirs and re-run with `--clear`.
- **`tailwindcss-animate`**: a Tailwind v3 plugin; do not install. v4 ships native animation utilities; component animation uses Reanimated.
- **RNR `doctor` false positives**: it checks for v3 + NativeWind v4 patterns and flags ~7 non-issues against our v4 + v5-preview stack. Skip it; verify health with typecheck + lint.
- **Maestro quirks**: `pressKey: Back` does not pop an iOS Stack screen → use `tapOn: "Back"` (the header button). `inputText` appends → precede with `eraseText: N`. `hideKeyboard` fails on default RN `TextInput` → tap a static `Text` node to blur. `Pressable` hides its children from Maestro unless `accessible={false}` (add it on list-row Pressables). Maestro v2 removed `timeout` from `assertVisible` → use `extendedWaitUntil`.
- **TanStack Query and Set/Map**: structural sharing replaces `Set`/`Map` references every refetch, forcing re-renders. Set `structuralSharing: false` on any query returning a `Set` or `Map`.
- **Date/time on a UTC-day axis**: do all calendar math on UTC-day instants (`Date.UTC()` / `getUTC*()`). Bridge device-local dates onto the axis with a `localDayAsUtc()` helper, and never re-apply local getters to an already-normalized instant (double-conversion bug). Use `Intl` only for month/weekday labels, with `timeZone: 'UTC'` and a fixed day-month order (locale default reorders to month-first).
- **`rtk` masks git status**: the git wrapper returns `ok ✓` instead of the file list, so a dirty tree looks clean. For any real status check use `git --no-pager status --porcelain=v1 | cat` or `rtk proxy git status`.
