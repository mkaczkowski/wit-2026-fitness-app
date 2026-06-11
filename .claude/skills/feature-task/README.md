# feature-task

Headless, single-pass implementation of **one** WIT Fitness Planner Notion ticket:
claim it, branch, learn from its dependencies, implement, verify, clear agent
review, open a PR, update the KB, then stop. No interactive prompts; it reports a
sentinel (`DONE:` / `BLOCKED:` / `NO_TASKS` / `CLAIM_FAILED`) for the runner.

**Invoke:** normally you don't, `feature-loop` runs it once per ticket via
`claude -p "/feature-task"`, appending a RUN CONTEXT block (mode + base branch).
It can be invoked standalone (`/feature-task`) for a one-off headless ticket, but
that is rare.

**When to use:** machine-driven backlog work. For interactive single-ticket work
with approval gates, use `feature` instead.

**Related skills:**
- `feature-loop` - the orchestrator that drives this worker.
- `feature` - the interactive, human-in-the-loop counterpart.
- Shares the `feature-reviewer-*` subagents and the in-repo KB with `feature`.

See `SKILL.md` for the per-step spec (selection rules, claim-first, mode-aware
dependencies, review gate).
