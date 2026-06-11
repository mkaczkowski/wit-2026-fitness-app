---
name: kb-update
description: Update the WIT Fitness in-repo knowledge base (docs/WIT/WIT Fitness/) to reflect current work or to fix drift between the KB and source code. Use after landing a milestone, making a decision, hitting a new gotcha, changing a pinned version, resolving an open question, or noticing the KB describes something that no longer matches the repo.
---

# Update the WIT Fitness Knowledge Base

You are about to update the in-repo KB at `docs/WIT/WIT Fitness/` so it reflects either:

- **Work just done** in this conversation (a milestone, a decision, a new gotcha), or
- **Drift discovered** between the KB and the source code while doing other work (the KB claimed X, the repo at HEAD does Y).

> **Source code is the ground truth.** The KB has authority over *intent* (decisions, agreed rules, gotchas worth remembering). The source has authority over *current state* (paths, versions, function shapes, route names). When they disagree, the source wins and the KB is corrected.
>
> **Scope of this skill:** in-conversation updates only. You already know what changed (or what diverged); this skill keeps you from forgetting which file owns which kind of change. It does **not** scan merged PRs, build maintenance histories, or use a `/tmp/` workspace.

## KB files in this repo

`docs/WIT/WIT Fitness/`: `_index.md`, `Project Brief.md`, `Domain.md`, `Decisions.md`, `Stack Deviations.md`, `Scaffold Guide.md`, `UI Guidelines.md`, `Implementation Log.md`, `Resources & Links.md`. There is **no** `Standards.md`, `Codebase Map.md`, or `Backlog.md` here: conventions live in `CLAUDE.md` + `Scaffold Guide.md`; UI/UX conventions live in `UI Guidelines.md`. The headless `feature-task` skill appends per-ticket entries (including deviations and notes for dependent tickets) to the top of `Implementation Log.md`; treat that file as **append-only** (never rewrite existing entries).

## Step 1 - Identify what kind of update is needed

Pick one or more from this table. The kinds are not mutually exclusive: a milestone commit usually touches several.

| Kind of change | KB file(s) to update |
|---|---|
| **KB drift** - KB claimed something the source no longer matches (path renamed, version bumped, pattern evolved). | The file(s) that hold the stale claim. Trust the source over the KB; update the KB to match what's in the repo. |
| New / changed agreed working rule or convention (e.g. "we now use library X for Y", "form values must be `z.output<...>`") | `Stack Deviations.md` → the **"Conventions we adopt"** table (it owns conventions that extend/override framework defaults), with a link to the `Decisions.md` row for the *why*. Use `Scaffold Guide.md` instead only when the change is about *how a piece of plumbing works* rather than a rule to follow. |
| New decision picked, rejected alternatives recorded, or open question resolved | `Decisions.md` (append-only; never delete an entry, mark `superseded` if replaced). If it resolves an open question, also strike through that entry. |
| New pinned dependency version, build workaround, or "if it breaks like X, do Y" recipe | `Stack Deviations.md` |
| Newly observed bug / footgun the next agent shouldn't repeat | `Stack Deviations.md` (constraints / gotchas) |
| Milestone completed (product) or scaffold piece landed (infra) | `Implementation Log.md` (append a section), `_index.md` (bump status line) |
| Domain / data-model changed (entity added, field shape changed, schema constraint added) | `Domain.md` + verify `src/db/schema.ts` source matches |
| New route / important file / piece of plumbing landed | `Scaffold Guide.md` |
| New / changed UI convention, design token, spacing or typography scale, or shared UI component | `UI Guidelines.md`. If you change one of the four **non-negotiables**, also update the mirror in the `ui` skill (`.claude/skills/ui/SKILL.md`); the skill holds nothing else, so no other sync is needed. |
| New external resource (dashboard, doc, ticket) worth pointing at | `Resources & Links.md` |

If you are unsure which kind applies, ask the user one short question naming the candidates rather than guessing.

### Drift-fix shortcut

If the trigger is "I found the KB and source disagree":

1. **Confirm by re-reading the source** (do not trust your conversation memory of what the source said). Open the actual file.
2. **Update the KB to match the source.** This is an authoritative correction, not a debate.
3. If the divergence reveals an intentional decision was reverted or never landed, also append an entry to `Decisions.md` so the history is preserved.
4. If the source pattern is genuinely worse than what the KB recommended, do **not** quietly update the KB to match - flag it to the user. The fix may belong in the source, not the docs.

## Step 2 - Read before writing

For each KB file you plan to touch:

1. Read it.
2. Confirm the relevant section actually says what you remember it says (the file may have moved on since the conversation started).
3. Check whether your update **changes**, **appends to**, or **conflicts with** existing content. Conflicts must be resolved explicitly: either supersede (mark old text, add new) or remove (with reason in the commit message). Never silently overwrite a decision.

If you are about to claim something specific (a function path, a version, a route), verify it against the live source before writing it down. Do not trust conversation memory for filesystem paths or version strings.

## Step 3 - Apply edits

Use the Edit tool, never the Write tool, on existing KB files. Preserve any frontmatter shape the file already has; bump a `last_reviewed` / `last_modified` field to today's date if present.

Today's date is provided in the conversation's system context (do not run `date`).

### Per-file rules

- **`Scaffold Guide.md`** - how the plumbing was stood up and why each piece exists. Cross-link to `Decisions.md` for the *why* and to `Stack Deviations.md` for *gotchas*; do not duplicate the gotcha text itself.
- **`UI Guidelines.md`** - the canonical UI/UX guide: tokens, spacing/typography scales, the shared-component table, a11y, the extraction rule. The source code (`src/global.css`, `src/lib/theme.ts`, `src/components/ui/`) is ground truth for the values and components; correct the guide to match it. The `ui` skill mirrors only the four non-negotiables, so change those in both; everything else lives here alone.
- **`Decisions.md`** - append-only. Never edit historical entries. If resolving an open question, mark that entry as resolved (`~~strike~~`) and reference the new decision.
- **`Stack Deviations.md`** - three sections: **Pinned versions** (the dependency table), **Conventions we adopt** (rule + reason + `Decisions` link), and **Gotchas** (symptom → fix, one bullet each). Put a new convention in the conventions table, a new pinned version in the versions table, a new footgun in Gotchas. Keep the conventions and gotchas crisp; the *why* lives in `Decisions.md`.
- **`Implementation Log.md`** - append a new section; match the existing heading convention in the file (read it first). Include deliverable, files, verification, issues hit + fixes, deviations from plan.
- **`Domain.md`** - entity table (+ any diagram) only. If a new entity lands in `src/db/schema.ts`, mirror it here and verify the diagram still parses (no orphaned arrows).
- **`_index.md`** - bump the status line and add new index links only. Do not edit precedence callouts unless the agreed precedence changed.
- **`Resources & Links.md`** - one line per resource: what it is + the URL.

## Step 4 - Cross-link integrity

After your edits:

1. Run `rg -n '\[\[<old-name>' "docs/WIT/WIT Fitness/"` for any link you changed or any file you renamed. Fix dangling wikilinks.
2. If you touched a convention in `Scaffold Guide.md`, confirm `CLAUDE.md` and `_index.md` references to it are still valid.
3. If you resolved an open question in `Decisions.md`, confirm `_index.md` no longer references it as open.

## Step 5 - Report

Print a short summary so the user can review:

```
KB updated
==========
Files changed:
  - <path>: <one-line gist>
  - ...
Verification:
  - <claim>: <how you verified>
Cross-links checked: <yes/no>
Follow-up: <anything the user should still do>
```

Do not print full diffs (the user can see them in the editor).

## Rules

- **Do not run git or `gh` commands.** This skill is for in-conversation work, not branch / PR sweeps. If the user wants a PR-based sweep, recommend they invoke a different workflow.
- **Verify before claiming.** Filesystem paths, version strings, route names - all confirmed against source, not memory.
- **No drift between Scaffold Guide and Stack Deviations.** Scaffold Guide owns "what to do / how it works"; Stack Deviations owns "why we deviate" and "how to recover". If you find yourself writing the same sentence in both files, stop and pick one home.
- **English, no em dashes** (global CLAUDE policy). Use commas, colons, parens.
- **One commit's worth of changes per invocation.** If a session spans multiple milestones, run the skill multiple times.
- **Don't add new files unless the user asked.** Prefer extending an existing file. Any new top-level KB file must be linked from `_index.md` in the same edit. Treat `Agent Knowledge Base.md` as append-only if it exists.
