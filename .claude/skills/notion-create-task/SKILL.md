---
name: notion-create-task
description: Create a well-structured Notion task (Bug / Feature request / Polish) with inferred type, priority, and effort plus a templated page body. Run /notion-create-task <title or description>.
argument-hint: '<task title or description>'
disable-model-invocation: true
---

# Create Notion Task

Create a single well-structured task in a Notion database via the Notion MCP. Adapts to whatever board you target: it reads the live schema and only sets properties that exist.

**Input:** `$ARGUMENTS` (task title or description).

For MCP-connection setup, the tool list, and Notion gotchas, see the sibling `notion-board` skill; this skill focuses on authoring one good task and does not restate them.

## Step 0: Resolve the target database

The target is not hardcoded; resolve it every run:

1. If the user named a database (or it is unambiguous from the conversation), use that.
2. Otherwise `mcp__notion__notion-search` (`query_type:"internal"`) for candidate task databases and ask the user to pick when more than one plausibly matches. Do not guess silently.
3. `mcp__notion__notion-fetch` the chosen database to capture both:
   - its **`data_source_id`** (`collection://...`, from the `<data-source url=...>` tag), and
   - its **live schema**: exact property names, types, and option names (especially `Task type` and `Status`).

Use the fetched schema as the source of truth for Step 4. If the MCP is not connected, stop and tell the user (see the `notion-board` skill).

## Step 1: Analyze the task

From the input, determine the following. Infer from keywords; ask only when you cannot infer confidently.

### Task type
- **Bug**: "fix", "bug", "broken", "error", "crash", "issue", "not working"
- **Feature request**: "add", "implement", "create", "new", "enable", "support"
- **Polish**: "improve", "update", "refactor", "clean", "revamp", "tweak", "adjust"

### Priority
- **High**: "critical", "urgent", "blocker", "asap"
- **Medium**: default
- **Low**: "minor", "nice to have", "eventually"

### Effort level
- **Small**: single file, simple change, UI tweak
- **Medium**: multiple files, new component, moderate logic
- **Large**: architecture change, new feature system, many files

## Step 2: Gather context (optional)

Skip by default. Only search the codebase when the user explicitly asks for an implementation-grounded task or references specific files/components. Keep it brief: just enough to name the affected files in the body.

**Implementation-ready mode** , when the caller supplies project context (file paths, conventions, a data model, known pitfalls) or asks for a "ready to start" / "build-ready" task, enrich the body with two extra sections before `## Acceptance Criteria` (see Step 3):
- `## Repo & technical notes` , where the code lives (concrete paths), the specific named pitfalls/conventions that apply, the relevant data-model shape, and any dependencies to add at pinned versions.
- `## Dependencies` , a "Blocked by …" line plus any open decision that gates the work. If the board has a dependency relation (e.g. `Depends on`), set it too (Step 4).
Pull these facts from the context the caller gives you; do not invent paths or versions.

## Step 3: Generate page content

Pick the template by task type. The `Description` **property** (Step 4) is a 1-2 sentence summary; the **page content** below is the detailed body. Do not duplicate them: omit a redundant `## Summary` in the body if the property already covers it. The `Files to Modify` table is **optional**: include it only when concrete files are known.

### Bug
```markdown
## Steps to Reproduce
1. [Step 1]
2. [Step 2]
3. [Observe: ...]

## Expected Behavior
[What should happen]

## Actual Behavior
[What actually happens]

## Root Cause
[If known, otherwise "To be investigated"]

## Proposed Fix
[Brief approach; mention specific files inline if known]

## Acceptance Criteria
- [ ] Bug no longer reproducible
- [ ] No regression in related functionality
```

### Feature request
```markdown
## Current State
[What exists now, or "N/A — new feature"]

## Implementation
[Numbered steps or subsections with approach]

## Acceptance Criteria
- [ ] [Specific testable criterion]
```

### Polish
```markdown
## Current State
[What it looks/works like now]

## Proposed Changes
[What to change; can include options to explore]

## Acceptance Criteria
- [ ] [Visual/UX improvement achieved]
- [ ] No regression
```

> Add a testing acceptance criterion only if the user asks for it; do not include "unit tests added" by default.

In **implementation-ready mode** (Step 2), insert `## Repo & technical notes` and `## Dependencies` between `## Implementation` and `## Acceptance Criteria`. Keep them tight , bullets, not prose , so the page stays scannable.

In the `## Dependencies` section, reference blocking tasks as **native Notion page mentions**, not plain text:
```
Blocked by <mention-page url="https://app.notion.com/p/<page-id>"/> and <mention-page url="https://app.notion.com/p/<page-id>"/>
```
Use the actual page URLs from the database (captured during Step 0 fetch or after batch creation). Plain-text task names are only acceptable when page URLs are not yet available.

## Step 4: Create the task

Use `mcp__notion__notion-create-pages` with `parent.data_source_id` from Step 0. **Map only properties that exist in the fetched schema, using its exact names and option values.** Common shape:

```
mcp__notion__notion-create-pages
- parent: { "data_source_id": "<collection-id from Step 0>" }
- pages: [{
    "properties": {
      "Task name": "[Clear, actionable title]",
      "Status": "Not started",
      "Priority": "[High|Medium|Low]",
      "Effort level": "[Small|Medium|Large]",
      "Task type": "[\"🐞 Bug\"]",   // or ["💬 Feature request"] / ["💅 Polish"]
      "Description": "[1-2 sentence summary]"
    },
    "content": "[Generated markdown body — no duplicated summary]"
  }]
```

Schema-adaptation rules:
- `Task type` is often **multi_select** (pass a JSON array string) but may be a plain `select` on other boards; match the fetched type. Its option names often include emojis (`🐞 Bug`, `💬 Feature request`, `💅 Polish`); use the exact names from the schema.
- `Status` / `Priority` / `Effort level` are plain strings; default `Status` to `Not started`.
- Planning boards often carry extra selects , `Milestone`, `Milestone band` / phase, `Sprint`. Set them when present in the schema (exact option names); skip otherwise.
- Relations (e.g. `Depends on`) take a **JSON array of page URLs** of the related rows; a `DUAL` relation auto-fills its synced side. Set dependencies once the prerequisite pages exist.
- Skip any property the target board does not have rather than inventing it.

## Step 5: Confirm

After creation, display the task name, the link to the created page, and a summary of the properties set.

## Batch / backlog mode

When the input is several tasks or a whole backlog (e.g. derived from a brief/spec), don't loop one call per task:
1. Resolve the database **once** (Step 0).
2. Analyze each item (Step 1) and template each body (Step 3) independently.
3. Create them in a **single `mcp__notion__notion-create-pages` call** with a `pages` array (up to 100). Each entry has its own `properties` + `content`.
4. Set dependency relations (Step 4) in a follow-up pass once all pages exist and you have their URLs.
5. Report a summary table (name · type · priority · effort · milestone · link), not a wall of text.

## Attaching a reference image

The Notion MCP has **no file-upload tool** , images must be reachable by URL:
- If you have a hosted URL, embed it in the body as `![alt](https://…)` or set the page `cover`.
- If you only have local files (screenshots, rendered mockups), **host them first** , e.g. commit them to the repo and use the pinned `raw.githubusercontent.com/<owner>/<repo>/<sha>/…` URL , then embed. Do not claim an upload happened when it didn't.
- External `.svg` URLs often don't render as Notion image blocks; prefer PNG/JPG for the inline image and offer the SVG as a plain link.
- Label any auto-derived spec ("measurements from a mockup", etc.) as **directional, not final**.

## Examples

- `add dark mode toggle to settings` → 💬 Feature request, Medium priority, Medium effort
- `fix crash when audio device disconnects` → 🐞 Bug, High priority, Small effort
- `make the header less prominent` → 💅 Polish, Medium priority, Small effort

## Error handling

- **MCP not connected**: tell the user to check the Notion MCP (`/mcp`); do not fabricate a result.
- **Unknown option / property error**: re-fetch the database schema (Step 0) for the current names; option names can change.
- **Creation failed**: surface the raw error (params, status, response body) and suggest a fix; do not silently retry.
