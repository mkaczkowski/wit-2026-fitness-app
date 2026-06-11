---
tags:
  - moc
  - project
  - wit-fitness
---

# WIT Fitness

> [!info] Status
> **Phase:** Phase 1 (Planning)
> **Target:** TBD
> **Owner:**

## Docs

- [[Project Brief]]: goals, scope, approach, milestones, risks
- [[Scaffold Guide]]: ordered steps to stand up the iOS app (single Expo app, SDK 56)
- [[UI Guidelines]]: tokens, spacing/typography scales, shared components, the extraction rule
- [[Resources & Links]]: key links and rolling notes

## Living docs (reactive, read when relevant)

- [[Decisions]]: append-only log of what was decided and why
- [[Stack Deviations]]: deviations from defaults, pinned versions, gotchas
- [[Implementation Log]]: per-milestone record of what was actually built
- [[Domain]]: glossary and data model

## Meetings

- *(dated notes go in `meetings/`)*

---

## Open Questions

- [ ] Exercise data: source/seed for the catalog?
- [x] State/persistence approach for active session survival across backgrounding? → on-disk `expo-sqlite` + Drizzle ([[Decisions]] #6)
- [x] Web parity scope for the secondary platform? → deferred; iOS-only scaffold ([[Decisions]] #4)
- [ ] Custom exercises: stored locally vs synced? How identified vs catalog entries?
