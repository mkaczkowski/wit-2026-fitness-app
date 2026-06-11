---
name: notion-board
description: Create and manage Notion task boards via the Notion MCP, create/clone databases, edit schema, build and reconfigure views, and bulk add/update/triage tasks. Run /notion-board <what you want>.
disable-model-invocation: true
---

# Notion task management

Help the user manage tasks in Notion through the Notion MCP server. This skill covers creating a task board from scratch, replicating an existing board's structure, adding/updating tasks, and building views, plus the gotchas already paid for.

## Prerequisite: the MCP must be connected

These tools come from the connected `notion` MCP server and are deferred. Load schemas with `ToolSearch` (e.g. `select:mcp__notion__notion-create-database,mcp__notion__notion-create-view`) before calling them. If no `mcp__notion__*` tools surface, the server is not connected: tell the user to add it (`/mcp`), do not fabricate results.

Core tools:
- `mcp__notion__notion-search` — find pages/databases (`query_type:"internal"`) or users (`query_type:"user"`).
- `mcp__notion__notion-fetch` — read a page/database/data-source by URL or ID. Returns the data source id in a `<data-source url="collection://...">` tag and the SQLite table definition. Always fetch before mutating.
- `mcp__notion__notion-create-database` — create a database from SQL DDL.
- `mcp__notion__notion-update-data-source` — ADD/DROP/RENAME/ALTER COLUMN, rename the data source, or trash it (`in_trash:true`).
- `mcp__notion__notion-create-view` / `mcp__notion__notion-update-view` — create/configure view tabs with the view DSL.
- `mcp__notion__notion-create-pages` / `notion-update-page` — add/edit task rows (pages in the database).

IDs you will reuse: the **database_id** (returned in the `<database url=...>` tag) and the **data_source_id** (`collection://...`). Capture both from the create/fetch response.

## Recipe: create a new task board

1. **Confirm scope** with the user before building (use AskUserQuestion if unclear): which properties, which views, empty vs seeded, and where it lives (omit `parent` → private workspace page; or pass `parent.page_id` for a specific location).

2. **Create the database** with `notion-create-database`. Define columns as a single-quoted-option SQL `CREATE TABLE`. Type syntax: `TITLE`, `RICH_TEXT`, `DATE`, `PEOPLE`, `URL`, `EMAIL`, `CHECKBOX`, `STATUS`, `NUMBER [FORMAT 'dollar']`, `SELECT('opt':color, ...)`, `MULTI_SELECT('opt':color, ...)`, `UNIQUE_ID [PREFIX 'X']`, `RELATION(...)`, `ROLLUP(...)`. Colors: default, gray, brown, orange, yellow, green, blue, purple, pink, red.

   A solid task-tracker schema (proven):
   ```sql
   CREATE TABLE (
     "Task name" TITLE,
     "Status" STATUS,
     "Priority" SELECT('High':red, 'Medium':yellow, 'Low':green),
     "Effort level" SELECT('Small':green, 'Medium':yellow, 'Large':red),
     "Task type" MULTI_SELECT('🐞 Bug':orange, '💬 Feature request':green, '💅 Polish':pink),
     "Due date" DATE,
     "Assignee" PEOPLE,
     "PR" URL,
     "Description" RICH_TEXT
   )
   ```
   - **`STATUS` ships with default options `Not started` / `In progress` / `Done`** (groups To-do / In progress / Complete). If the user wants exactly those, just use `STATUS` and do not re-specify them. Re-fetch afterward to confirm, adjust with `update-data-source` only if they differ.
   - If no `TITLE` column is given, Notion auto-adds a `Name` title column.
   - Add milestone/sprint columns as `SELECT(...)` (e.g. `"Milestone" SELECT('M0', 'M1', ...)`).
   - For a dependency graph, add a self-relation: `"Depends on" RELATION('<ds_id>', DUAL 'Blocks' 'blocks')` (creates both `Depends on` and its synced `Blocks` side). Set it per row with a JSON array of related page URLs.

3. **Build views** with `notion-create-view` (pass both `database_id` and `data_source_id`). `create-database` leaves one auto-created **"Default view"** table; there is **no delete-view tool**, so repurpose it (rename + configure via `update-view`) instead of leaving a dead tab; build your remaining views as new tabs. Common set:
   - `All Tasks` (table) — `SORT BY "Milestone" ASC` + `SHOW ...`
   - `By Status` (board) — `GROUP BY "Status"`
   - `Roadmap` (board) — `GROUP BY "Milestone band"`
   - `Checklist` (list)

4. **Verify**: `notion-fetch` the database; confirm title, every property + its options/type, the views, and that Status options are exactly what was intended.

5. **Report** the database URL to the user.

## View configuration DSL (create-view / update-view `configure`)

The authoritative spec is the MCP resource `notion://docs/view-dsl-spec` (read it with `ReadMcpResourceTool` for the full grammar). Common directives, semicolon- or newline-separated, property names double-quoted:
- `FILTER "Prop" = "value"` (also `!= > < >= <=`, `CONTAINS`, `IS EMPTY`, `IS NOT EMPTY`, `IN (...)`; combine with `AND`/`OR`/`( )`; multiple `FILTER` lines are ANDed)
- `SORT BY "Prop" [ASC|DESC], ...`
- `GROUP BY "Prop"` (required for board views)
- `CALENDAR BY "DateProp"` / `TIMELINE BY "Start" TO "End"`
- `SHOW "A", "B"` (visible props, in order) / `HIDE ...`
- update-view only: `CLEAR FILTER` / `CLEAR SORT` / `CLEAR GROUP BY`

View types: table, board, list, calendar, timeline, gallery, form, chart, map, dashboard.

## Gotchas (already paid for)

- **`FILTER` on a `status`-type property is silently dropped.** The call succeeds but `advancedFilter.filters` comes back `[]`. Filters on `select` properties apply fine (`enum_is`). `GROUP BY` on status works. Workarounds: tell the user to add the status filter by hand in the Notion UI (one click), group by status instead of filtering, or filter an equivalent `select` property. **Always re-fetch and check `advancedFilter.filters` after setting a filter** rather than trusting the success message.
- **No delete-view tool.** `create-database` auto-creates a "Default view" table; repurpose it with `update-view` (rename + reconfigure) instead of leaving a duplicate/dead tab.
- **To trash a whole database**, use `update-data-source` with `in_trash: true` (there is no separate delete tool).
- **Re-fetch after every structural change** to confirm it actually took; Notion MCP can accept and silently ignore unsupported config.
- **`GROUP BY "Status"` on a board always creates `groupBy: "group"` (status-category columns), which silently blocks the "+" add-card button.** The working mode is `groupBy: "option"` (one column per status value), but the DSL has no syntax for it — the MCP tool ignores `CLEAR GROUP BY` + re-apply. Workaround: after creating the board, tell the user to open the view in Notion, click **Group** in the toolbar, and switch from **Group** to **Option** mode. Until they do, the board is read-only for new cards.

## Adding and updating tasks

- Add rows with `notion-create-pages` (parent = the database/data source); set properties matching the schema. For dates use the expanded keys `date:<col>:start` / `:end` / `:is_datetime`. `Task type` / multi-selects take a JSON array of option names; people take an array of user IDs (look them up with `notion-search` `query_type:"user"`).
- For a single richly-templated task (Bug / Feature / Polish with inferred type, priority, effort and a structured page body), use the `/notion-create-task` skill instead.
- For a **backlog of richly-templated tasks**, apply the `/notion-create-task` templates across a `pages` array in **one** `notion-create-pages` call (up to 100 rows), then wire dependency relations in a follow-up pass once the page URLs exist. See that skill's "Batch / backlog mode".
- **Attaching images to a page**: there is no file-upload tool, so images must be reachable by URL , embed `![alt](https://…)` in the page content or set the page `cover`. Local files must be hosted first (e.g. committed to a repo, then the pinned `raw.githubusercontent.com/<owner>/<repo>/<sha>/…` URL). Prefer PNG/JPG for inline images (external `.svg` often won't render); offer SVG as a plain link.
- Edit a task with `notion-update-page`. Do not write to `readOnly` (synced/system-managed) properties.
- Status values are exactly `Not started` / `In progress` / `Done` for the default STATUS property.
