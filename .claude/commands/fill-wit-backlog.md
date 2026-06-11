---
description: Fill the WIT Fitness Planner Notion backlog with implementation-ready Phase 1 tasks from the Project Brief + wireframes, then attach per-screen mockups and layout specs.
---

# Fill the WIT Fitness Phase 1 backlog

Populate the **WIT Fitness Planner** Notion database with an implementation-ready Phase 1 backlog
derived from the docs below, then attach the matching wireframe to each screen-backed task. Work
through the Notion MCP (`mcp__notion__*`); if those tools are not connected, stop and say so (`/mcp`).

## 1. Read first (authoritative inputs)
- `docs/WIT/WIT Fitness/Project Brief.md` , user stories, **Success metrics** (milestone split), scope
- `docs/WIT/Excalidraw/WIT Fitness — iOS Wireframes.excalidraw.md` , the screens
- `docs/WIT/WIT Fitness/Domain.md` , **data model (source of truth for tables)**
- `docs/WIT/WIT Fitness/Decisions.md` , open questions / blockers
- `docs/WIT/WIT Fitness/Stack Deviations.md` + `Scaffold Guide.md` + `CLAUDE.md` , how to build here

## 2. Target database
Resolve the **WIT Fitness Planner** DB (`notion-search` → `notion-fetch` its `data_source_id` + the
live schema). Ensure the `Milestone` select has exactly **M1, M2, M3, M4** (ALTER it if not). Map
the Success-metrics groups: **US-1 → M1, US-2 → M2, US-3 → M3, US-4 + US-5 → M4**. Every Phase 1
task gets `Milestone band = MVP` and `Status = Not started`. **Map only properties that exist in the
fetched schema, using its exact option names.**

## 3. Task breakdown
One task per discrete unit of work from each story's "Implied work", separating **data-model** tasks
from **screen / behaviour** tasks. Phase 1 ≈ 18 tasks:
- **M1 (US-1):** catalog data model + seed · list screen (category groups + search) · detail screen · search empty state
- **M2 (US-2):** session + set data model · start + active-session screen · add exercises · per-set logging (Gym weight+reps / Cardio duration) · edit & delete set · resume after background/cold start · finish → summary → history
- **M3 (US-3):** history list (newest-first + metrics) · read-only session detail · history empty state
- **M4 (US-4/US-5):** create-exercise form (+ Zod) · persist custom + distinguish from catalog · add-exercise entry point · edit exercise (reuse create form)

## 4. Per task , Notion properties
- `Task name`: `"M# — <clear, actionable title>"`
- `Status`: `Not started` · `Milestone`: M1–M4 · `Milestone band`: `MVP`
- `Priority`: `High` for the core path; `Medium` for nice-to-haves (empty states, entry points)
- `Effort level`: `Small` (one file / UI tweak) · `Medium` (multi-file / new component) · `Large` (system)
- `Task type`: `["💬 Feature request"]` (multi-select; exact option names from the schema)
- `Description`: 1–2 sentence summary (not duplicated in the body)
- `Depends on`: link prerequisite tasks (model-first ordering). If the schema lacks a dependency
  relation, add a self-relation first: `ADD COLUMN "Depends on" RELATION('<ds_id>', DUAL 'Blocks' 'blocks')`.

## 5. Per task , page body (Feature-request template)
- **Current State** , `N/A — new feature` + what it depends on
- **Implementation** , numbered steps
- **Repo & technical notes** , *where it lives* (concrete paths from §6) + the named Stack-Deviations
  gotchas that apply + the data model (model tasks only) + any deps to add at pinned versions
- **Dependencies** , blocked-by line + any open decision
- **Acceptance Criteria** , lifted from the brief's Success-metrics checklists; include
  "renders correctly in dark mode" for screens. **Do not add unit-test criteria by default.**

## 6. Project facts to embed (so tasks are build-ready)
- **Routing:** file-based under `src/app/`; non-tab routes (detail, session, session-detail, summary)
  must be **root `Stack.Screen`s** or `router.push` silently fails inside the tabs. `@/*` → `src/*`.
- **Data:** Drizzle schema in `src/db/schema.ts`; migrations in `src/db/migrations` via `drizzle-kit`
  (run with the expect-TTY wrapper; **read the generated `.sql` before committing**; pair every
  `.notNull()` with a `.default(...)` , NOT NULL migration crash). Drizzle instance + Jest mock seam:
  `src/data/db.ts` (mock this, never `expo-sqlite`). React Query: `src/data/query-client.ts`.
- **Data model (Domain.md):** `Exercise`(id, name, category 'Cardio'|'Gym', type, instructions,
  **isCustom**); `Session`(id, date, **sets JSON**, summary); `Set`(exerciseRef, order,
  weight+reps | duration). Lean: **JSON text column + Zod at the read boundary**; avoid join tables.
  Custom exercises = same `exercises` table with an `isCustom` flag.
- **Styling:** NativeWind v5 `className` + tokens in `src/global.css` / `src/lib/theme.ts`
  (dark mode via `@media (prefers-color-scheme: dark)` + `@theme inline`; use `styled`, not `cssInterop`).
- **UI:** React Native Reusables in `src/components/ui/` (`Button`, `Text`); **use the
  `text-input.tsx` wrapper, never raw `react-native` TextInput** (the `path.split` crash gotcha).
- **Forms (M4):** add `react-hook-form@^7.54.2`, `@hookform/resolvers@^3.10.0`, `zod@^3.24.1`
  (JS-only , no `expo run:ios` rebuild). Validate with a **shared Zod schema reused by create + edit**.
- **iOS-only:** no Android/Web code paths. Adding a native module requires `expo run:ios` (Phase 1 has none).

## 7. Scope & open decisions
- Stick to the brief's Phase 1. Treat wireframe-only elements (Notes, Media/photos+video, resource
  links, history range filter) as **out of Phase 1 scope** , mention them, don't create tasks for them.
- Flag as blockers: (a) exercise **catalog seed source** [OPEN in Decisions.md]; (b) custom-exercise
  identification [lean: `isCustom` flag, per Domain.md].

## 8. Definition of Done (state once; don't repeat per task)
`pnpm typecheck`, `pnpm lint`, `pnpm test` green · no data loss on backgrounding/restart · dark mode
correct on all Phase 1 screens · empty states handled (no history, no search results, session with no sets).

## 9. Attach wireframes (per screen-backed task; data-model tasks get none)
- The Excalidraw scene uses only `rectangle` / `ellipse` / `text`, so render each phone screen to a
  flat **PNG + SVG** without a browser: decompress the `compressed-json` block with **lz-string**,
  emit SVG (rect/ellipse/text → `<rect rx>`/`<ellipse>`/`<text>`, `strokeColor` is the text colour),
  rasterise at 2× with `rsvg-convert`. Screens: exercise-list, exercise-detail, active-workout (+ a
  log-set variant), workout-summary, history, new-exercise, edit-exercise.
- **Notion MCP has no file upload** , host the images: commit the PNG+SVG under
  `docs/WIT/Excalidraw/exports/` and push, then embed **pinned-SHA** `raw.githubusercontent.com/<owner>/<repo>/<sha>/…` URLs.
- Append to each relevant task: a `## Wireframe` image (`![alt](png-url)`) + an "Open vector SVG" link,
  and a bulleted `## Wireframe & layout spec` (component → position, size, colour, font, derived from
  the scene), prefaced with: **"Not a final spec , directional, don't match pixel-for-pixel."**

## 10. Report
Confirm the task count + a per-milestone summary + the database link.
