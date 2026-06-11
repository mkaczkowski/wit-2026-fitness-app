# WIT Fitness

**Status:** Draft
**Last Updated:** 2026-06-04

---

## Overview

WIT Fitness is a mobile-first fitness app that lets users browse exercises, run and log training sessions in real time, and review their workout history. The goal is a single React Native (Expo) codebase targeting iOS (primary) and Web (secondary), with Android deferred.

## Goals & Success Metrics

*What does success look like? How will we know when we're done?*

- [ ] A user can browse exercises by category (Cardio / Gym), open any exercise to see its details
- [ ] A user can create and edit custom exercises
- [ ] A user can start a session, log sets per exercise (weight + reps for Gym, duration for Cardio), and finish with a saved summary
- [ ] A user can review past sessions newest-first and open full detail

## Scope

### In Scope

- Exercise list categorised as Cardio or Gym (searchable), and exercise detail with Type field
- Create and edit custom exercises
- Active training session: log/edit sets per exercise (weight + reps for Gym, duration for Cardio), survive backgrounding, finish + summary
- Workout history with per-session detail
- iOS (primary) and Web (secondary) from one Expo codebase

### Out of Scope

- Android (deferred)
- Equipment-based filtering
- Favourites / social features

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
