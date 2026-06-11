# feature

Interactive, human-in-the-loop implementation of **one** WIT Fitness Planner
Notion ticket, end to end (requirements, discovery, blueprint, implement, quality
gate, finalize). Six phases with an approval gate at each, driven by you.

**Invoke:** `/feature <Notion task URL | page ID | search term>`
(user-only: the skill sets `disable-model-invocation: true`, so the model never
auto-fires it).

**When to use:** a single ticket you want to steer yourself. Preferred for
anything non-trivial, ambiguous, risky, or milestone-shaped, its discovery agents,
blueprint, and scope/quality gates earn their keep there.

**Not for:** draining a backlog unattended (use `feature-loop`), or headless/CI
runs (use `feature-task`).

**Related skills:**
- `feature-task` - the headless, single-pass twin used by the automated loop.
- `feature-loop` - runs `feature-task` over the whole backlog.
- `testing`, `kb-update` - invoked from within this skill's later phases.

See `SKILL.md` for the full phase-by-phase spec.
