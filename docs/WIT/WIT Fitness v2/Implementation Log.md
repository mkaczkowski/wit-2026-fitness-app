---
tags:
  - wit-fitness
  - implementation
status: active
last_reviewed: 2026-06-05
aliases:
  - Implementation Log
  - Phase Log
---

# Implementation Log

> [!info] Purpose
> Per-milestone record of what was actually built, surprises hit, and patterns chosen during execution. The plan lives in [[Project Brief]]; the source code is the ground truth.
> Newest entry at the top. Use one section per milestone (M1, M2, M3).

<!-- Entry template (copy for each milestone):

## M1: Exercise list + details (YYYY-MM-DD) status, commit `xxxxxxx`

### Deliverable
One paragraph: what shipped and the user story it serves.

### Files
New: ...
Modified: ...

### Verification
Typecheck/tests/lint state, plus what was checked by hand (sim, web).

### Patterns adopted
- Notable conventions or decisions made during execution (link [[Decisions]] if formalized).

-->

## M4.5: Extract shared exercise form fields (create + edit) (2026-06-05) shipped, branch `task/m4-5-shared-exercise-fields`

### Deliverable
Pure refactor raised by the M4.4 review. The Name / Category / Type `Controller`
blocks (~90 lines) were duplicated verbatim between the create form
(`src/app/new-exercise.tsx`, M4.1) and the edit form (`src/app/edit-exercise.tsx`,
M4.4). They are now a single `<ExerciseBaseFields control={control} />` component
rendered by both screens; the edit screen still appends its own Instructions
`Controller`. Also lifted the duplicated route-id guard (`Number(id)` +
`Number.isFinite`) shared by `detail.tsx` and `edit-exercise.tsx` into
`parseRouteId`. No user-facing behaviour change. Stacked on `task/m2-3a-picker-search`.

### Files
New:
- `src/components/exercise-base-fields.tsx` , `ExerciseBaseFields<T extends ExerciseFormValues>`,
  generic over the form values so the edit form (`ExerciseEditValues`, which adds
  `instructions`) can reuse it with its own `Control`. Field names are asserted
  `as Path<T>` and `field.value as string`; sound because the constraint
  guarantees the base fields exist on every `T`.
- `src/lib/route-params.ts` , `parseRouteId(value)`: string route param → finite
  number, or `undefined` when absent / empty / non-numeric.
- `src/lib/route-params.test.ts` , covers numeric, undefined, non-numeric (NaN),
  and empty-string (treated as absent) cases.
Modified:
- `src/app/new-exercise.tsx`, `src/app/edit-exercise.tsx` , render
  `<ExerciseBaseFields control={control} />`; dropped the now-unused `Controller`,
  `View`, `EXERCISE_CATEGORIES`, and `TextInput` imports where applicable.
- `src/app/edit-exercise.tsx`, `src/app/detail.tsx` , use `parseRouteId(id)`.

### Verification
`pnpm typecheck` clean, `pnpm lint` clean, `pnpm test` 18/18 green (added 4
`parseRouteId` cases). Refactor verified faithful by both feature reviewers
(field names, placeholders, validation, value binding unchanged).

### Patterns adopted
- Shared RHF field group via a generic `<T extends BaseValues>` component typed
  against the base Zod schema, with `Path<T>` name assertions , the standard way
  to share fields across forms whose value shapes differ (edit = create + extra
  fields) without widening the form types.
- `parseRouteId` as the one place to coerce a string route param to an exercise
  id; empty string is treated as absent (hardened beyond the pre-refactor guard,
  which passed `Number('') === 0` through).

### Deviations from plan
Beyond the planned `ExerciseBaseFields` extraction, also did the "consider" item
in the ticket notes: lifted the route-id guard into `parseRouteId` (used by
`detail.tsx` and `edit-exercise.tsx`). The shared helper additionally guards the
empty-string case (returns `undefined` instead of `0`), which both reviewers
flagged; this is a safe hardening, not a behaviour change in practice (Expo Router
never delivers an empty id).

### Notes for dependent tickets
- Shared create/edit base fields now live in `src/components/exercise-base-fields.tsx`
  (`ExerciseBaseFields`). Add new shared form fields there, not in the screens.
- Coerce numeric route params with `parseRouteId` from `src/lib/route-params.ts`.

## M2.3a: Search in the active-session exercise picker (2026-06-05) shipped, branch `task/m2-3a-picker-search`

### Deliverable
US-2 follow-up. The active-session exercise picker (`src/app/exercise-picker.tsx`,
M2.3) listed the Cardio/Gym catalog with multi-select but had no way to filter it.
This ticket adds a search box at the top of the picker that filters rows by name
as the user types, mirroring the M1.2 exercise-list search. Cardio/Gym grouping,
multi-select, and the Added/disabled state are unchanged. Stacked on the M4.x
exercise stack (base `task/m4-3-add-exercise-entry`).

### Files
Modified:
- `src/app/exercise-picker.tsx` , added a `query` state + the wrapped
  `@/components/ui/text-input` search field; the `sections` memo now filters the
  catalog by `name.toLowerCase().includes(...)` before grouping. Added a
  query-aware no-results empty state (matches M1.4 copy). Also added the
  `if (error) throw error` guard on `useExercises()` that M2.3 omitted, so a
  catalog read failure surfaces instead of looking like an empty picker.

### Verification
`pnpm typecheck` clean, `pnpm lint` clean, `pnpm test` 14/14 green. No new tests:
the filter is the same UI-level `name.includes` pass-through already shipped (and
not unit-tested) in `(tabs)/exercises.tsx`; no data hook, schema, or non-trivial
algorithm added, so it is below the testing-policy bar. Pure JS/RN change, no
native module or migration, so no `expo run:ios` rebuild. Dark-mode rendering of
the search field left for human review. Reviewer (feature-reviewer-logic) raised
one High (missing `useExercises` error propagation), fixed; Medium premise did not
apply (added exercises stay visible as disabled rows, so the no-search empty state
only fires on a genuinely empty catalog).

### Patterns adopted
- The picker now mirrors the exercise-list search verbatim (same `TextInput`
  props: `autoCapitalize="none"`, `autoCorrect={false}`, `returnKeyType="search"`,
  `clearButtonMode="while-editing"`, `border-transparent bg-muted`).
- Multi-select selection is keyed by exercise id in a `Set<number>` and is never
  cleared on query change, so a checked exercise filtered out of view stays
  selected (and re-appears checked) when the query clears , the Add count is
  unaffected by filtering.

### Deviations from plan
The ticket said to "reuse M1.2's catalog list UI" as a component. M1.2 never
extracted a shared list/search component (the search is inline in
`(tabs)/exercises.tsx`), so there was nothing to import; the search pattern is
mirrored inline in the picker instead. A shared extraction was not in scope for
this Small ticket.

### Notes for dependent tickets
No new exports, routes, or contracts. `src/app/exercise-picker.tsx` keeps the same
public surface (a root `Stack.Screen` route, no props). A future ticket could
extract the shared `TextInput` search header used by both the picker and the
exercise list if a third consumer appears.

## M4.3: Add-exercise entry point from list (2026-06-05) shipped, branch `task/m4-3-add-exercise-entry`

### Deliverable
US-1 wiring. The exercise list (`(tabs)/exercises.tsx`) had no way to reach the
M4.1 create form; this ticket adds the visible entry point. A circular `+` button
now sits in the in-content header row, to the right of the "Exercises" title, and
pushes the `/new-exercise` modal route on tap. Pure-UI/navigation change; no
data-layer, no new route (the route already existed from M4.1). Stacked on the
M4.x exercise stack.

### Files
Modified:
- `src/app/(tabs)/exercises.tsx` , wrapped the title in a `flex-row
  items-center justify-between` so a 36×36 (`h-9 w-9`) circular `Pressable`
  (`+` glyph, `border-border`/`bg-card` for dark mode, `accessibilityLabel="Add
  exercise"`) sits beside it. `onPress` calls `router.push('/new-exercise')`.
  The button renders above the loading/empty/list conditional so it is always
  available, even while the catalog is loading or empty.

### Verification
`pnpm typecheck` clean, `pnpm lint` clean, `pnpm test` 14/14 green (no new tests:
a navigation pass-through button is below the testing-policy bar; no logic, schema,
or data hook added). Pure JS/RN change, no native module, no migration, so no
`expo run:ios` rebuild. Not exercised on a simulator this round; dark-mode
rendering of the button left for human review. Reviewer (feature-reviewer-logic)
found no Critical/High/Medium.

### Patterns adopted
- The exercises tab uses an in-content header (tabs run `headerShown: false`), so
  screen-level actions go in the title `flex-row`, not a navigation `headerRight`.
- Pushing a root `Stack.Screen` (`/new-exercise`, `presentation: 'modal'`) from
  inside the tabs is the same pattern already proven by the `/detail` row push.

### Deviations from plan
None. The ticket left FAB-vs-header `+` open; chose the header `+` per the
wireframe. Route name is `/new-exercise` (M4.1's actual file), not a generic
"create-exercise form" path.

### Notes for dependent tickets
- The entry point is `router.push('/new-exercise')` from `(tabs)/exercises.tsx`.
  No exported API changed; nothing new for downstream tickets to import.

## M3.3: History empty state (2026-06-05) shipped, branch `task/m3-3-history-empty-state`

### Deliverable
US-3 polish. The history list screen (`(tabs)/history.tsx`) previously showed a bare
"No completed workouts yet." line when no session had been saved. This ticket replaces
it with a polished two-line `EmptyState` ("No workouts yet" + "Finish a workout and
it'll show up here.") that mirrors the M1.4 exercises `EmptyState` shape. It clears
itself once a session is saved (`sections.length` becomes non-zero and the grouped list
renders). Pure-UI change on the history tab; no new route, no data-layer change. Stacked
on M3.1 (the history list + completed-sessions query).

### Files
Modified:
- `src/app/(tabs)/history.tsx` , added a module-level `EmptyState()` (title +
  muted hint, themed via `text-foreground` / `text-muted-foreground` for dark mode),
  rendered in the `sections.length === 0` branch in place of the inline placeholder.
  Widened the loading guard from `isLoading` to `isLoading || sessions === undefined`
  so the empty state can never flash before the completed-sessions read resolves
  (same guard M1.4 adopted on the exercises screen).

### Verification
`pnpm typecheck` clean, `pnpm lint` clean, `pnpm test` 14/14 green (no new tests: a
pure-UI string/layout marker is below the testing-policy bar; the list/grouping logic
it keys off is unchanged from M3.1). Pure JS/RN change, no native module, no migration,
so no `expo run:ios` rebuild and no typed-route regeneration (no new route). Not
exercised on a simulator this round (pure copy/layout); the dark-mode rendering of the
two-line empty state is left for human review. Reviewer (feature-reviewer-logic) found
no Critical/High/Medium; two Low cosmetic notes (loading-guard redundancy, title token
vs. the catalog-empty branch) were left as-is, both intentional parity choices with the
M1.4 no-results shape.

### Patterns adopted
- A list empty state is a small module-level `EmptyState` rendered in the
  `sections.length === 0` branch, with muted tokens and a flash-proof loading guard
  (`isLoading || data === undefined`). This is the third list to use the shape (M1.2
  list, M1.4 no-results, now M3.3 history); reuse it for any future list empty state.

### Deviations from plan
- None. The AC is met as written. M3.1 left the empty-state polish to M3.3 by design
  (its note flagged the `sections.length === 0` placeholder branch as M3.3's target);
  this replaces it. History has no search query, so the state is single-case (unlike
  M1.4's query-aware no-results) , just "no sessions yet".

### Notes for dependent tickets
- The history empty state lives in `EmptyState` in `src/app/(tabs)/history.tsx`; it is
  local to that screen (not shared). No downstream ticket depends on M3.3.

## M1.4: Search empty / no-results state (2026-06-05) shipped, branch `task/m1-4-search-empty-state`

### Deliverable
US-1 polish. The exercise list screen (`(tabs)/exercises.tsx`) previously showed one
generic "No exercises match your search." line whenever the filtered set was empty,
covering both "search matched nothing" and the (defensive) "catalog is empty" cases
with the same copy. This ticket splits them: a non-empty search that matches nothing
now renders a query-aware no-results state ("No matching exercises" + `Nothing matches
"<query>".`), while an empty catalog with no query reads "No exercises yet.". The state
clears automatically when the filter matches rows again (the existing
`sections.length === 0` branch re-renders the list). Pure-UI change on the list route;
no new route, no data-layer change. Stacked on M1.2 (the list screen + filter).

### Files
Modified:
- `src/app/(tabs)/exercises.tsx` , added a module-level `EmptyState({ query })` that
  branches on `query.trim()` (empty -> catalog-empty copy; non-empty -> query-aware
  no-results copy), replacing the inline generic placeholder in the
  `sections.length === 0` branch. Widened the loading guard to
  `isLoading || exercises === undefined` so the empty state can never flash before the
  catalog read resolves. Tokens (`text-foreground` / `text-muted-foreground`) keep it
  legible in dark mode.

### Verification
`pnpm typecheck` clean, `pnpm lint` clean, `pnpm test` 14/14 green (no new tests: a
pure-UI string/layout marker is below the testing-policy bar; the filter logic it keys
off, the `useMemo` over `useExercises()`, is unchanged from M1.2). Pure JS/RN change,
no native module, no migration, so no `expo run:ios` rebuild and no typed-route
regeneration (no new route). Not exercised on a simulator this round (pure copy/layout);
the dark-mode rendering of the two-line no-results state is left for human review.
Reviewer (feature-reviewer-logic) found no Critical/High; its one Medium (a possible
"No exercises yet." flash if `exercises` is `undefined` while `isLoading` is false, not
reachable for this always-enabled `staleTime: Infinity` query) was closed by widening
the loading guard rather than filed as a ticket; two Low cosmetic notes (pass a
pre-trimmed value; quote style) were left as-is.

### Patterns adopted
- An empty list body distinguishes "no match for the current query" from "nothing to
  show at all" by branching on the trimmed query string, and gives the no-results case
  copy that echoes the query. Reuse this shape (a small `EmptyState` keyed on the
  filter state) for the other list empty states (e.g. M3.3 history).

### Deviations from plan
- None. The AC is met as written. The screen already rendered a minimal placeholder
  (M1.2 left the polish to M1.4 by design); this replaces it with the distinguished,
  query-aware copy.

### Notes for dependent tickets
- The list empty state lives in `EmptyState` in `src/app/(tabs)/exercises.tsx`; it is
  local to that screen (not shared). M2.3a (picker search) should render its own empty
  state if it adds a search field; it can mirror this `EmptyState` shape.

## M4.4: Edit exercise (reuse create form) (2026-06-05) shipped, branch `task/m4-4-edit-exercise`

### Deliverable
US-5 edit exercise. The exercise detail screen now has an `Edit` header button that
opens a modal sheet (`/edit-exercise`) pre-filled with the exercise's name, category,
type, and instructions. The form reuses M4.1's shared Zod schema (extended with an
`instructions` field) via `react-hook-form` + `zodResolver` in `onChange` mode; `Save`
is disabled until the schema passes and while a submit is in flight. On submit it
persists via `updateExercise` and invalidates the catalog query, so both the list and
the detail screen (which both read the one cached `['exercises']` query) reflect the
change. Stacked on M4.1 (create form/schema) + M1.3 (detail screen).

### Files
New:
- `src/app/edit-exercise.tsx` , the edit modal screen (a `presentation: 'modal'` root
  `Stack.Screen`). Reads the `id` param, loads via `useExercise(id)`, and uses RHF's
  `values` prop for async prefill (resets the form once the row resolves from cache)
  plus a `trigger()` on load so the pre-filled valid form enables `Save` immediately.
  States: loading, not-found, form. One `Stack.Screen` carries title + Cancel + Save.
- `src/data/update-exercise.test.ts` , `updateExercise` trims/writes name+category+
  type+instructions, leaves `isCustom` out of the update payload, rejects invalid input
  before the DB, throws when no row matches. Per-file `jest.mock('@/data/db', ...)`
  recording `.update().set()` and returning a synthetic `.returning()` row.

Modified:
- `src/lib/exercise-schema.ts` , added `exerciseEditSchema = exerciseFormSchema.extend(
  { instructions })` (trimmed, ≤1000) + `ExerciseEditValues`. The base create schema is
  untouched (M4.1's schema/mutation/tests unaffected).
- `src/data/exercises.ts` , added `updateExercise(id, input)`: re-validates through
  `exerciseEditSchema.parse` at the data boundary, `db.update(...).set(...).where(eq(
  exercises.id, id)).returning()`, throws if no row. `isCustom` deliberately not in the
  `set` (an edit never reclassifies seeded vs. custom).
- `src/app/detail.tsx` , added an `Edit` header button (shown only once the exercise is
  loaded) routing to `/edit-exercise` with the `id` param.
- `src/app/_layout.tsx` , registered the `edit-exercise` root `Stack.Screen` as a modal.
- `src/lib/exercise-schema.test.ts` , added `exerciseEditSchema` tests (trims
  instructions, allows empty, rejects >1000 chars).

### Verification
`pnpm typecheck` clean, `pnpm lint` clean, `pnpm test` 14/14 green (added 6: 3
`updateExercise` data-boundary + 3 `exerciseEditSchema`). Pure JS/RN change, no native
module, no migration, so no `expo run:ios` rebuild. The new `/edit-exercise` route is
reached by `router.push`, so typed routes (`.expo/types/router.d.ts`, generated) were
regenerated by briefly booting Metro so the literal typechecks. Not exercised on a
simulator this round (the M4.3 entry point that surfaces a custom exercise to edit is
not wired yet; any exercise is still editable via the detail screen's new button). The
modal's dark-mode rendering and the multiline instructions field are left for human
review. Reviewers (feature-reviewer-logic + -quality) findings triaged: **fixed** the
`mode: 'onChange'` no-validate-on-mount bug (pre-filled valid form would render with
`Save` disabled) via RHF `values` + a `trigger()` on load, and **fixed** the fragile
split parent/child `Stack.Screen` by collapsing to a single component with one
`Stack.Screen`; trimmed a what-comment on the detail button. **Declined**: surfacing an
onSubmit error in the UI (kept parity with M4.1's create form , errors propagate, are
not swallowed); `?? ''` null guards on `type`/`instructions` (columns are NOT NULL
DEFAULT '', inferred `string`); memoizing the inline `headerRight` (matches the
codebase's inline-`Stack.Screen` pattern). **Follow-up ticket M4.5** (Low/Polish)
created for extracting the duplicated name/category/type field JSX into a shared
component once M4.1 merges (both reviewers flagged it, both said to defer until then).

### Patterns adopted
- **Async-prefilled edit form**: load the row via the cached `useExercise(id)`, feed it
  to `useForm` through the `values` prop (RHF resets when it resolves), and call
  `trigger()` once it's present so `formState.isValid` reflects the pre-filled state
  under `mode: 'onChange'`. One `Stack.Screen` per modal screen carries title + both
  header buttons (avoid splitting options across parent/child components).
- **Edit mutation mirrors the create boundary**: `updateExercise` re-validates with the
  shared schema at the data layer (like `createCustomExercise`), so the trim/required
  rules hold for any caller; it omits `isCustom` so an edit never reclassifies a row.

### Deviations from plan
- **Extended, not modified, the shared schema.** M4.4's note says "reuse the shared Zod
  schema from the create task". The create schema (`exerciseFormSchema`) has no
  `instructions` field (M4.1 scoped Notes out), but M4.4's AC requires editing
  instructions (and the detail screen shows them). Rather than add `instructions` to the
  create schema/form (which would break M4.1's exact-match `.parse`/`createCustomExercise`
  tests and re-scope create), the edit form uses `exerciseEditSchema = exerciseFormSchema
  .extend({ instructions })`. The base is reused intact; M4.1 is untouched.
- **The edit affordance is on every exercise, not gated to custom.** The M4.2 note said
  M4.4 "only edits custom exercises in practice" and could gate on `isCustom`. The AC
  does not restrict by origin, so any exercise (seeded or custom) is editable; this also
  lets a user add instructions to a seeded entry. No `isCustom` gate was added.
- **Delete is out of scope.** The edit wireframe shows a destructive `Delete Exercise`
  row, but the M4.4 AC only covers editing the four fields; delete is omitted rather than
  shipped (would need its own confirm + cascade decision for sessions referencing it).
- **Field-JSX reuse deferred.** "Reuse the create form" is satisfied at the schema +
  patterns level; the name/category/type Controller JSX is duplicated (not extracted)
  because M4.1 is still in review. Extraction tracked as M4.5.

### Notes for dependent tickets
- Edit an exercise via `updateExercise(id, input)` from `@/data/exercises` (validates
  through `exerciseEditSchema`, omits `isCustom`, throws if the id is gone), then
  invalidate `exercisesQueryKey`. The edit route is
  `router.push({ pathname: '/edit-exercise', params: { id: String(exercise.id) } })`.
- The shared form schemas live in `@/lib/exercise-schema`: `exerciseFormSchema`
  (name/category/type, create) and `exerciseEditSchema` (adds `instructions`, edit).
- M4.3 (add-exercise entry point) is independent: it wires a `+` on the list to
  `/new-exercise`; it does not touch the detail screen's new `Edit` button.
- M4.5 (follow-up) should extract the shared create/edit field component once M4.1 merges.

## M4.2: Persist custom exercises + distinguish from catalog (2026-06-05) shipped, branch `task/m4-2-persist-custom-exercises`

### Deliverable
US-4 follow-through. Custom exercises created by the M4.1 form already persist to
the shared `exercises` table (`isCustom: true`) and refetch into the catalog, so
they appear in the list and survive restart by construction. This ticket closes the
remaining gap: the exercise list now **distinguishes** a custom entry from a seeded
one with a small muted "Custom" chip on the row plus a `(custom)` suffix on the row's
`accessibilityLabel` (visual + programmatic distinction). Pure-UI change on the list
route; no data-layer, schema, or migration change. Stacked on M4.1.

### Files
Modified:
- `src/app/(tabs)/exercises.tsx` , added a module-level `CustomBadge` (a rounded
  muted pill reading "Custom", themed via tokens so it stays legible in dark mode),
  rendered next to the name when `exercise.isCustom`; wrapped the name + badge in a
  `flex-row items-center gap-2`; appended `(custom)` to the row `accessibilityLabel`
  for custom entries.

### Verification
`pnpm typecheck` clean, `pnpm lint` clean, `pnpm test` 8/8 green (no new tests: a
pure-UI string/layout marker is below the testing-policy bar; the persistence path it
relies on, `createCustomExercise`, already has M4.1's data-boundary tests). Pure
JS/RN change, no native module, no migration, so no `expo run:ios` rebuild. Not
exercised on a simulator this round (the M4.3 entry point that opens the create form
does not exist yet, so a custom exercise can only be produced via the not-yet-wired
`/new-exercise` route); the chip's dark-mode rendering is left for human review.
Reviewer (feature-reviewer-logic) found no Critical/High; the two Mediums were
pre-existing (raw-SQL `isCustom` 0/1 awareness note, and `groupByCategory` silently
dropping an out-of-enum category) and outside this diff, so not actioned here.

### Patterns adopted
- A custom exercise is marked in any catalog list by reading `exercise.isCustom`
  (boolean on `Exercise`) and rendering the muted "Custom" chip; reuse `CustomBadge`'s
  shape if another screen needs the same marker.

### Deviations from plan
- The ticket lists persistence and "appear in the list" as work items; both were
  already delivered by M4.1 (`createCustomExercise` stamps `isCustom: true` + the
  list reads all rows via `getExercises`). This ticket is therefore scoped to the
  one open AC, the custom/seeded **distinction**, rather than re-doing persistence.
- No new custom-id scheme: seeded and custom rows share the same `exercises`
  autoincrement primary key, so ids cannot collide by construction (the ticket's
  "custom-id scheme that won't collide" concern is already met). Confirmed
  [[Decisions]] #13 (shared table + `isCustom` flag); no Decisions change needed.
- Distinction is a per-row chip (+ a11y label), not a separate "Custom" section; the
  wireframe left the marker style open ("a chip/marker on the row, or a separate
  grouping") and a chip keeps the existing Cardio/Gym grouping intact.

### Notes for dependent tickets
- To mark a custom exercise anywhere, branch on `exercise.isCustom` and render the
  "Custom" chip (`CustomBadge` in `src/app/(tabs)/exercises.tsx`). M4.4 (edit) only
  edits custom exercises in practice; it can reuse this flag to gate the edit
  affordance if wanted.
- M4.3 (add-exercise entry point) wires the `+`/FAB on this list screen to
  `router.push('/new-exercise')`; this change does not add that entry point (out of
  M4.2 scope) and does not conflict with it.

## M4.1: Create custom exercise form (+ Zod validation) (2026-06-05) shipped, branch `task/m4-1-create-exercise-form`

### Deliverable
US-4 create custom exercise. A modal sheet form (`/new-exercise`) captures name, a
Cardio/Gym category (segmented control), and an optional type, validated by a shared
Zod schema via `react-hook-form` + `zodResolver` in `onChange` mode. `Create` stays
disabled until the schema passes and while a submit is in flight (double-tap safe).
On submit it persists a custom exercise (`isCustom: true`), invalidates the catalog
query so the list refetches, then dismisses. The entry point that opens this sheet is
M4.3; this ticket only builds the form. Depends on the M1.1 exercise catalog data
model.

### Files
New:
- `src/lib/exercise-schema.ts` , the shared `exerciseFormSchema` (single source of
  truth, reused by the M4.4 edit form): trimmed non-empty `name` (≤80), `Cardio`/`Gym`
  `category` enum, optional trimmed `type` (≤40). `EXERCISE_CATEGORIES` is typed
  `satisfies readonly ExerciseCategory[]` so it stays in sync with the schema union.
- `src/app/new-exercise.tsx` , the form screen (a `presentation: 'modal'` root
  `Stack.Screen`). Inputs go through the wrapped `@/components/ui/text-input`; styled
  with theme tokens so dark mode renders correctly.
- `src/lib/exercise-schema.test.ts` , trim, optional type, whitespace-only name
  rejection, category enum, length cap.
- `src/data/exercises.test.ts` , `createCustomExercise` trims/stamps/returns, rejects
  invalid input before touching the DB, throws on an empty insert. Uses a per-file
  `jest.mock('@/data/db', ...)` factory that records `.insert().values()` and returns
  a synthetic `.returning()` row.

Modified:
- `src/data/exercises.ts` , added `createCustomExercise(input)`: re-validates through
  `exerciseFormSchema.parse` at the data boundary (so the trim/required rules hold even
  if a caller bypasses the form), stamps `isCustom: true`, returns the persisted row,
  throws if the insert returns nothing.
- `src/app/_layout.tsx` , registered the `new-exercise` root `Stack.Screen` as a modal.
- `jest.config.js` , re-anchored `transformIgnorePatterns` on `node_modules/.pnpm/`
  (see Gotchas) so the suites actually run under pnpm's layout.
- `tsconfig.json` , added `"types": ["jest"]` so the first test files typecheck.
- `package.json` , `react-hook-form` / `@hookform/resolvers` / `zod` (already in the
  pinned-versions table; JS-only, no `expo run:ios` rebuild).

### Verification
`pnpm typecheck` clean, `pnpm lint` clean, `pnpm test` 8/8 green (the repo's first
landed tests). Pure JS/RN change, no native module, no migration, so no `expo run:ios`
rebuild. Not exercised on a simulator this round (the M4.3 entry point that opens the
sheet does not exist yet). PR #14, based on `task/m3-2-session-detail` per the chained
branch convention.

### Patterns adopted
- **Shared Zod schema as the single source of truth for a form**: one schema feeds both
  the form (`zodResolver`) and the mutation (`createCustomExercise` re-validates at the
  data boundary), so the same rules apply whoever calls the write. `ExerciseFormValues`
  is `z.infer<>` off that schema.
- First Jest tests in the repo: data-boundary mutation + pure schema validation, both
  the kind of logic the testing policy says to cover.

## M3.2: Session detail (read-only) (2026-06-05) shipped, branch `task/m3-2-session-detail`

### Deliverable
US-3 session detail. Tapping a history row now opens a read-only `/session-detail`
screen showing the completed session's metrics card (Cardio time, exercises, sets,
total volume) and the per-exercise breakdown of logged sets, reusing the M2.7
finish-summary layout without the Save/Resume actions. The metrics card and the
per-exercise breakdown were extracted from `session-summary.tsx` into a shared
`src/components/session-summary-view.tsx`, and the `exerciseById` map both screens
built was lifted into a shared `useExerciseById()` hook. Stacked on M3.1 (history
list) + M2.1 (data layer).

### Files
New:
- `src/app/session-detail.tsx` , read-only detail screen, a root `Stack.Screen`.
  Reads the `id` route param (rejects NaN/0/negative at the boundary), loads via
  `useSession(id)`, renders `SummaryMetrics` + `ExerciseSetGroups`. States: loading,
  not-found (missing/invalid id, or an active session with no summary), detail.
- `src/components/session-summary-view.tsx` , shared `SummaryMetrics({ summary })`
  and `ExerciseSetGroups({ groups })` (plus a private `formatClock`), extracted from
  `session-summary.tsx` so the summary and detail screens render identically.

Modified:
- `src/data/sessions.ts` , added `useSession(id)` + `sessionByIdQueryKey(id|null)`.
  Disabled query (no id) carries a `null` key so it can't collide with a real
  session's cache; `queryFn` throws if it ever runs with an undefined id.
- `src/data/exercises.ts` , added `useExerciseById()` (the cached catalog indexed by
  id via `select`), replacing the duplicated `Map` memo in the session screens.
- `src/app/session-summary.tsx` , now consumes the shared view + `useExerciseById()`.
- `src/app/(tabs)/history.tsx` , `SessionRow` is now a `Pressable` (with
  `accessible={false}` for Maestro) navigating to `/session-detail` with `session.id`.
- `src/app/_layout.tsx` , registered the `session-detail` root `Stack.Screen`.

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Pure JS/RN change, no native module, no migration, so no
`expo run:ios` rebuild. The new `/session-detail` route is reached by `router.push`,
so typed routes (`.expo/types/router.d.ts`, generated) were regenerated by briefly
booting Metro so the literal typechecks. Not exercised on a simulator this round (no
native change). Reviewers (feature-reviewer-logic + -quality) findings triaged:
fixed the `id ?? -1` sentinel cache key (now `null`-keyed when disabled) and the
unsafe `id as number` cast (guarded in `queryFn`); tightened the param guard to
`Number.isInteger(parsed) && parsed > 0`; deduped the `exerciseById` memo into
`useExerciseById()`; un-exported `formatClock`; dropped the redundant inline
`Stack.Screen` title (already static in `_layout.tsx`); added `accessible={false}`
on the row per the Maestro gotcha. Declined: a `useSession` unit test (project
policy: no tests by default) and gating render on the catalog load (the breakdown
tolerates a not-yet-warm catalog via `buildExerciseGroups`' id fallback, matching
the shipped M2.7 summary screen; the catalog is `staleTime: Infinity` and warm in
practice).

### Patterns adopted
- The read-only detail and the finish summary share one render (`SummaryMetrics` +
  `ExerciseSetGroups` in `@/components/session-summary-view`); the only difference is
  detail omits the action bar. Reuse this view for any session totals display.
- `useExerciseById()` (`@/data/exercises`) is the shared "catalog indexed by id"
  read; prefer it over re-building a `Map<number, Exercise>` per screen.

### Deviations from plan
- The breakdown lists exercises **with at least one logged set** (M2.7's sets-based
  convention), not raw session membership; an added-but-unlogged exercise is excluded,
  consistent with the summary's `exerciseCount`. AC "every exercise and every logged
  set" is read as "every exercise that has logged sets".
- The wireframe's header date/category **subtitle** is rendered as a small date line
  at the top of the scroll body (the native Stack header shows only back + the static
  "Workout" title); no per-session category subtitle (a session spans both categories).
- "Duration" metric is labelled **Cardio** (M2.7 deviation carried through): the
  persisted `totalDurationSec` is Cardio-only; there is no wall-clock duration.

### Notes for dependent tickets
- Read one session for display via `useSession(id)` from `@/data/sessions` (returns
  `ParsedSession | undefined`; `enabled` only when `id` is defined, so gate on
  `isLoading`, not `isPending`). The detail route is
  `router.push({ pathname: '/session-detail', params: { id: String(session.id) } })`.
- Reuse `SummaryMetrics` / `ExerciseSetGroups` from `@/components/session-summary-view`
  and `useExerciseById()` from `@/data/exercises` for any session totals/breakdown UI.
- M3.3 (history empty state) is unaffected: it still swaps the `sections.length === 0`
  branch in `(tabs)/history.tsx`.

## M3.1: History list screen , newest-first + metrics (2026-06-05) shipped, branch `task/m3-1-history-list`

### Deliverable
US-3 history list. The placeholder `history.tsx` tab now renders completed
sessions newest-first, grouped into day sections (`Today` / `Yesterday` / locale
date overline), each row showing the workout's local time, exercise count, set
count, and total volume. Reads via the existing `useCompletedSessions()` hook
(M2.7 data layer). Render states: loading, empty placeholder, and the grouped
list. A catalog/read error is rethrown (no silent failure). Stacked on M2.7.

### Files
Modified:
- `src/app/(tabs)/history.tsx` , replaced the placeholder with the grouped
  history list. Pure-JS helpers (`localDayKey`, `dayLabel`, `timeLabel`,
  `formatVolume`, `groupByDay`) + `SessionRow` are module-local (only this screen
  uses them; nothing shared). Groups + orders by `summary.completedAt`.

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Pure JS/RN change, no native module, no migration, so no
`expo run:ios` rebuild. Not exercised on a simulator this round (no native
change). Reviewer (feature-reviewer-logic) findings triaged: fixed the
sort-key/grouping-key mismatch (now sorts in-memory by `completedAt` before
grouping, so a cross-midnight session can't split a day section) and clamped
IEEE-754 noise in the volume display (`formatVolume`). Declined the UTC-day-axis
findings: this list groups on the **device-local** day on purpose (a late-night
workout must read as "Today" in the user's frame), and local getters are used
consistently for both the session instant and `now`, so there is no
double-conversion bug. Declined `Intl timeZone: 'UTC'` for the same reason (the
row time must be local). Left the `now`-captured-at-load staleness (negligible
across midnight) and a Zod `completedAt` tightening (out of this diff, owned by
M2.1/M2.7) as documented non-changes.

### Patterns adopted
- History groups + orders on `summary.completedAt` (a clean ISO instant), not
  `session.date` (a SQLite `current_timestamp` string with Hermes-dependent
  parsing). One key for both ordering and day bucketing keeps sections contiguous.
- Day grouping is **device-local** (Today/Yesterday/locale date), distinct from
  the UTC-day calendar-stats axis in Stack Deviations.

### Deviations from plan
- **Row tap , session detail navigation is deferred to M3.2.** The ticket AC
  "tapping a row opens its full detail" is not wired here: M3.2 is the ticket that
  creates the read-only `/session-detail` route, and typed routes (typedRoutes on)
  fail typecheck if you navigate to a route that does not exist yet. Rows render as
  static cards with a `›` chevron affordance; M3.2 converts them to a `Pressable`
  that navigates. The PR is scoped to the list itself.
- **Empty state is minimal here; M3.3 polishes it.** A bare "No completed workouts
  yet." placeholder ships now (mirrors how M1.2 left the no-results polish to M1.4).
- The wireframe's `All` / `Week` / `Month` range filter is not implemented (not in
  the AC; adds filter state out of this ticket's scope).

### Notes for dependent tickets
- **M3.2 (session detail)**: wire the history row tap. The row is currently a
  `View` in `SessionRow` (`src/app/(tabs)/history.tsx`); make it a `Pressable`
  navigating to the new detail route with the session id (`session.id`). The
  read-only detail should `getSessionById(id)` and reuse the summary layout.
- **M3.3 (empty state)**: replace the `sections.length === 0` placeholder branch in
  `history.tsx` with the polished empty state; the completed-sessions query is
  `useCompletedSessions()` and empties to `[]`.

## M2.7: Finish session , summary + persist to history (2026-06-05) shipped, branch `task/m2-7-finish-session`

### Deliverable
US-2 finish flow. The active-session screen's "Finish workout" button now pushes
a new **Training Summary** screen (`/session-summary`) that previews the session's
totals (Cardio time, exercises, sets, total volume) and a per-exercise breakdown of
logged sets. "Save workout" persists the summary via `finishSession` (moving the
session into history) and clears the active state, then `router.dismissAll()` pops
back to the tabs; "Resume workout" returns to the still-active session unchanged. A
session with no logged sets is handled (zeroed metrics + a "No sets logged" message,
still saveable). Stacked on M2.2's active-session screen + M2.1's data layer.

### Files
New:
- `src/app/session-summary.tsx` , the finish/summary screen, a root `Stack.Screen`.
  Reads the active session, computes preview totals via `summarizeSession`, lists
  exercises with at least one logged set (reusing `buildExerciseGroups` +
  `setChipLabel`). "Save workout" → `finishSession` + invalidate active/history keys
  + `router.dismissAll()`. Render states: loading, no-active-session, summary.
- `src/lib/session-groups.ts` , extracted `buildExerciseGroups`, `setChipLabel`, and
  the `ExerciseGroup` type (previously inline in `session.tsx`) so the active-session
  and summary screens share one grouping/label implementation.

Modified:
- `src/app/session.tsx` , "Finish workout" now navigates to `/session-summary`
  (guarded against in-flight set writes) instead of persisting inline; the old
  inline `summarize`/`finishSession`/`router.back()` + `isFinishing` state were
  removed. Grouping helpers now imported from `@/lib/session-groups`. `handleFinish`
  wrapped in `useCallback`.
- `src/data/sessions.ts` , added exported `summarizeSession(session)` (the pure
  summary computation lifted out of `session.tsx`; stamps `completedAt` at call time).
- `src/app/_layout.tsx` , registered the `session-summary` root `Stack.Screen`.

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Pure JS/RN change, no native module, no migration, so no
`expo run:ios` rebuild. The new `/session-summary` route is reached by
`router.push`, so typed routes (`.expo/types/router.d.ts`, gitignored) were
regenerated by briefly booting Metro (`expo start --port 8090`) so the literal
typechecks. Not exercised on a simulator this round (no native change). Reviewer
(feature-reviewer-logic) findings triaged: two Low fixes applied , relabelled the
misleading "Duration" metric to "Cardio" (`totalDurationSec` is Cardio-only, so a
gym-only session honestly reads 00:00) and wrapped `handleFinish` in `useCallback`
for consistency. Three Mediums judged benign and not applied: the double
`summarizeSession` call observes the same session ref (local-first query: no
background refetch), and the navigate-in-`try` + `finally` reset matches the
established M2.2/M2.5 pattern (React 18 no-ops the post-unmount setState).

### Patterns adopted
- The finish summary is a **preview before commit**: the session stays active and
  resumable until "Save workout", which is the only place that writes the summary
  and clears active state. After saving, `router.dismissAll()` returns to the tabs
  (returning to `/session` would show an empty "No active session").
- Session grouping/label helpers live in `@/lib/session-groups` and are shared by the
  active-session and summary screens (single source for Cardio/Gym set display).

### Deviations from plan
- **Exercise count counts only exercises with logged sets** (the existing
  `summarize` behavior, now in `summarizeSession`), not session membership
  (`exerciseIds`). An added-but-unlogged exercise contributed nothing to the workout,
  so it is excluded from the count and the per-exercise breakdown. This resolves the
  open question M2.3 left for M2.7.
- **"Duration" metric shows Cardio time, not wall-clock.** `SessionSummary`
  (M2.1) only persists `totalDurationSec` (sum of Cardio set durations), so the
  metric is labelled "Cardio" and reads 00:00 for a pure-Gym session. Wall-clock
  session duration is not persisted; adding it would change M2.1's summary contract
  (read by M3), out of scope here.
- The wireframe's per-set **table** (`#`, weight×reps columns) is rendered as the
  existing set **chips** instead, reusing `setChipLabel` for consistency with the
  active-session screen.

### Notes for dependent tickets
- **M3.1 (history list) / M3.2 (session detail)**: a completed session is one with a
  non-null `summary` (`SessionSummary`: `completedAt`, `exerciseCount`, `setCount`,
  `totalVolume`, `totalDurationSec`); read via `getCompletedSessions()` /
  `useCompletedSessions()` (newest-first) or `getSessionById(id)`. `exerciseCount`
  and the breakdown are sets-based (added-but-unlogged exercises excluded).
  `totalDurationSec` is Cardio-only; there is no persisted wall-clock duration.
- Reuse `summarizeSession(session)` from `@/data/sessions` to compute a summary, and
  `buildExerciseGroups` / `setChipLabel` / `ExerciseGroup` from `@/lib/session-groups`
  for per-exercise set display.
- The summary route is `router.push('/session-summary')` (no params; reads the single
  active session). It saves + clears active state itself.

## M1.2: Exercise list screen (category groups + search) (2026-06-05) shipped, branch `task/m1-2-exercise-list`

### Deliverable
US-1 catalog browsing. A new **Exercises** tab lists the seeded catalog grouped
into Cardio then Gym sections, with a search field that filters by name as the
user types; tapping a row opens the M1.3 detail screen. Renders against the
CSS-variable tokens, so it follows the system dark mode. Stacked on M1.1's
catalog seam (`useExercises`) + M1.3's `/detail` route contract.

### Files
New:
- `src/components/ui/text-input.tsx` , the crash-safe `TextInput` wrapper the
  Stack Deviations gotcha prescribes (prior tickets M2.3/M2.3a/M2.4 deferred
  creating it). Visual chrome lives on a wrapper `View` via `className`; the inner
  RN `TextInput` gets only resolved `style` (text color + size) and
  `placeholderTextColor` from the `THEME` runtime mirror (reactive via
  `useColorScheme`), so no "real style class" ever reaches RN's `TextInput`.
- `src/app/(tabs)/exercises.tsx` , the list screen. `useExercises()` →
  client-side name filter (`useMemo` on `[exercises, query]`) → `groupByCategory`
  (Cardio then Gym, empty sections dropped); rows `router.push({ pathname:
  '/detail', params: { id: String(id) } })`. Read errors are rethrown (no silent
  empty-state on a failed read).

Modified:
- `src/app/(tabs)/_layout.tsx` , registered the `exercises` tab trigger
  (`list.bullet` SF symbol) between Home and History.

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Pure JS/RN change, no native module, no migration, so no
`expo run:ios` rebuild. The `/detail` route already exists (M1.3), so no
typed-route regeneration needed (the new `/exercises` route is reached by the
native tab bar, not `router.push`). **Not runtime-verified on a simulator this
round**: the react-native-css `TextInput` crash is a runtime-only failure that
passes every gate, so the wrapper's crash-safety should be confirmed on device by
the human review. feature-reviewer-logic findings fixed before PR: (Medium) a
failed catalog read silently rendered the empty state , now rethrows `error`;
(Medium) the type-subtitle guard uses truthiness so a null `type` is also hidden.

### Patterns adopted
- **Crash-safe text input**: import `TextInput` from `@/components/ui/text-input`,
  never from `react-native`. All sizing/border/fill goes on its wrapper via
  `className`; the inner field is styled only through resolved `style` + theme
  colors. This is the seam M2.3a (picker search) and M4.1 (create form) reuse.
- Catalog screens reuse the `groupByCategory` (Cardio-then-Gym) shape from the
  exercise picker; client-side name filtering is a `useMemo` over the cached
  `useExercises()` query (no extra DB read per keystroke).

### Deviations from plan
- **Placement**: shipped as a dedicated **Exercises tab** (Home / Exercises /
  History), not by repurposing `(tabs)/index.tsx` (which is the M2.2 start/resume
  Home screen). The ticket offered "`(tabs)/index.tsx` or a dedicated route" , a
  tab is the natural top-level destination for catalog browsing and keeps the
  start-workout Home intact.
- **Grouping vs. segmented control**: the wireframe shows a 2-up Cardio/Gym
  segmented control (one category at a time). Implemented **grouped sections
  showing both at once** instead, which satisfies "renders both Cardio and Gym"
  and "grouped by category" literally and reuses the picker's grouping. A
  segmented filter can be layered on later if wanted.
- **No-results state**: M1.4 owns the polished empty/no-results state. This screen
  renders a minimal "No exercises match your search." placeholder so a
  non-matching search is never blank; M1.4 should replace it.
- The wireframe's `+` add button (create custom exercise) and per-row thumbnails
  are out of scope (M4.x / media); omitted rather than shipped as dead affordances.

### Notes for dependent tickets
- **M1.4 (empty/no-results state)**: the placeholder lives in
  `src/app/(tabs)/exercises.tsx` in the `sections.length === 0` branch. Distinguish
  "catalog empty" from "search has no match" via the `query` state if M1.4 wants
  different copy.
- **M2.3a (picker search) / M4.1 (create form)**: use the new
  `@/components/ui/text-input` wrapper for any text entry , do not import RN's
  `TextInput` (the `path.split` crash). Pass wrapper chrome via `className`
  (e.g. `bg-muted border-transparent`); it forwards all `TextInputProps`.
- The Exercises tab route is `exercises` under `(tabs)`; rows navigate to
  `/detail` with a string `id` param (M1.3 contract).

## M2.6: Resume in-progress session on cold start (2026-06-05) shipped, branch `task/m2-6-resume-session`

### Deliverable
US-2 resume flow. On a cold start, once migrations + seed are ready, the app now
auto-pushes the user straight into the active-session screen if an unfinished
session (the `sessions` row with `summary = NULL`) survived a previous run, so a
workout resumes exactly where it was left with the timer and logged sets intact.
The Home tab's "Resume workout" button stays as the explicit manual entry. Stacked
on M2.1 (on-disk persistence) + M2.2 (active-session screen).

### Files
Modified:
- `src/app/(tabs)/_layout.tsx` , after the migration/seed gate, reads the active
  session via `useActiveSession({ enabled: success })` and, once `ready`
  (migrations applied, seed done, read resolved, root navigator mounted via
  `useRootNavigationState().key`), `router.push('/session')` when a session exists.
  A `didResumeRef` one-shot makes it fire at most once per launch (closing the
  screen does not re-push). Active-session read errors are now rethrown here.
- `src/data/sessions.ts` , `useActiveSession` gained an optional `{ enabled }`
  option (defaults `true`) so the read can be deferred until migrations have
  created the `sessions` table on first launch.

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Pure JS/RN change, no native module, no migration, so no
`expo run:ios` rebuild. The route `/session` already exists (M2.2), so no typed-route
regeneration. Not exercised on a simulator this round: the AC explicitly calls for a
physical-feel iOS run (background + cold start); that hardware verification is left
for the human review per the ticket's risk note. Reviewer (feature-reviewer-logic)
findings fixed before PR: (1) Medium , `useActiveSession` was firing before
migrations created the `sessions` table on first install; gated with
`enabled: success`. (2) Medium , the active-session query error was swallowed on
the resume path; now rethrown alongside the migration/seed errors. (3) High (deps)
, kept `[ready, activeSession]` (exhaustive-deps clean); the one-shot ref plus the
fact that `getActiveSession` returns `null` (never `undefined`) makes the flagged
isSuccess/undefined race impossible.

### Patterns adopted
- Cold-start navigation is gated on `useRootNavigationState()?.key !== undefined`
  so an imperative `router.push` is never issued before the root navigator mounts.
- A `useRef` one-shot is the seam for "do this once per app launch" effects; it is
  consumed even when there is nothing to do (no active session), so it never
  re-fires later in the same run.

### Deviations from plan
- The ticket mentions "launch/foreground". Only cold-start (launch) auto-navigation
  is implemented. On iOS, a backgrounded-but-alive app restores the exact screen and
  navigation stack on foreground (and the session data lives in memory + on disk),
  so no foreground listener is needed; force-navigating on every foreground would
  wrongly yank a user who deliberately left the session back into it. Backgrounding
  AC is therefore met by construction, not by new code.
- The wireframe's "Resume Workout" link on the Workout Summary screen is out of
  scope here (that screen is M2.7, not yet built); M2.7 should add it.

### Notes for dependent tickets
- `useActiveSession(options?: { enabled?: boolean })` , pass `{ enabled: false }`
  to defer the read until safe; defaults to enabled.
- Cold-start resume lives in `(tabs)/_layout.tsx` behind a `didResumeRef` one-shot.
  M2.7 (finish) clears the active session (writes `summary`), after which a later
  cold start finds no active session and does not auto-resume , no change needed there.

## M2.5: Edit + delete a logged set (2026-06-05) shipped, branch `task/m2-5-edit-delete-logged-set`

### Deliverable
Edit and delete affordances on logged-set chips in the active-session screen. Tapping a chip label enters edit mode: the form steppers pre-fill with that set's values and the button reads "Update set". Tapping the same chip again cancels edit mode. The × button on each chip deletes the set. Both operations persist immediately via `updateSessionSets` and invalidate the active-session query, so changes survive app restarts.

### Files
Modified:
- `src/app/session.tsx` — added `deletingOrder` and `editingSet` state; added `handleDeleteSet` callback; updated `handleLogSet` to handle in-place edit (replace by `order`) vs. append; chips now render as tappable (edit toggle) with a × Pressable (delete); forms receive `key`, `isEditing`, `initialWeight`/`initialReps`/`initialDurationSec` props so remounting pre-fills values; `isBusy` derived from three primitive atoms serialises all mutations.

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per project policy). Pure JS/RN change, no native module, no migration. Reviewer findings fixed before PR: (1) Critical — stale-closure risk on `isBusy` as a deps-array entry; replaced with the three source atoms `loggingId`, `deletingOrder`, `isFinishing`. (2) High (×2) — `setEditingSet(null)` moved to after `await` in both `handleLogSet` and `handleDeleteSet` so a failed write does not lose edit context. (3) Medium — `isEditing` prop now guards on category match (e.g. `editingSet.set.category === 'Gym'`) to prevent a stale Gym edit context from misfiring on a Cardio form.

### Patterns adopted
- `set.order` values are **stable and not reassigned on delete**. After a delete the array may have gaps in `order`; downstream code (M2.7 summary, M3 history) reads sets by value, not by positional index, so this is safe.
- `editingSet` is cleared only on write success, not before the `await`, so a failed update/delete keeps the user's edit context intact for retry.
- `isBusy` is a render-time derived boolean used for UI gating only; callbacks use the three source state atoms in their deps arrays to avoid stale closures.

### Deviations from plan
None. The stepper-based input pattern from M2.4 is reused naturally for edit pre-fill.

### Notes for dependent tickets
- `set.order` may not be contiguous after a delete (gaps are valid). Do not assume `order === index` when reading `session.sets`.
- `editingSet` and `deletingOrder` are local UI state in `session.tsx`; they are not persisted and reset on screen unmount.

## M2.4: Per-set logging (Gym weight+reps, Cardio duration) (2026-06-05) shipped, branch `task/m2-4-per-set-logging`

### Deliverable
US-2 per-set logging. On the active-session screen each exercise group now shows
category-driven logging inputs: Gym renders Weight (± 2.5) + Reps (± 1) steppers,
Cardio renders Minutes (± 1) + Seconds (± 15) steppers, each with a `Log set` CTA.
Tapping it appends a `SessionSet` to the session, persists immediately to disk via
`updateSessionSets`, and the chip row re-renders from the refetched session.
Stacked on M2.3's exercise-membership screen + M2.1's data layer.

### Files
Modified:
- `src/app/session.tsx` , added `Stepper`, `GymLogForm`, `CardioLogForm` (both
  `memo`'d), a `DraftSet` type, and `handleLogSet` (a `useCallback` that stamps
  `order`/`exerciseId`, calls `updateSessionSets`, invalidates
  `activeSessionQueryKey`). `buildExerciseGroups` now resolves the full `Exercise`
  (for `category`) off the cached catalog, not just the name. Sets header/chips only
  render when a group has sets; logging inputs render per `category`.

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Pure JS/RN change, no native module, no migration, so no
`expo run:ios` rebuild and no typed-route regeneration (the `/session` route already
exists). feature-reviewer-logic findings all fixed before PR: (1) Critical , the
Cardio minutes/seconds two-`setState` wrap had a stale-closure read; refactored to a
single `durationSec` source of truth (minutes/seconds derived, every transition a
pure function of prev state). (2) High , `handleLogSet` wrapped in `useCallback` and
both forms `memo`'d with a stable `(exerciseId, draft)` callback so the once-a-second
timer tick no longer re-renders them. (3) High , finish vs. log mutual exclusion:
`handleLogSet` early-returns while finishing, `handleFinish` early-returns while a log
is in flight, and each disables the other's controls.

### Patterns adopted
- Per-set input is **stepper-based** (− / + `Pressable`s), not free-text. This is the
  wireframe's actual affordance and it sidesteps the documented react-native-css
  `TextInput` `path.split` crash entirely, so the `@/components/ui/text-input` wrapper
  (still not created) was not needed.
- A single in-flight `loggingId` (the exercise being written) serializes set writes
  and gates the Finish button; numeric input that spans two fields (Cardio time) is
  held as one integer and split for display, never as two coupled `useState`s.

### Deviations from plan
- The ticket repo-notes say to "use the `src/components/ui/text-input.tsx` wrapper …
  numeric keyboards". That wrapper does not exist (M2.3 deferred creating it as
  out-of-scope/risky per the TextInput crash gotcha). Implemented steppers instead,
  which match the wireframe's − / + affordance and avoid the crash, so no `TextInput`
  is used and all three ACs (Gym weight+reps, Cardio duration, immediate persist) are
  met. If free-text numeric entry is wanted later, it needs the wrapper built first.
- Each logged set replaces the whole `sets` array via `updateSessionSets` (M2.1's
  contract). Append-only here; edit/delete is M2.5.

### Notes for dependent tickets
- A set is logged by appending to `session.sets` and calling
  `updateSessionSets(session.id, nextSets)` then invalidating `activeSessionQueryKey`;
  `order` is assigned as the 0-based session-wide index (`session.sets.length` at log
  time). M2.5 (edit/delete) mutates the same array (find by `order`) and persists the
  same way.
- `buildExerciseGroups` now also carries `category` per group (resolved off the
  catalog; `undefined` for an unknown/deleted exercise, in which case no logging form
  renders). Reuse `group.category` to branch UI.
- Cardio duration is captured in **seconds** (`durationSec`), Gym as `weight`+`reps`,
  matching M2.1's `SessionSet` union. M2.7's summary already reads these.

## M2.3: Add exercises to active session (2026-06-05) shipped, branch `task/m2-3-add-exercises`

### Deliverable
US-2 add-exercise flow. From the active-session screen the user opens a picker
(header `+ Add`, or the empty-state `Add exercise` button), multi-selects catalog
exercises grouped by Cardio/Gym, and adds them to the active session. Added
exercises persist to disk and appear on the session screen immediately, before any
set is logged. Stacked on M2.2's session screen + M1.1's catalog.

### Files
New:
- `src/app/exercise-picker.tsx` , root `Stack.Screen` picker. Reads `useExercises()`
  + `useActiveSession()`; catalog grouped Cardio-then-Gym via `groupByCategory`;
  multi-select held in a local `Set<number>`; exercises already on the session are
  shown as `Added` and disabled; `handleAdd` calls `addExercisesToSession`,
  invalidates `activeSessionQueryKey`, and pops back.
- `src/db/migrations/0003_add_session_exercise_ids.sql` , `ALTER TABLE sessions ADD
  exercise_ids text DEFAULT '[]' NOT NULL` (drizzle-generated; auto-wired into
  `migrations.js` + `meta/_journal.json` + `0003_snapshot.json`).

Modified:
- `src/db/schema.ts` , added `exerciseIds` (`exercise_ids`) JSON-text column to
  `sessions`, NOT NULL with a `'[]'` default (NOT-NULL-migration rule).
- `src/data/sessions.ts` , `sessionExerciseIdsSchema`; `ParsedSession.exerciseIds`
  (parsed at the read boundary); `addExercisesToSession(id, ids)` mutation (merge +
  dedupe, skip no-op write, `.returning()` existence guard).
- `src/app/session.tsx` , `buildExerciseGroups` now sources the exercise list from
  `session.exerciseIds` (single-pass set grouping), not just from logged sets, so a
  set-less added exercise renders; added `+ Add` header button + empty-state button.
- `src/app/_layout.tsx` , registered the `exercise-picker` route as a root
  `Stack.Screen`.

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Migration SQL read by hand: additive `ADD COLUMN` with a `DEFAULT
'[]'` so it cannot hit the defaultless-NOT-NULL crash on devices with existing rows.
JS/SQL-only change, no native module, so no `expo run:ios` rebuild. Typed routes
(`.expo/types/router.d.ts`, generated) were regenerated by briefly booting the dev
server so `'/exercise-picker'` typechecks. Reviewer findings triaged: single-pass
grouping in `buildExerciseGroups`, `.returning()` guard on `addExercisesToSession`,
and the redundant inline `Stack.Screen` title in the picker were applied; the
"silent error swallow" findings did not apply (`try/finally` re-raises, the
no-`catch` propagate-and-reset convention is the established pattern from M2.2).

### Patterns adopted
- Session membership is tracked by a dedicated `exerciseIds` JSON column, separate
  from `sets`, so an exercise can be on a session with zero logged sets. The screen
  renders the union (exerciseIds first, then any id only seen in sets) so it stays
  correct even if the two ever diverge.
- Catalog pickers reuse the `useExercises()` cached query and group by `category`
  client-side (Cardio then Gym), the same grouping M1.2's list screen will use.

### Deviations from plan
- The ticket's technical note says to "reuse the catalog list UI (search +
  Cardio/Gym groups)". M1.2 (the list screen) is not built yet, so there is no shared
  list component to reuse; the picker is self-contained. **Search was omitted**: it
  would require creating the wrapped `@/components/ui/text-input` (the documented
  react-native-css TextInput crash) which is out of scope here, and the AC does not
  require search. Cardio/Gym grouping and multi-select are implemented. Follow-up
  ticket created to add search once M1.2's list UI lands.
- The wireframe's "current-exercise band" that swaps to the newly selected exercise
  with per-set inputs belongs to M2.4 (per-set logging); this ticket only makes added
  exercises appear as groups on the session screen.

### Notes for dependent tickets
- Add exercises via `addExercisesToSession(sessionId, number[])` from
  `@/data/sessions` (merge + dedupe, idempotent, throws if the session is gone), then
  invalidate `activeSessionQueryKey`. The active session now carries
  `exerciseIds: number[]` (add-order) on `ParsedSession`.
- The active-session exercise list is `session.exerciseIds` (not derived from sets).
  M2.4 logs sets against an already-added exercise: write sets via
  `updateSessionSets(id, sets)` whose `exerciseId` is one of `session.exerciseIds`,
  then invalidate the active key; `buildExerciseGroups` re-associates them.
- Picker route is `router.push('/exercise-picker')` (no params; reads the single
  active session). M2.5 (edit/delete set) and M2.4 operate per existing group.
- `summarize()` in `session.tsx` still derives `exerciseCount` from logged sets, so an
  added-but-unlogged exercise is not yet counted in the finish summary; M2.7 should
  decide whether to count membership (`exerciseIds`) instead.

## M2.2: Start session + active-session screen (2026-06-05) shipped, branch `task/m2-2-start-session`

### Deliverable
US-2 entry point and screen. The Training tab's primary button starts a workout
(creates an active `sessions` row via M2.1's data layer) or resumes the existing
one, then pushes a new `/session` route: an active-session screen that shows a live
`mm:ss` timer in the header, the session's exercises grouped from its logged sets
with per-set chips, an empty state before any exercise is added, and a Finish
button. Stacked on M2.1's `sessions` table + `src/data/sessions.ts` seam.

### Files
New:
- `src/app/session.tsx` , active-session screen registered as a root `Stack.Screen`.
  Reads `useActiveSession()`; groups sets by exercise (first-appearance order),
  resolves names off the cached catalog (`useExercises()`); live timer via a
  `useElapsed(startIso)` hook; `handleFinish` computes a `SessionSummary` from the
  logged sets, calls `finishSession`, invalidates the active + history query keys,
  and pops back.

Modified:
- `src/app/(tabs)/index.tsx` , Training screen start/resume entry point
  (`startOrResumeSession` → invalidate active key → `router.push('/session')`);
  button label reflects active vs. none.
- `src/app/_layout.tsx` , registered the `session` route on the root Stack (non-tab
  routes must be root `Stack.Screen`s or `router.push` silently fails).
- `src/data/sessions.ts` , added `startOrResumeSession()` (resume the active session
  if present, else `createSession()`), so starting is idempotent.

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Pure JS/RN change, no native module, so no `expo run:ios` rebuild.
Typed routes (`.expo/types/router.d.ts`, gitignored/generated) were regenerated by
briefly booting the dev server so `'/session'` typechecks. feature-reviewer-logic
findings triaged: exhaustive `setChipLabel` guard, stable `headerLeft`, `startIso`
-gated interval, and `key={set.order}` applied; the "silent swallow" findings did
not apply (`try/finally` re-raises, and `finally` is required so the start button
re-enables while HomeScreen stays mounted under the pushed screen).

### Patterns adopted
- Active-session UI derives the exercise list from the session's `sets` (group by
  `exerciseId`, first-appearance order) rather than a separate exercise list, matching
  M2.1's single-table JSON-`sets` model. Add-exercise (M2.3) and per-set logging
  (M2.4) will populate those sets.
- Async screen handlers use `try { … } finally { setBusy(false) }` (no swallowing
  catch): errors propagate, and the busy flag always resets because the pushed-onto
  screen stays mounted.

### Deviations from plan
- The ticket prose mentions "surface the add-exercise and finish entry points." Only
  Finish is wired (M2.7 owns the richer finish/summary flow; this screen does a
  minimal correct finish: summary computed from sets via `finishSession`). The
  add-exercise entry point is deliberately omitted rather than shipped as a dead
  button, since its target screen is M2.3; the empty state names it as the next step.
- Close affordance is a header-left "Close" (pops back, session stays active and
  resumable per M2.6), not the wireframe's `✕` circle. Steppers / Log-Set CTA from
  the wireframe belong to M2.4 and are out of scope here.

### Notes for dependent tickets
- Active-session route is `router.push('/session')` (no params; it reads the single
  active session). Start/resume via `startOrResumeSession()` from `@/data/sessions`
  (returns the active id, idempotent), then invalidate `activeSessionQueryKey`.
- M2.3 (add exercise) should append `SessionSet`-less exercises by writing sets, or
  introduce an exercise list on this screen; it will likely add its own entry point
  button here and a route. M2.4 writes sets via `updateSessionSets(id, sets)` then
  invalidates `activeSessionQueryKey`; the screen re-groups automatically.
- M2.7 (finish) may replace `handleFinish`/`summarize` in `session.tsx` with the real
  summary/confirmation flow; the `SessionSummary` shape it persists is the one from
  M2.1 (`completedAt`, `exerciseCount`, `setCount`, `totalVolume`, `totalDurationSec`).
- M2.6 (resume) is already partly satisfied: an active session survives because it is
  on-disk and `startOrResumeSession()`/`useActiveSession()` re-resolve it on cold start.

## M2.1: Session + set data model (2026-06-05) shipped, branch `task/m2-1-session-data-model`

### Deliverable
Adds the persisted data model for training sessions (the foundation for the whole
M2 train/log flow). A single `sessions` table stores each session's date, its
logged sets as a JSON text column, and a finish summary; an active session is one
whose `summary` is still NULL, so in-progress work survives backgrounding by
construction. Typed queries/mutations are exposed through `src/data/sessions.ts`
with Zod validation at the read boundary. Stacked on M1.1's `db` seam.

### Files
New:
- `src/data/sessions.ts` , Zod schemas for sets (Gym: weight+reps / Cardio:
  durationSec, discriminated on `category`) and the finish summary; parse-at-read
  helpers; `getActiveSession`/`getSessionById`/`getCompletedSessions` queries;
  `createSession`/`updateSessionSets`/`finishSession` mutations; `useActiveSession`
  + `useCompletedSessions` hooks; query keys.
- `src/db/migrations/0002_session_data_model.sql` , `CREATE TABLE sessions`.

Modified:
- `src/db/schema.ts` , `sessions` table + `Session`/`NewSession` types.
- `src/db/migrations/migrations.js` + `meta/_journal.json` , wired m0002.
- `package.json` / `pnpm-lock.yaml` , added `zod@^3.24.1` (JS-only, no rebuild).

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Migration SQL read by hand: pure additive `CREATE TABLE`, every
NOT NULL column (`id`, `date`, `sets`) has a default, `summary` nullable (no
defaultless NOT NULL ADD COLUMN). JS-only change, no native module, so no
`expo run:ios` rebuild. drizzle-kit generate did not prompt (new table is additive,
no TTY wrapper needed); it also auto-updated `migrations.js` + `_journal.json`.

### Patterns adopted
- Sessions persist sets/summary as raw JSON **text** columns (no `{mode:'json'}`,
  no join tables) and validate them with Zod at the read boundary per the
  Domain.md persistence lean; corruption throws (with session id + raw value)
  rather than silently dropping logged work.
- Active vs. completed is encoded by `summary` being NULL vs. set (no extra status
  column); `finishSession` writes the summary to move a session into history.

### Deviations from plan
- The ticket's implementation step 1 listed three tables (session, session-exercise,
  set). Followed the **authoritative technical notes** instead (single `sessions`
  table + JSON `sets` column, "avoid join tables"), which also matches Domain.md.
- Set discriminator is `category` ('Gym' | 'Cardio'), reusing `ExerciseCategory`,
  rather than a separate `kind` field. Cardio duration field is named `durationSec`
  (seconds) for unit clarity. `summary` shape (`completedAt`, `exerciseCount`,
  `setCount`, `totalVolume`, `totalDurationSec`) is defined here for M2.7/M3 to
  populate/read; adjust it in `sessionSummarySchema` if M2.7 needs more.

### Notes for dependent tickets
- Import from `@/data/sessions`. Types: `SessionSet` (discriminated union on
  `category`), `SessionSummary`, `ParsedSession` (row with `sets`/`summary` parsed).
- A `SessionSet` is `{ category, exerciseId, order, ... }` where `exerciseId`
  references `Exercise.id`; Gym adds `weight`+`reps`, Cardio adds `durationSec`.
  `order` is 0-based within the session.
- Active session = the row with `summary === null`; `getActiveSession()` returns it
  (or null). Start one with `createSession()` (returns the new id). M2.4 writes sets
  via `updateSessionSets(id, sets)`; M2.7 finishes via `finishSession(id, summary)`.
  Both throw if the id does not exist.
- Mutations are plain async fns (not `useMutation` wrappers): screens should wrap
  them and invalidate `activeSessionQueryKey` / `sessionHistoryQueryKey` on success.
  History reads via `useCompletedSessions()` / `getCompletedSessions()` (newest first).

## M1.3: Exercise detail screen (2026-06-05) shipped, branch `task/m1-3-exercise-detail`

### Deliverable
Fills in the previously-placeholder `detail` route (US-1): given an exercise `id`
route param, it shows the exercise's name, category, type, and instructions, with
back navigation via the native Stack header. Stacked on M1.1's catalog seam.

### Files
Modified:
- `src/app/detail.tsx` , real detail screen: reads the `id` route param, loads the
  exercise via `useExercise(id)`, renders name/category/type/instructions, sets the
  Stack header title to the exercise name (back button = return to list). Loading,
  not-found, and empty-field states handled.
- `src/data/exercises.ts` , added `useExercise(id)` read seam (shares the cached
  catalog query via `select`, `enabled` off when `id` is missing) and extracted the
  shared `exercisesQueryOptions` (key + `queryFn` + `staleTime: Infinity`).

### Verification
`pnpm typecheck` clean, `expo lint` clean, `pnpm test` (no tests; none added per
project policy). Pure JS/RN change, no native module, so no `expo run:ios` rebuild
needed. Not run on a simulator this round (M1.2 list screen, the navigation entry
point, is not yet on this branch).

### Patterns adopted
- Single-row reads go through a `select` on the shared catalog query rather than a
  second DB query, so list -> detail navigation resolves from cache instantly.
- Detail/non-tab screens use the native Stack header for back navigation and set
  their title via an inline `<Stack.Screen options={{ title }} />` (overrides the
  static title in `_layout.tsx`).

### Deviations from plan
- The wireframe's custom `‹` back button and `✎` edit affordance were not built:
  back navigation uses the native Stack header (satisfies the AC with less code),
  and the edit entry point belongs to US-5 / M4.4 (not on this branch; pushing to a
  non-existent route would silently fail). The "RESOURCES" (Search Google/YouTube)
  rows and hero/media block from the wireframe are out of scope for this AC and were
  omitted. Type is always shown (AC requires all four fields); it falls back to
  "None" when empty, instructions to "No instructions yet.".

### Notes for dependent tickets
- The detail route contract is `router.push({ pathname: '/detail', params: { id } })`
  where `id` is the `Exercise.id` (number, passed as a string param). M1.2's list
  rows must navigate with this `id` param. A bare `/detail` (no id) renders an
  "Exercise not found" state rather than crashing.
- Read a single exercise via `useExercise(id)` from `@/data/exercises` (returns the
  `Exercise | undefined`, `isLoading`/`data`). It is `enabled` only when `id` is
  defined; with `enabled: false` a v5 query stays `pending`, so gate UI on
  `isLoading`, not `isPending`.
- M4.4 (edit) will add the `✎` edit entry point on this screen, routing to the
  edit-exercise form.

## M1.1: Exercise catalog data model + seed (2026-06-05) shipped, branch `task/m1-1-exercise-catalog`

### Deliverable
Adds the `exercises` table (the foundation for US-1) and seeds a curated starter catalog on first launch so the list has both Cardio and Gym entries out of the box. Catalog and custom exercises share one table, distinguished by an `isCustom` flag.

### Files
New:
- `src/db/seed.ts` , curated 10-entry seed (6 Gym, 4 Cardio) + idempotent `seedExercises()` (count-guard, single in-flight promise).
- `src/data/exercises.ts` , typed read seam: `getExercises()` + `useExercises()` React Query hook (`exercisesQueryKey`, `staleTime: Infinity`).
- `src/db/migrations/0001_naive_red_wolf.sql` (+ snapshot/journal) , `CREATE TABLE exercises`.

Modified:
- `src/db/schema.ts` , `exercises` table + `Exercise`/`NewExercise`/`ExerciseCategory` types.
- `src/db/migrations/migrations.js` , wired m0001.
- `src/app/(tabs)/_layout.tsx` , runs `seedExercises()` after migrations succeed; gate now blocks tabs until seeded; seed failures rethrown (no silent failure).

### Verification
`pnpm typecheck` clean, `eslint src` clean, `pnpm test` (no tests; none added per project policy). Migration SQL read by hand: pure additive `CREATE TABLE` (no defaultless NOT NULL ADD COLUMN). Not run on a simulator this round (no native module added; JS-only change).

### Patterns adopted
- Catalog read seam lives in `src/data/exercises.ts` and imports `db` from the `@/data/db` mock seam; screens consume `useExercises()`.
- First-launch seeding runs from the single migration gate in `(tabs)/_layout.tsx`, after `useMigrations` success, and is idempotent + concurrency-safe.

### Deviations from plan
- Seed source: the ticket left the source "undecided". Resolved by shipping a small hand-curated static seed embedded in `src/db/seed.ts` (no remote/external source). Recorded as [[Decisions]] #13.
- `type` column is free-form text (muscle group for Gym, modality for Cardio), surfaced as the detail-screen TYPE chip. `instructions` defaults to `''`.

### Notes for dependent tickets
- Read the catalog via `useExercises()` (or `getExercises()`) from `@/data/exercises`; rows are typed `Exercise` and pre-sorted by `name` ascending. Group by `category` (`'Cardio' | 'Gym'`) client-side for M1.2.
- `Exercise` shape: `{ id, name, category, type, instructions, isCustom }`. Catalog vs custom = `isCustom` boolean.
- M4.x custom-exercise tickets: insert into the same `exercises` table with `isCustom: true`, then invalidate `exercisesQueryKey` so the list refetches.
