---
name: feature-loop
description: Drive the autonomous feature loop that drains the WIT Fitness Planner Notion backlog into PRs, one ticket per fresh Claude session. Use when the user wants to run, configure, or understand the backlog-implementation loop. The per-ticket work is the separate feature-task skill.
---


It repeatedly spawns a **fresh** `claude -p`
session, each running the [`feature-task`](../feature-task/SKILL.md) skill to take
one Notion ticket from `Not started` to an open PR, then advances to the next.
Fresh context per ticket means no cross-ticket bleed; durable knowledge passes
forward through merged code, the Implementation Log, and Notion ticket comments.

Script: `scripts/feature-loop.sh` (in this skill dir).

## When the user invokes `feature-loop`

This loop is **run by the user in their own terminal**, not executed inline by you
(merge-between mode pauses for an interactive Enter; stacked mode is long-running).
When asked to start it:

1. Run the preflight checks below and report any that fail.
2. Hand the user the exact command for their chosen mode. Do not launch
   merge-between yourself (it needs a human at the terminal). You may offer to run
   **stacked** mode as a background job, since it never pauses.

## The two modes

| | `merge-between` (default) | `stacked` |
| --- | --- | --- |
| **Human gate** | yes, every PR | no, fully unattended |
| **Branches off** | `main` | the previous ticket's branch |
| **PR base** | `main` | the previous ticket's branch |
| **Between tickets** | pauses; you review + merge + press Enter | runs straight through |
| **Dependency is "satisfied" when** | merged (`Status = Done`) | implemented (`Agent state = In review`) or `Done` |
| **Review later?** | no, one at a time | yes, review the stack bottom-up |
| **Cost** | you sit and merge as it goes | rebase cascade if an early PR needs changes |

The two settings are bundled deliberately: `merge-between` without the pause would
deadlock dependent tickets (the next one needs the prior merged), and `stacked`
with a pause defeats the point. There is no third combination worth offering.

## Run it

```bash
# merge-between (default): human gate per PR, run in YOUR terminal
.claude/skills/feature-loop/scripts/feature-loop.sh 5

# stacked: unattended, review the stack afterward
MODE=stacked .claude/skills/feature-loop/scripts/feature-loop.sh 5
```

`5` caps the number of tickets (default 10). Other env knobs: `MODEL`,
`FALLBACK_MODEL`, `MAX_TURNS`, `MAX_BUDGET_USD`. Per-iteration debug logs land in
`.claude/feature-loop-logs/`; each iteration prints a `session_id` you can
`claude --resume <id>` to debug a blocked ticket.

A **blocked** ticket is parked via its `Agent state = Blocked` and is skipped on
future runs (and its dependents stay uneligible). To retry it after fixing the
cause, clear that ticket's `Agent state` back to empty in Notion; the next run
will re-pick it.

## Preflight (the loop enforces these and exits if unmet)

- **Authenticated:** `claude auth status` succeeds.
- **Clean working tree:** no uncommitted changes (the loop branches and commits).
- **`gh` ready:** authenticated, repo has a GitHub remote (for `gh pr create`).
- **Notion board shape:** the `WIT Fitness Planner` data source has the `Agent state`
  select (`Claimed`/`In review`/`Blocked`) the loop uses as its claim guard, and
  tickets carry accurate `Depends on` relations (the loop only picks
  dependency-ready tickets, so a wrong graph stalls or misorders work).

## Scope (what it deliberately does NOT do)

- Never merges or pushes to `main`; output is PRs only. A human merges.
- Never marks a ticket `Done`; that is the human's post-review action.
- No auto-merge-on-green, no retries/backoff, no per-task worktree isolation.
  Those belong in an Agent-SDK rewrite if this graduates past a prototype.
