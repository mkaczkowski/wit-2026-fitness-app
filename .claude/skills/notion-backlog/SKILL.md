---
name: notion-backlog
description: Turn a project brief/spec (and optional design mockups) into an implementation-ready backlog in a Notion database , milestone/phase-grouped tasks with dependencies, technical notes, and optional per-screen wireframes. Run /notion-backlog <spec path(s) + target board>.
argument-hint: '<source brief/spec path(s), target database, and optional design/wireframe file(s)>'
disable-model-invocation: true
---

# Create a Notion backlog from a spec

Turn one or more source documents (a brief, PRD, or spec , plus any project-context docs and design files) into a full **implementation-ready backlog** in a Notion database: many tasks, grouped into milestones/phases, each carrying enough detail to start building, with dependency links and optional per-screen mockups.

This skill orchestrates the batch and delegates the mechanics to its siblings:
- **`notion-create-task`** , per-task type/priority/effort inference, page-body templates, property mapping, implementation-ready sections, image attaching, and batch mode.
- **`notion-board`** , MCP setup + tool list, schema/relation DDL, views, and the Notion gotchas (status filter, relations, re-fetch-to-confirm).

**Nothing here is project-specific.** Which documents to read, the milestone/phase grouping, the data model, repo conventions/pitfalls, the target database, and scope rules all come from `$ARGUMENTS` and the documents the caller points you at. Do not assume a stack, file paths, or milestone names; if a needed input is missing, ask.

**Input:** `$ARGUMENTS` , typically the source spec path(s), the target database (name or "ask"), and optionally design/wireframe file(s) and project-context docs (data model, conventions, decisions / open questions).

## Step 0: Resolve inputs and the target database

1. **Read the source material the caller named:** the brief/spec, plus any context docs they point to (data model / domain, conventions + known pitfalls, decisions / open questions, design or wireframe files). If the caller hasn't said which section defines the milestone/phase split or where the data model lives, ask , don't guess.
2. **Resolve the target database** as `notion-create-task` Step 0 does: use the named DB, or `notion-search` (`query_type:"internal"`) and ask when ambiguous; then `notion-fetch` it for the `data_source_id` and live schema (exact property + option names). See `notion-board` for the tool list and MCP-not-connected handling.
3. **Reconcile the grouping property.** The spec's milestone/phase labels may not match the board's `Milestone`/phase select options. Confirm with the user, then `update-data-source` (`ALTER COLUMN`) to set the option set if they want it changed, and map the spec's groups → those options.

## Step 1: Derive the work breakdown

- Use the section the caller designates (e.g. "Success metrics", "Milestones", "Phases") as the grouping authority; map each group to a milestone/phase option.
- Split each story/requirement's implied work into **one task per discrete unit**. Separate **foundation / data-model** tasks from **feature / screen / behaviour** tasks (the former usually block the latter).
- Honour scope boundaries the spec draws (out-of-scope items, deferred platforms): mention them in the relevant task, don't create tasks for them.

## Step 2: Properties per task

Follow `notion-create-task` Step 1 (infer type/priority/effort) and Step 4 (map only properties that exist; exact option names):
- Title prefixed with the phase/milestone (e.g. `"<M#> — <clear, actionable title>"`).
- `Status` default (usually `Not started`); milestone/phase + band/track selects when present; `Priority` (High for the core path, lower for nice-to-haves); `Effort level`; task-type multi-select; a 1–2 sentence `Description`.
- A dependency relation (e.g. `Depends on`), set in Step 4.

## Step 3: Body per task (implementation-ready)

Use `notion-create-task`'s **implementation-ready mode**: pick the body template by type and, between `## Implementation` and `## Acceptance Criteria`, include:
- `## Repo & technical notes` , where the code lives (concrete paths/modules from the conventions doc), the named pitfalls/conventions that apply, the relevant data-model shape, and any dependencies to add at pinned versions. **Pull these from the caller's context docs; invent nothing.**
- `## Dependencies` , a "Blocked by …" line + any open decision that gates the task.

Derive **Acceptance Criteria** from the spec's success criteria/checklists. Don't add test criteria unless the spec asks. Keep the added sections tight (bullets, not prose).

## Step 4: Create in batch, then wire dependencies

- Create all rows in **one `notion-create-pages` call** (`pages` array, ≤100) , `notion-create-task` "Batch / backlog mode".
- If the board has no dependency relation and the user wants one, add a self-relation first (`notion-board`: `"Depends on" RELATION('<ds_id>', DUAL 'Blocks' 'blocks')`).
- In a **follow-up pass** (once the pages exist and you have their URLs), set the relation (JSON array of page URLs) to encode model-first ordering; the `DUAL` side auto-fills.

## Step 5 (optional): Attach design mockups

If the caller provided design/wireframe files and wants them attached, per screen-backed task:
- Produce **one image per screen** from the design source (e.g. render an Excalidraw or SVG scene to PNG, or export Figma frames).
- **Host them** , the Notion MCP has no file upload (`notion-create-task` "Attaching a reference image"): commit the images to a repo and embed the pinned `raw.githubusercontent.com/<owner>/<repo>/<sha>/…` URL, or use another hosted URL.
- Append a `## Wireframe` image (+ an optional bulleted layout spec derived from the design), labelled **directional, not final**. Foundation/data-model tasks get no image.

## Step 6: Definition of Done & report

- If the spec defines a quality bar (build/lint/test gates, no-data-loss, accessibility, etc.), state it **once** (in the report or a pinned note), not per task.
- Report the task count, a per-milestone summary, and the database link.

## Examples

- `/notion-backlog from docs/Brief.md (milestones in "Roadmap") into the "Q3 Planner" board` , reads the brief, splits the Roadmap section into milestone tasks.
- `/notion-backlog turn specs/auth-prd.md into tasks on the Engineering board; data model in docs/schema.md, conventions in CONTRIBUTING.md` , implementation-ready tasks grounded in those docs.
- `/notion-backlog from PRD.md + designs/app.excalidraw into the Mobile board, attach screens` , also renders and attaches per-screen mockups.

## Error handling

- **Missing inputs** (no source doc, no clear grouping section, or no target DB): ask the user; do not fabricate a backlog from assumptions.
- **MCP not connected / unknown option / creation failed**: handle as `notion-create-task` Error handling (check `/mcp`, re-fetch the schema, surface raw errors, no silent retry).
