# kb-update

Keeps the in-repo knowledge base at `docs/WIT/WIT Fitness/` in sync, either
recording work just done (a milestone, decision, gotcha, version bump) or fixing
drift where the KB no longer matches the source at HEAD. Source code is the ground
truth for current state; the KB owns intent.

**Invoke:** `/kb-update`

**When to use:** after landing a milestone, making a decision, hitting a new
gotcha, changing a pinned version, resolving an open question, or noticing the KB
describes something the repo no longer does.

**Scope:** in-conversation updates only. It does not run `git`/`gh`, scan merged
PRs, or build maintenance histories.

**Related skills:** `feature` and `feature-task` append per-ticket entries to
`Implementation Log.md`; `testing` and `feature` read this KB for conventions and
gotchas.

See `SKILL.md` for the per-file routing table and edit rules.
