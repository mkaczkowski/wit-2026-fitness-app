---
name: feature
description: Orchestrate a feature or bug fix from a WIT Fitness Planner Notion task
argument-hint: Notion task URL, page ID, or search term (e.g., "https://notion.so/...", "add exercise search")
disable-model-invocation: true
---

# Feature Skill

Six phases (0 through 5), executed in order. Interactive counterpart to the headless `feature-task` skill: one task end to end, asking at each gate.

## Rules

1. Invocation is approval. Never ask "should I proceed?" unless you hit an explicit STOP.
2. Source code at HEAD is ground truth. The Notion task is a snapshot of intent - every specific claim (path, function name, schema field) is a hypothesis to verify before acting.
3. Spec defines WHAT. Codebase defines HOW (naming, location, style, completeness expectation).
4. The in-repo KB at `docs/WIT/WIT Fitness/` is orientation only. When KB and source diverge, trust source.

## Stop conditions

STOP and resolve before continuing if any of these are true:

- **Milestone-shaped task** (4+ distinct deliverables, or multiple sections each with their own acceptance criteria) - split into smaller Notion tasks first (see Phase 0d).
- **Pre-existing dirty working tree** the user has not acknowledged.
- **Quality gate already broken before any change** - surface; don't inherit it as your problem.

## Tracking state across phases

Maintain three lightweight buckets through the run:

- `BASELINE` - head SHA, dirty paths, pass/fail of typecheck/lint/test (0a). Phase 4 diffs against it to separate your failures from pre-existing ones.
- `SCOUTED_TYPES` - file types you've already read a real example of in Phase 3.
- `DEVIATIONS` - append a one-liner whenever the run strays from BLUEPRINT or spec, with the trigger. Used in Phase 5's Notion update.

The later phases also inject these named outputs as `{{...}}` placeholders, each produced once at the phase noted: `KB_ORIENTATION_NOTES` (0b), `REQUIREMENTS_SUMMARY` (0e), `DISCOVERY_FINDINGS` (Phase 1), `BLUEPRINT` (Phase 2), `FEATURE_FILES` (Phase 4c).

---

## Phase 0: Requirements

### 0a. Health check + baseline

Capture once, before fetching anything:

```bash
git rev-parse HEAD
git --no-pager status --porcelain=v1 | cat
pnpm typecheck; pnpm lint; pnpm test
```

> **`rtk` git masking:** the `rtk` hook rewrites bare `git status`, returning `ok ✓` instead of the file list, so a dirty tree looks clean. Always use `git --no-pager status --porcelain=v1 | cat` (or `rtk proxy git status`) for any real status check in this skill. See `docs/WIT/WIT Fitness/Stack Deviations.md`.

Record `BASELINE`: head SHA, dirty paths, and which gates passed/failed. If a gate fails, list the failing paths and STOP - `AskUserQuestion`: fix baseline, accept and proceed (those failures will be ignored at Phase 4), or abort. If the working tree is non-empty, list the paths and ask: acknowledge (won't be committed/stashed), stash, or abort.

### 0b. Orient from KB (main agent)

Read directly - don't delegate orientation:
- `CLAUDE.md` - the architecture + conventions summary, the "never test under `src/app/`" rule, build/test commands.
- `docs/WIT/WIT Fitness/Scaffold Guide.md` - how the plumbing was stood up and why each piece exists.
- `docs/WIT/WIT Fitness/Stack Deviations.md` - pinned versions and the gotchas already paid for.
- `docs/WIT/WIT Fitness/Decisions.md` and `Domain.md` - decisions, open questions, the data model.
- `docs/WIT/WIT Fitness/Agent Knowledge Base.md` if present - append-only gotchas left by prior runs.

There is **no Standards.md** in this repo. Naming conventions (verify against real neighbouring files, do not assume): routes + RNR primitives in `src/components/ui/` use kebab-case; components use PascalCase; everything else (utilities, hooks, helpers, schemas, constants) uses camelCase.

Keep the concrete facts you learned as `KB_ORIENTATION_NOTES` (pinned versions, applicable gotchas, the data model); Phase 1's agent prompts inject them so the explorers verify and locate rather than re-orient.

### 0c. Fetch task

Fetch from `$ARGUMENTS`:
- URL or page ID: `mcp__notion__notion-fetch` directly.
- Search term: `mcp__notion__notion-search` with `query: "$ARGUMENTS"`, `data_source_url: "collection://notion-personal-token"`, `page_size: 10`, `filters: {}`. Then fetch the best match.

> **Notion gotcha:** a FILTER on the `Status` property (a status-type field) is **silently dropped** by the Notion MCP (select filters work). Do not filter by `Status`; read it from the fetched page and filter in-reading. The board's `Agent state` select is the reliable claim guard if you need one.

If Status is already "In progress" or "Done": warn and confirm with `AskUserQuestion`.

### 0d. Detect milestone shape

If the task body has 4+ distinct deliverables or multiple sections each with their own acceptance criteria, STOP. `AskUserQuestion`: split into smaller Notion tasks, run as one large feature, or discovery only first. On split, create the sub-tasks via `mcp__notion__notion-create-pages` against the WIT board (schema in Phase 5b's follow-up template), ask which to anchor on, then **restart Phase 0 from 0c with the new task** - do not carry the milestone's REQUIREMENTS forward.

### 0e. Output REQUIREMENTS SUMMARY

If the objective is unclear, `AskUserQuestion` first.

```
REQUIREMENTS SUMMARY
====================
Notion task: <name> (<URL>)
Page ID: <id>
Task type: <Bug | Feature request | Polish>
Milestone: <M1-M4 if set>
Priority / Effort: <priority> / <effort>
Feature objective: <1-2 sentences>
Technical requirements:
  - ...
Acceptance criteria:
  - <or "Not specified -- infer from codebase patterns">
Spec claims to verify: <every specific path/function/field named in the task>
Gaps: <what the spec does not cover>
Baseline: head=<sha>, typecheck=<pass|fail>, lint=<pass|fail>, test=<pass|fail>, dirty=<paths or "clean">
```

If the task names specific files or code: warn that they may be stale.

### 0f. Express path (small fixes)

If the task is a single-file bug fix, typo, or mechanical change with clear acceptance, skip Phase 1's explorer agents and Phase 2's Plan agent. Go straight to Phase 3 with a 3-line plan: file, change, verification. Reviewer count drops to one (`feature-reviewer-logic`) at Phase 4. Phase 5 unchanged.

On this path the 3-line plan stands in for `BLUEPRINT`: Phase 3 runs it as a single build step, and Phase 4c's `feature-reviewer-logic` receives it as `{{BLUEPRINT}}`. There is no `DISCOVERY_FINDINGS` and no cross-model blueprint review.

`AskUserQuestion` to confirm the express path: "This looks small. Skip discovery + blueprint?" Options: "Yes (Recommended)", "No, run full flow".

---

## Phase 1: Discovery

Send **1 message** with **2 Agent calls in parallel**.

**Agent 1 -- Patterns** (`subagent_type: "Explore"`):

```
WIT Fitness: wit-fitness (single Expo SDK 56, iOS-only app; src/)
Stack: Expo Router, React Native, NativeWind v5 + Tailwind v4, Drizzle ORM + expo-sqlite, TanStack Query, Zod

REQUIREMENTS (named files/functions are unverified hypotheses):
{{REQUIREMENTS_SUMMARY}}

Already-known facts (don't re-research; verify only if explicitly contradicted):
{{KB_ORIENTATION_NOTES}}

1. For each "Spec claim to verify": "EXISTS at <path>" | "NOT FOUND, closest: <path>".
2. Find 2-3 existing files most similar to what the feature needs.
3. For each file type the feature requires (screen/route, component, hook, schema, migration, util): naming convention, directory, import/export style - from real examples.
4. Concise - paths + 1-line reason.
```

**Agent 2 -- Integration** (`subagent_type: "Explore"`):

```
WIT Fitness: (single Expo SDK 56, iOS-only app; src/)
Stack: Expo Router, React Native, NativeWind v5 + Tailwind v4, Drizzle ORM + expo-sqlite, TanStack Query, Zod

REQUIREMENTS (named files/functions are unverified hypotheses):
{{REQUIREMENTS_SUMMARY}}

Already-known facts:
{{KB_ORIENTATION_NOTES}}

1. Bucket every relevant file:
   - MUST-MODIFY: code that breaks or behaves wrong if untouched.
   - LIKELY-MODIFY: probable but uncertain - flag the uncertainty.
   - REFERENCE-ONLY: similar/related, not edited.
   Do not inflate MUST-MODIFY.
2. Find 1-2 similar completed features. List the COMPLETE file set per feature (schema, migration, hook, screen, integration, tests). This is the completeness expectation.
3. Shared utilities/hooks available for reuse (src/lib/, src/data/, src/components/).
4. Integration points (Expo Router root Stack.Screen vs (tabs), tab bar, providers in src/app/_layout.tsx, barrels, type registries) - show the existing pattern.
5. Test utilities or fixture factories that need extending.
6. Concise. Absolute paths only.
```

Consolidate and output:

```
DISCOVERY FINDINGS
==================
Spec claims:
  - "X" -- EXISTS at <path> | RENAMED to <path> | NOT FOUND, closest: <path>

Naming patterns: routes / components / hooks / schema / migrations / tests
Import/export conventions: ...

Files to modify (must):     - <path> -- <change>
Files to modify (likely):   - <path> -- <why uncertain>
Files to create:            - <path> -- <purpose>
Reference only:             - <path> -- <why useful>
Reusable:                   - <path> -- <what it provides>
Integration points:         - <path> -- <what to wire>
Completeness expectation (from <similar feature>): <type>: <example path>

Risks: <stale claims, missing integrations, conflicts with constraints, or "None">
```

**Contract gaps pass.** Before the Scope question, list every spec ambiguity that materially shapes the blueprint and resolve each with a single `AskUserQuestion` *now* (resolving them after Phase 2 forces blueprint rewrites). Examples: AND vs OR for multi-chip filters; fallback for missing/unmapped data; RNR-CLI vs hand-rolled vs native primitive.

If a Risk creates a real conflict (e.g. an acceptance criterion can't be met given current state), surface it as a separate `AskUserQuestion` *before* the Scope question.

`AskUserQuestion` (header: `Scope`): "Scope look right?"
- "Proceed (Recommended)"
- "Narrow scope"
- "Broaden scope"

STOP. Wait.
- Proceed → Phase 2.
- Narrow → multiSelect domain areas; filter; re-output; continue.
- Broaden → re-run Phase 1 wider.

---

## Phase 2: Architecture

Send **1 Agent call** (`subagent_type: "Plan"`):

```
WIT Fitness architect. Single Expo SDK 56, iOS-only app (src/).
Stack: Expo Router, React Native, NativeWind v5 + Tailwind v4, Drizzle ORM + expo-sqlite, TanStack Query, Zod (schemas live in-app, e.g. src/lib/ or co-located - there is no separate domain package).
Conventions: CLAUDE.md + docs/WIT/WIT Fitness/Scaffold Guide.md. Source at HEAD is ground truth.

REQUIREMENTS:
{{REQUIREMENTS_SUMMARY}}

DISCOVERY:
{{DISCOVERY_FINDINGS}}

Produce a blueprint:

### 1. Inferred Requirements
Explicit + what the codebase implies must exist (from similar features). Infer missing acceptance criteria from patterns.

### 2. Architecture Decision
One chosen approach. Rationale. What was ruled out and why.

### 3. Component Design
For each file to create/modify: exact path (follow discovery naming), responsibility, key dependencies, interface shape (props/hook signature/schema).

### 4. Data Flow
Entry to output: query/mutation, validation, hook composition, component chain, navigation. Note: non-tab routes (detail, session, summary) must be root `Stack.Screen`s or `router.push` silently fails inside the tabs.

### 5. Build Sequence
Ordered, each step independently typecheckable:
1. Zod schemas → 2. DB schema + migration → 3. Data hooks → 4. UI components → 5. Screen/route → 6. Integration wiring → 7. Tests
For each step: list files to create or modify.

For steps 4-5 (UI components, screen/route) use `/ui` for tokens, spacing/typography scales, shared components in `src/components/ui/`, and the component-extraction rule. `/ui` owns the look-and-feel bar.

For step 7 use `/testing`. Write tests for: (a) **algorithms** - any pure function with non-trivial logic, parsing, or invariants (not just math; URL builders, param parsers, cycle math all qualify); (b) **every new data hook** (cache key, mutation, rollback); (c) **non-obvious Zod schemas**; (d) a **smoke render** for a route composing ≥2 data hooks with a non-trivial branch. If the feature adds or touches one of these, the test is part of the feature, not optional. Skip UI strings, layouts, pass-throughs, and never pad coverage. `/testing` owns the category bar and the how.

**Maestro:** Maestro is NOT set up in this repo (no `.maestro/`). If the feature has a persistence AC (survives relaunch) or a new screen flow Jest cannot reach, do NOT silently invent a Maestro step - flag that scaffolding `.maestro/` + a Maestro CLI dependency is required, and otherwise rely on the iOS-sim manual verification in Phase 4e.

**Before writing step 5 (screen/route):** list every `testID` the smoke render (and any future Maestro flow) will drive. Add them to the Component Design now - retrofitting testIDs after the screen is written is the most common miss. For any `Pressable` that wraps a list row, add `accessible={false}`.

If a screen mounts an RNR primitive that pulls Reanimated (Dialog, DropdownMenu, Tabs, Select, Tooltip, Popover), its test needs the per-file Reanimated stub. Don't design the stub here - just flag which screens need it. `/testing` owns the stub pattern and the `__mocks__` seams.
```

Validate before outputting as `BLUEPRINT`:
- Every path follows DISCOVERY naming conventions.
- Every DISCOVERY integration point appears in the blueprint.
- Step 7 lists every algorithm (parsing, URL building, math, invariants) as a test candidate - not just data hooks and Zod schemas.
- Step 5 lists every `testID` required by the smoke render.
- No TBD / TODO - resolve inline.

Then output the validated result as `BLUEPRINT`.

### Cross-model blueprint review (interactive only)

After the blueprint validates, get a cross-model second opinion on it before the gate. The Phase 0f express path and the headless `feature-task` skill skip this.

Spawn **1 Agent call** (`subagent_type: "cursor-reviewer"`) with the blueprint as the prompt (the scripts inject WIT stack context):

```
Review this software architecture blueprint. Do NOT modify files.
Find: logical gaps, unstated assumptions, missing error handling or edge cases, overcomplexity (simpler approach?), feasibility risks, and build-sequence ordering issues.
Report each finding with severity (critical/high/medium/low), the blueprint section, the issue, and a suggested fix.

THE BLUEPRINT:
{{BLUEPRINT}}
```

Apply findings before the gate:
- **Critical / High** → fix the blueprint, re-output the corrected `BLUEPRINT` block, append to `DEVIATIONS`.
- **Medium / Low** → note inline.
- A finding the reviewer and your own validation both raise → high-confidence, prioritise it.

If the agent returns an error, note one line and continue (never blocks the gate).

`AskUserQuestion` (header: `Blueprint`): "Blueprint ready. Proceed?"
- "Implement it (Recommended)"
- "Too large -- trim it"
- "Show me the files I'm touching first"

STOP. Wait.
- "Implement it": update the Notion task to "In progress" via `mcp__notion__notion-update-page` (`update_properties`, `Status: "In progress"`); then Phase 3.
- "Too large": multiSelect build steps to defer; revise; re-ask.
- "Show me the files": print current content of each file in "Files to modify"; re-ask.

---

## Phase 3: Implementation

For each step in the BLUEPRINT build sequence, output `Step N/M: <name>`, then:

1. **Scout** - if this file type isn't in `SCOUTED_TYPES`, glob a similar existing file and read it. Add the type.
2. **Read** - read every existing file you'll modify before editing. If it differs from the blueprint, adjust the edit to match reality (and append to `DEVIATIONS` if the approach changes).
3. **Implement** - write/edit following the blueprint, the scouted pattern, and current file state.
4. **Typecheck** - `pnpm typecheck` after each step (single app - no per-package filter). Fix errors before the next step.

Lint runs once at Phase 4 - don't lint per step.

Escalate via `AskUserQuestion` only when neither codebase nor blueprint resolves a decision. Append every escalated decision to `DEVIATIONS` with the user's choice.

If a Drizzle schema changes: fix the schema, then regenerate the migration with `drizzle-kit generate`. Never patch the migration file directly. Two gotchas (both in `docs/WIT/WIT Fitness/Stack Deviations.md`):
- **`drizzle-kit generate` needs a TTY** - it errors `Interactive prompts require a TTY terminal` in a non-interactive shell. Wrap it with `expect` to auto-press Enter.
- **NOT NULL without a default** - `ALTER TABLE … ADD … NOT NULL` with no DEFAULT is the canonical runtime-only failure (passes typecheck, lint, and Jest; crashes on any device with existing rows). Pair every `.notNull()` with a `.default(...)` / `.$defaultFn(...)`.

**Read the generated `.sql`** before continuing (rename vs add+drop, NOT NULL defaults).

**Cross-codebase impact check** (after all steps, before Phase 4): for each renamed/changed function or type, run `rg "<symbol>" src/ -l --glob "*.ts" --glob "*.tsx"` and update non-blueprint callsites if the interface changed.

**RNR CLI step gate.** If the build sequence runs the React Native Reusables CLI to add a component, immediately after the install:

1. `ls src/components/ui/` to confirm what landed (the CLI may add transitive primitives like `icon.tsx`, `native-only-animated-view.tsx`).
2. `pnpm typecheck`. RNR templates target NativeWind v4; on v5 the generated file may need patching. **Correct pattern:** `import { styled } from 'nativewind'` used as a module-level HOC (`const IconImpl = styled(Base, {...})`). `cssInterop` does not exist in this version - if a generated file imports it, replace with `styled`. See `docs/WIT/WIT Fitness/Stack Deviations.md` for the exact pattern and the required Jest mock.
3. Some RNR components require peer deps the CLI does not install (e.g. `lucide-react-native` for `icon.tsx`). Add them now; they typecheck early.

**Native-module rebuild.** Adding any native module (`expo-video`, `expo-keep-awake`, `react-native-svg`, an RNR transitive native dep, etc.) requires a full rebuild, not a JS reload - the native code won't link otherwise. CocoaPods is broken under Homebrew on this Mac; use the user-gem PATH (see `CLAUDE.md` / `docs/WIT/WIT Fitness/Stack Deviations.md`):

```bash
pnpm exec expo run:ios
```

---

## Phase 4: Quality Gate

### 4a. Workspace gates vs baseline

```bash
pnpm typecheck
pnpm lint
pnpm test
```

For each gate:
- If `BASELINE.<gate>` was `pass` and now fails → regression you introduced. Fix.
- If `BASELINE.<gate>` was `fail` and still fails → diff failing paths against the baseline log. Fix only paths in `git --no-pager diff --name-only HEAD` or new symbols. Don't adopt pre-existing breakage.
- If both pass → continue.

Fix by root cause. One cluster at a time. After 2 failed attempts on a cluster: read the failing code and its dependencies before retrying. Never suppress errors or weaken assertions.

### 4b. Working-tree drift check

`git --no-pager status --porcelain=v1 | cat` (bare `git status` is masked by `rtk`, see Phase 0a). Compare to `BASELINE.dirty_files`. If new paths appear that you didn't write and aren't expected build artifacts (generated migrations, `.tsbuildinfo`, lockfile churn from a dependency you deliberately added): STOP, surface via `AskUserQuestion`, exclude from your commit.

### 4c. Code review

Mark new files intent-to-add so reviewers see them (untracked files miss `git diff HEAD`): `git add -N <new feature files>`.

Scope reviewers to feature size - count `git --no-pager diff --name-only HEAD`:
- ≤ 5 files → 1 reviewer (`feature-reviewer-logic`).
- ~6-15 files → 2 reviewers (logic + quality).
- larger → all 3 in parallel.

Give each reviewer `{{FEATURE_FILES}}` plus the context below; they read those files and run `git --no-pager diff HEAD | cat` themselves. Keep scope to feature files; outside-scope findings are baseline-drift noise.

```
feature-reviewer-reuse:    {{DISCOVERY_FINDINGS}} + {{FEATURE_FILES}}
feature-reviewer-logic:    {{REQUIREMENTS_SUMMARY}} + {{BLUEPRINT}} + {{FEATURE_FILES}}
feature-reviewer-quality:  {{FEATURE_FILES}}
```

### 4d. Findings rubric

- **Critical** → fix before continuing.
- **High** → fix before commit. If rejecting, append rationale to `DEVIATIONS`.
- **Medium** → fix it OR open a follow-up Notion task (Phase 5b template). Record either path in `DEVIATIONS`.
- **Low** → skip.

Findings about files outside the feature scope → ignore (reviewer noise from baseline drift).

If review changed code: re-run `pnpm typecheck`. Re-run the full workspace gates only if the change was non-trivial.

### 4e. Manual verification (iOS sim)

Required if the feature touches UI/routes, generates a new Drizzle migration, or adds an RNR primitive - these produce runtime failures invisible to typecheck/lint/Jest.

`AskUserQuestion`: "Verify on iOS sim before closing?" Options: "Yes, I'll test now (Recommended)", "Already tested", "Skip - no runtime path changed". On "Yes", pause for the user; record their finding in `DEVIATIONS`.

---

## Phase 5: Finalize

Output:

```
IMPLEMENTATION SUMMARY
======================
Task: <name> (<URL>)
Files changed: <count> (list paths)
Deviations from plan: <DEVIATIONS, or "None">
Follow-up Notion tasks: <URLs, or "None">
Manual verification: <iOS result, or "Not applicable">
KB drift noticed: <or "None">
```

`AskUserQuestion` (header: `Finalize`): "How to finalize?"
- "Open a PR and update task (Recommended)"
- "Commit + push only (no PR)"
- "Re-run checks first"
- "Show me the diff"

STOP. Wait.
- Open-a-PR → 5a, 5b (Agent state: In review), 5c.
- Commit+push only → 5a (stop after push), 5b (PR url empty, Status In progress).
- Re-run → re-run Phase 4 (max 2 re-runs), back to summary.
- Diff → `git --no-pager diff HEAD`; re-ask without this option.

### 5a. Branch, commit, push, PR

Decide the branch first: if on `main`, create a `task/<ticket-id-or-slug>` branch (uncommitted Phase 3 changes follow you across `git switch -c`). If already on a feature branch (e.g. `m2`), commit there - do **not** branch again unless the user asks. Never commit or push to `main`.

```bash
git switch -c task/<ticket-id-or-slug>   # only when currently on main
git add <specific files -- never git add .>
git commit -m "<type>(<scope>): <description>"
git push -u origin HEAD
gh pr create --title "<task name>" --body "<links the Notion task + summary>"
```

Conventional commit (`feat(log): add exercise search`, `fix(db): correct migration`). End the commit message with the required trailer:

```
Co-Authored-By: Claude Opus 4.8 (1M context) <noreply@anthropic.com>
```

End the PR body with:

```
🤖 Generated with [Claude Code](https://claude.com/claude-code)
```

Capture the PR URL from `gh pr create`.

### 5b. Update Notion task

Set `PR` to the PR URL and `Agent state`/`Status` per the board:
- PR opened → `Agent state: "In review"`, leave `Status: "In progress"` (the human flips `Status` to `Done` after merging).
- Commit+push only (no PR) → leave `PR` empty, `Status: "In progress"`.

```
mcp__notion__notion-update-page
  page_id: <from Phase 0>
  command: "update_properties"
  properties:
    Status: "In progress"
    Agent state: "In review"        # only when a PR was opened
    PR: "<PR URL>"                   # only when a PR was opened
```

Add a Notion comment with the PR link and a one-line summary via `mcp__notion__notion-create-comment`.

Append an implementation log to the task body **only** if there are deviations or follow-up tasks worth recording - otherwise skip the body update.

```
mcp__notion__notion-update-page
  page_id: <from Phase 0>
  command: "insert_content"
  position: { type: "end" }
  content: <markdown below>
```

```markdown
## Implementation log - <YYYY-MM-DD> (PR <url>)

### Deviations from original plan
- <what changed vs blueprint or spec> - trigger: <what caused it>

### Follow-up Notion tasks created
- <Task title> - <Notion URL>
```

**Follow-up task template** (used by Phase 0d split, Phase 4d Medium findings, and the log above). Create via `mcp__notion__notion-create-pages` against the WIT board (`data_source_id: "notion-personal-token"`):

```
properties:
  Task name: "M# - <clear, actionable title>"      # prefix with the milestone if known
  Status: "Not started"
  Milestone: "M1" | "M2" | "M3" | "M4"             # if known
  Milestone band: "MVP"
  Priority: "High" | "Medium" | "Low"
  Effort level: "Small" | "Medium" | "Large"
  Task type: "[\"💬 Feature request\"]"            # multi-select; exact option names (🐞 Bug / 💬 Feature request / 💅 Polish)
  Description: "<1-2 sentence summary>"
content: "<short body - do not duplicate the Description>"
```

If a create fails with an unknown-option error, re-fetch the board schema to confirm current option names (they can change), then retry. Do not silently swallow the error.

### 5c. KB sync

`AskUserQuestion` (header: `KB sync`): "Run /kb-update now?"
- "Yes (Recommended)"
- "Defer"

Default to running it. `/kb-update` targets the in-repo KB at `docs/WIT/WIT Fitness/`.
