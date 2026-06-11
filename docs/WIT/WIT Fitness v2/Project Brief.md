# WIT Fitness

**Status:** Draft
**Last Updated:** 2026-06-05

---

## Overview

WIT Fitness is a mobile-first fitness app that lets users browse exercises, run and log training sessions in real time, and review their workout history. The goal is a single React Native (Expo) codebase targeting iOS (primary) and Web (secondary), with Android deferred.

## Goals & Success Metrics

*What does success look like? How will we know when we're done?*

### Primary goal

Ship the five Phase 1 user stories end to end on iOS: a user can find an exercise, run and log a real training session, review it afterwards, and maintain their own catalog of custom exercises. All data is local-first (on-disk SQLite) so nothing is lost across app restarts or backgrounding.

### Success metrics

Each goal is "done" when its checklist items are demonstrable on a physical-feel iOS run, not just in tests.

**Browse & discover (US-1)**

- [ ] Exercise list loads and renders both categories (Cardio, Gym) from the seeded catalog
- [ ] List is searchable by name; results filter as the user types
- [ ] List is filterable/grouped by category (Cardio vs Gym)
- [ ] Tapping an exercise opens a detail view showing name, category, type, and instructions

**Train & log (US-2)**

- [ ] Starting a workout creates an active session record
- [ ] User can add exercises to the session and log sets per exercise
- [ ] Gym sets capture weight + reps; Cardio sets capture duration
- [ ] User can edit or delete a logged set before finishing
- [ ] Session progress survives backgrounding and a cold app restart (resumes where left off)
- [ ] Finishing the session shows a summary and persists it to history

**Review history (US-3)**

- [ ] History lists completed sessions newest-first
- [ ] Each row shows key metrics (date, number of exercises, total volume)
- [ ] Tapping a session opens its full logged detail (every exercise and set)

**Custom catalog (US-4, US-5)**

- [ ] User can create a custom exercise (name, category, type) that appears in the list alongside catalog entries
- [ ] User can edit an existing exercise (name, category, type, instructions) and see changes reflected in the list and detail
- [ ] Custom exercises are visually or structurally distinguishable from seeded catalog entries

### Quality bar

- [ ] `pnpm typecheck`, `pnpm lint`, and `pnpm test` all pass
- [ ] No data loss on backgrounding or restart at any point in the train/log flow
- [ ] Dark mode renders correctly across all Phase 1 screens (tokens flip automatically)
- [ ] Empty states handled: no history yet, no search results, session with no logged sets

## Phase 1 User Stories

The backlog is derived from these five stories. Each lists the user-facing story, its acceptance criteria, and the concrete pieces of work it implies (data, screens, behaviour) so epics and tickets can be split out directly.

### US-1: Find an exercise

> As a user, I want to browse the exercise list and open any exercise to see its details, so that I can learn how to perform it and decide whether to train it.

**Acceptance:** the list is searchable and categorised as Cardio or Gym; tapping an exercise opens a details view with type and instructions.

**Implied work:**

- Exercise catalog data model (name, category, type, instructions) and a seed source for the initial list
- Exercise list screen: section/group by category, search-as-you-type by name
- Exercise detail screen: type and instructions, navigation back to list
- Empty/no-results state for search

### US-2: Complete a training session

> As a user, I want to start a workout, log my sets as I train, and finish when I am done, so that what I actually did is captured accurately.

**Acceptance:** starting creates an active session; I can log and edit sets per exercise (weight + reps for Gym, duration for Cardio); progress survives backgrounding; finishing shows a summary and saves the session to history.

**Implied work:**

- Session + set data model (active session, exercises in session, sets per exercise) persisted on-disk so it survives backgrounding by definition
- Start-session entry point and active-session screen
- Add exercises to the active session
- Per-set logging: weight + reps inputs for Gym, duration input for Cardio
- Edit and delete a logged set
- Resume an in-progress session after backgrounding or cold start
- Finish flow: summary view, write session to history, clear active state

### US-3: Review past workouts

> As a user, I want to view my completed sessions, so that I can track progress over time and reference what I did before.

**Acceptance:** history lists sessions newest-first with key metrics (date, exercises, volume); tapping one shows its full logged detail.

**Implied work:**

- History list screen: newest-first ordering, per-row metrics (date, exercise count, total volume)
- Session detail (read-only) showing every exercise and its logged sets
- Empty state for "no sessions yet"

### US-4: Add a custom exercise

> As a user, I want to create my own exercises, so that I can log movements that are not in the catalog.

**Acceptance:** I can create a new exercise with a name, category (Cardio or Gym), and type; it appears in the exercise list alongside catalog entries.

**Implied work:**

- Create-exercise form (name, category, type), validated with the shared Zod schema
- Persist custom exercises locally alongside the seeded catalog
- Distinguish custom entries from catalog entries in the list
- Entry point to add a new exercise from the list screen

### US-5: Edit an exercise

> As a user, I want to edit an exercise, so that I can correct or update its details.

**Acceptance:** tapping the edit button on an exercise detail screen lets me update the name, category, type, and instructions; changes are saved and reflected in the list.

**Implied work:**

- Edit button on the exercise detail screen
- Edit form reusing the create-exercise form (name, category, type, instructions)
- Persist changes and reflect them in both detail and list

### Open questions blocking the backlog

These come from [[Decisions]] and need answers before the affected tickets can be estimated:

- Exercise catalog: what is the source/seed for the initial Cardio and Gym list?
- Custom exercises: stored locally only vs synced later, and how are they identified vs catalog entries?

## Scope

### In Scope

- Exercise list categorised as Cardio or Gym (searchable), and exercise detail with Type field and instructions
- Create and edit custom exercises, persisted locally alongside the seeded catalog
- Active training session: add exercises, log/edit/delete sets per exercise (weight + reps for Gym, duration for Cardio), survive backgrounding and cold restart, finish + summary
- Workout history newest-first with per-session detail and key metrics (date, exercises, volume)
- iOS (primary) and Web (secondary) from one Expo codebase
- Local-first persistence (on-disk SQLite); no network/backend dependency for Phase 1

### Out of Scope

- Android (deferred)
- Favourites / social features
- Backend sync, accounts, and multi-device data
- Programs, templates, and routines (predefined workout plans)
- Progress charts / analytics beyond the per-session metrics in history
- Rest timers, supersets, and other advanced in-session tooling

## Approach

One React Native (Expo) codebase. iOS is the primary target, Web secondary, Android deferred. Build the five Phase 1 user stories (US-1 browse, US-2 train, US-3 review, US-4 add custom exercise, US-5 edit exercise) end to end.

## Milestones

| Milestone | Target | Status |
|---|---|---|
| M1: Exercise list + details (US-1) | | Planned |
| M2: Training session logging (US-2) | | Planned |
| M3: History + review (US-3) | | Planned |
| M4: Custom exercise creation + editing (US-4, US-5) | | Planned |

## Risks & Open Questions

| Risk / Question | Owner | Status |
|---|---|---|
| Exercise dataset source/seed | | Open |
| Session persistence across backgrounding | | Open |
| Web parity scope | | Open |
