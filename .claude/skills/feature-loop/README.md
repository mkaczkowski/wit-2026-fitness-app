# feature-loop

Orchestrator that drains the WIT Fitness Planner Notion backlog into PRs. It runs
one **fresh** `claude -p` session per ticket (no context bleed between tickets),
each invoking the `feature-task` skill to take a ticket from `Not started` to an
open PR, then advances to the next.

**Run it (from your own terminal):**
```bash
.claude/skills/feature-loop/scripts/feature-loop.sh 5            # merge-between (default)
MODE=stacked .claude/skills/feature-loop/scripts/feature-loop.sh 5
```
- `merge-between`: human gate on every PR; the loop pauses for you to review,
  merge, and press Enter.
- `stacked`: fully unattended; each ticket stacks on the previous one's branch and
  you review the stack afterward.

**When to use:** implementing many backlog tickets autonomously. For a single
interactive ticket, use `feature` instead.

**Files:**
- `SKILL.md` - what/why, the two modes and their tradeoffs, prerequisites, knobs.
- `scripts/feature-loop.sh` - the loop mechanics (flags, guards, git, parsing).

**Related skills:** `feature-task` (the per-ticket worker it drives), `feature`
(the interactive single-ticket alternative).
