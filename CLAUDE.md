# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

WIT Fitness is a single **Expo SDK 56, iOS-only** app (Web/Android deferred). Use the versioned docs at https://docs.expo.dev/versions/v56.0.0/; SDK 56 changed many APIs. Do not add Android/Web code paths.

## Commands

- `pnpm typecheck` / `pnpm lint` / `pnpm test`. Single test: `pnpm test -- <path-or-name-pattern>`.
- Lint note: skip RNR's `doctor`, it false-positives against the v4 + v5 stack.
  Adding any native module needs this rebuild, not a JS reload.

## Authoritative references

- **`docs/WIT/WIT Fitness/Stack Deviations.md`**: pinned versions and the gotchas already paid for (expo-sqlite OO API, NativeWind v5 styling, dark-mode tokens, NOT NULL migrations, TextInput crash, lightningcss pin, native-module Jest mocks).
- **`docs/WIT/WIT Fitness/Scaffold Guide.md`**: how the plumbing was stood up and why each piece exists.

## Architecture

File-based routing under `src/app/` (Expo Router); `@/*` maps to `src/*`.

- **Provider stack** (`src/app/_layout.tsx`): `GestureHandlerRootView` → `QueryClientProvider` → `ThemeProvider` → `Stack` + one root `<PortalHost />`. Navigation is a **Stack root + `(tabs)` group**: `router.push()` to a non-tab route (e.g. `detail`) silently fails inside NativeTabs unless that route is a root `Stack.Screen`.
- **Migration gate** (`src/app/(tabs)/_layout.tsx`): `useMigrations(db, migrations)` is called from exactly this one place and blocks the tabs until `success`. Migrations in `src/db/migrations/` are generated; the `.sql` files inline into the bundle via `babel-plugin-inline-import`.
- **Data layer**: `src/data/db.ts` exports the Drizzle instance and is the **Jest mock seam** (`jest.config.js` maps `@/data/db` → `__mocks__/db.ts`); never mock `expo-sqlite` directly. Cache/server state goes through the single `QueryClient` in `src/data/query-client.ts`.
- **Styling**: NativeWind v5 + Tailwind v4, no JS `tailwind.config.js`. Tokens are CSS variables in `src/global.css` (dark mode via `@media (prefers-color-scheme: dark)` + `@theme inline`); `src/lib/theme.ts` mirrors them at runtime for color-prop APIs (NativeTabs, navigation theme).
- **UI**: React Native Reusables are copied into `src/components/ui/` (owned, no runtime UI dep), styled with `className`.

## Conventions

- **Add native deps per milestone, not upfront**: each forces an `expo run:ios` rebuild. The scaffold omits feature deps (forms, media, video, audio, haptics) by design; add them with the feature, at the Stack Deviations versions.
- **Never put test files under `src/app/`**: Expo Router treats every file there as a route. Co-locate tests beside `src/components/` / `src/data/`.
