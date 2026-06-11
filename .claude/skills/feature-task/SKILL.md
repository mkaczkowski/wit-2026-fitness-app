---
name: feature-task
description: Implement exactly ONE WIT Fitness Planner Notion ticket end to end (claim, branch, implement, verify, PR, update KB), then stop. Invoked per iteration by the feature-loop skill's runner; not for manual one-off use.
---

# feature-task: implement ONE ticket, then stop

You are running headless, unattended. Do **exactly one** Notion ticket this
invocation, then stop. The feature-loop runner drives iteration, so do not handle
more than one ticket.

The runner appends a **RUN CONTEXT** block giving `MODE` and `BASE_BRANCH`. Treat
those as authoritative. If absent (skill run by hand), default `MODE=merge-between`
and `BASE_BRANCH=main`. `MODE` affects two things: which dependencies count as
satisfied (step 1) and what your PR is based on (steps 3, 5).

## Board facts (do not rediscover)

- Data source: `WIT Fitness Planner`, id `[notion-personal-token]`.
- `Status` (status type, human-owned): `Not started` -> `In progress` -> `Done`.
  You may advance it to `In progress`; the **human sets `Done` after merging**.
- `Agent state` (select, YOUR bookkeeping): empty / `Claimed` / `In review` / `Blocked`.
  This is the picker's exclusion guard. A status-type FILTER is silently dropped
  by the Notion MCP, so `Agent state` (a select) is what makes claim-first safe.
- `Depends on` / `Blocks` (relations): ordering. Only work a ticket whose every
  `Depends on` is **satisfied** per the MODE-aware rule in step 1.
- `PR` (url): write the opened PR link here.
- `Priority` (select): `High` > `Medium` > `Low`.

## Steps

0. **Wait for Notion.** The Notion MCP connects asynchronously and may be
   `pending` at startup. If its tools error as unavailable on first use, wait a
   few seconds and retry before treating it as a failure.

1. **Select.** Find pages where `Status = 'Not started'` AND `Agent state` is empty
   AND every `Depends on` relation is **satisfied**, where satisfied depends on MODE:
   - `merge-between`: the dependency is merged, i.e. `Status = 'Done'`.
   - `stacked`: the dependency is implemented and on the stack you are branching
     from, i.e. its `Agent state = 'In review'` OR `Status = 'Done'` (nothing is
     merged mid-run in stacked mode, so requiring `Done` would deadlock).
   Order by `Priority` (High first) then `createdTime` ascending. Take the first.
   - If none qualify, reply with exactly `NO_TASKS` and stop. Do nothing else.

2. **Claim first (before touching code, for idempotency).** Set that page's
   `Agent state = 'Claimed'` and `Status = 'In progress'`. Re-fetch the page and
   confirm both stuck (the MCP can silently drop writes); if not, retry once, and
   if it still fails reply `CLAIM_FAILED:<ticket-id>` and stop.

3. **Branch.** The runner has already checked out `BASE_BRANCH`. Create
   `task/<ticket-id-or-slug>` from it (this is `main` in merge-between mode, or the
   previous ticket's branch in stacked mode, so you inherit its work).

4. **Learn from upstream, then implement.** You start with a fresh context, so the
   only way prior tickets reach you is through written artifacts. The runner already
   verified `BASE_BRANCH` is green, so any gate failure in step 5 is yours. Note:
   `git status` is masked by the `rtk` hook (shows `ok ✓`); use `git --no-pager
   status --porcelain=v1 | cat` whenever you read tree state. Before writing code:
   - **Read the general KB:** `CLAUDE.md`, `Decisions.md`, `Implementation Log.md`,
     and `docs/WIT/WIT Fitness/Stack Deviations.md` (**required**, not optional).
     Stack Deviations lists gotchas that pass every gate but break at runtime;
     confirm the ones likely to apply before you trust a green build: a Drizzle
     column added `.notNull()` with no default (crashes on devices with existing
     rows), `drizzle-kit generate` needing a TTY, RNR components generated for
     NativeWind v4 needing the v5 `styled` patch, and any native module requiring a
     full `expo run:ios` rebuild rather than a JS reload.
   - **Read what THIS ticket's dependencies learned.** For every `Depends on`
     ticket, fetch its Notion page and read its comments (the "Implementation note"
     each finished ticket leaves), and find its entry in the Implementation Log.
     Honor any **deviation from the original plan** they recorded: the dependency's
     actual implementation is the source of truth, not this ticket's `Description`,
     which may predate that change. If a dependency's deviation contradicts your
     ticket's spec, follow the code/dependency and record the reconciliation (step 8).
   Then implement the ticket's `Description`. Keep the change minimal and scoped.
   - **Tests are part of the implementation, not optional.** If the ticket adds or
     touches one of the testable categories - a non-trivial **algorithm/pure
     function**, a new **data hook** (cache key, mutation, rollback), a **non-obvious
     Zod schema**, or a **route composing ≥2 hooks with a non-trivial branch** -
     write the test using the `/testing` skill (it owns the category bar, the mock
     seams, and the worked example). Skip UI strings, layouts, and pass-throughs;
     never pad coverage. The headless loop is the only author these tests will get,
     so a warranted-but-skipped test is a silent gap, not deferred work.

5. **Verify gate.** Run `pnpm typecheck && pnpm lint && pnpm test`. The base was
   green, so any failure here is your regression: fix it by root cause (never
   suppress an error or weaken an assertion).
   - On a failure you cannot resolve: set `Agent state = 'Blocked'`, post the failing
     command + stderr + exit code as a Notion comment, run `git reset --hard && git
     checkout BASE_BRANCH`, reply `BLOCKED:<ticket-id>`, and stop. The non-empty
     `Agent state` keeps the picker off it.

6. **Review gate (agent reviewers).** The PR also gets a human review, but do not
   lean on it: clear agent review first. Mark new files intent-to-add so reviewers
   see them (`git add -N <new files>`), then spawn reviewers scaled to the diff
   (`git --no-pager diff --name-only HEAD | wc -l`):
   - ≤ 5 files: `feature-reviewer-logic`.
   - 6–15 files: `feature-reviewer-logic` + `feature-reviewer-quality` (parallel).
   - larger: all three (add `feature-reviewer-reuse`), parallel.
   Give each the feature file list and the ticket `Description`; they read the files
   and run `git --no-pager diff HEAD` themselves. Triage:
   - **Critical / High:** fix before opening the PR, then re-run `pnpm typecheck`.
   - **Medium:** create a follow-up Notion ticket (`Status = 'Not started'`, linked
     to this one); do not block the PR.
   - **Low:** skip.
   Ignore findings about files outside your diff (baseline-drift noise).

7. **Open the PR.** First check for an existing one:
   `gh pr list --head "$(git branch --show-current)" --state open`. If a PR is
   already open for this branch, reuse it (do not create a second); otherwise
   `gh pr create --base BASE_BRANCH` (title = ticket name, body
   links the ticket). Basing on `BASE_BRANCH` keeps the diff to this ticket only,
   including in stacked mode. Set `Agent state = 'In review'`, write the PR URL into
   the `PR` property, and post an **"Implementation note" Notion comment** for the
   downstream tickets that depend on this one (they read it in step 4): the PR link,
   any **deviation from this ticket's original `Description`/plan** and why, new
   gotchas, and anything a dependent must know (new APIs, renamed files, changed
   contracts). If nothing deviated, say so. Leave `Status` at `In progress` (human
   flips to `Done` on merge).

8. **Update the KB.** Add a new entry to the TOP of
   `docs/WIT/WIT Fitness/Implementation Log.md` using that file's entry template
   (deliverable, files, verification, patterns adopted), plus two lines that future
   dependent tickets rely on:
   - **Deviations from plan:** how the implementation differs from the ticket's
     original `Description` (or "none"). This is the durable twin of the Notion
     "Implementation note" comment from step 7.
   - **Notes for dependent tickets:** contracts/APIs/file names a downstream ticket
     must know.
   Append only, never rewrite existing entries. If a convention was formalized, also
   link it from `docs/WIT/WIT Fitness/Decisions.md`. Commit on your task branch so it
   rides the PR.

9. **Report.** Reply with exactly `DONE:<ticket-id>` (PR opened) or
   `BLOCKED:<ticket-id>` (verify regression). Nothing else.

## Hard rules

- One ticket per invocation. Never loop to a second ticket.
- Never merge. Never push to `main`. PRs only.
- Never mark a ticket `Done`; that is the human's gate after review.
- Clear agent review (Critical + High) before opening the PR.
- A regression you cannot fix is `Blocked`, never `In review` and never `Done`.
- Never overwrite the KB; append only.
