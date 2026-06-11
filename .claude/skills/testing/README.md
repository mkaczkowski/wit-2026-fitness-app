# testing

How to write and place tests in WIT Fitness: one runner (**Jest** via `jest-expo`),
the mock seams (`@/data/db`, `nativewind`, per-file Reanimated), and the policy for
what is worth testing. Covers algorithms, data hooks, Zod schemas, and smoke
renders; Maestro E2E is documented but not yet wired.

**Invoke:** `/testing` (also the reference when editing `src/**/*.test.ts(x)`,
`jest.config.js`, or `.maestro/*.yaml` once scaffolded).

**When to use:** when a change adds or touches one of the testable categories
(algorithm, data hook, non-obvious Zod schema, qualifying smoke render), this
skill says how to write the test. The category list decides **whether**.

**Project policy:** write tests for those categories; skip everything else, and
never add a test just to raise coverage (global CLAUDE.md).

**Related skills:** `feature` Phase 2 defers test design to this skill; `kb-update`
owns the canonical gotchas in `Stack Deviations.md` that the mock seams reference.

See `SKILL.md` for the runner-per-layer table, mock seams, hook/smoke conventions,
and common failure modes.
