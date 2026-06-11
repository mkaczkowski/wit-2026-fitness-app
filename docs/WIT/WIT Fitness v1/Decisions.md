---
tags:
  - wit-fitness
  - decisions
status: active
last_reviewed: 2026-06-04
aliases:
  - Decisions
  - Decision Log
  - ADR
---

# Decisions

> [!info] How to use this file
> Append-only. One row per decision. Never delete a row: mark it `superseded` and add a new row that replaces it.
> This file records *what was decided and why*. For *how to build* see the repo `CLAUDE.md`; for *what to watch out for* see [[Stack Deviations]].

## Decided

| #   | Date       | Decision                                                                                  | Status   | Why                                                                                                        | Rejected alternatives                                                                              |
| --- | ---------- | ----------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| 1   | 2026-06-04 | Expo (React Native) as the core framework, single codebase                                | accepted | One codebase for iOS + Web, mature tooling, fast iteration                                                 | Bare RN (more native pain), Flutter (different language), separate native + web apps (duplication) |
| 2   | 2026-06-04 | Platform scope: iOS primary, Web secondary, Android deferred                              | accepted | iOS is the shipping target; Web is a fast QA loop. Avoid Android tooling/CI cost until needed              | All three at once (cost, slows delivery), iOS only (loses the web QA loop)                         |



## Open questions

> Move these into the table above (with a number) once decided.

- [ ] Exercise data: source/seed for the exercise catalog?
- [ ] State + persistence: how does an active session survive backgrounding?
- [ ] Web parity: how much of the experience ships on Web vs iOS-only?
- [ ] Custom exercises: stored locally vs synced? How identified vs catalog entries?
