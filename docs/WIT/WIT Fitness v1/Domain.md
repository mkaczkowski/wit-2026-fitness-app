---
tags:
  - wit-fitness
  - domain
status: active
last_reviewed: 2026-06-04
aliases:
  - Domain
  - Data Model
  - Glossary
---

# Domain

> [!info] Source of truth
> Once entities are implemented, the source code (schemas/types) is the ground truth. Keep this file as the shared glossary and high-level model; update it **and** the source when the model changes.

## Glossary

| Term | Definition |
|---|---|
| **Exercise** | A named movement (e.g. "Bench Press", "Running"). Can be a catalog entry or a user-created custom exercise. |
| **Category** | One of two exercise groupings: Cardio or Gym. |
| **Set** | A single bout of an exercise. Gym exercises use weight + reps; Cardio exercises use duration (time). |
| **Session / Workout** | A dated collection of logged sets for one training run. |
| **History** | The list of past completed sessions, newest first. |
| **Volume** | Sets × reps × weight, per exercise or session. |
| **PR (Personal Record)** | Best result for an exercise on a given metric. |

## Data model

> Sketch the core entities and their relationships. Replace with links to the real schemas/types once they exist.

- **Exercise**: id, name, category (Cardio | Gym), type, instructions, isCustom
- **Session**: id, date, list of logged sets, summary
- **Set**: exercise ref, order, notes; plus either (weight + reps) for Gym or (duration) for Cardio

## Open modeling questions

- [ ] How are sets grouped under an exercise within a session?
- [ ] How are custom exercises stored and identified vs catalog exercises?
