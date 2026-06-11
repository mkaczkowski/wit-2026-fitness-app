---
name: screen-inventory
description: Build or update the WIT Fitness visual screen inventory, a self-contained HTML gallery of every screen/overlay grouped by flow, with versioned capture runs and blink comparison. Use when the user wants to create the inventory, add a new run of screenshots, add newly built screens to it, or compare the UI against a previous run. Lives in screen-inventory/.
---

# WIT Fitness Screen Inventory

A browsable, self-contained gallery (`screen-inventory/index.html`, open in a browser, no server)
of every screen, grouped by user flow. It is **manifest-driven and versioned**: each run is a
folder under `assets/<run>/`, and the viewer can **blink** any screen against its previous
version to spot UI changes.

**Screenshots are supplied manually.** There is no Maestro / simulator automation in this repo;
the user (or you, by hand) takes the shots and drops them into a folder. The skill's job is to
get a folder of correctly-named PNGs into `assets/<run>/` and regenerate the manifest.

The scaffold is already committed. Almost always the task is **adding a new capture run**.

## Add a capture run (the common task)

1. Get the new screenshots as a folder of PNGs (the user provides them, e.g. on the Desktop).
2. Pick a run label: `vN` (next integer after the existing runs) or an ISO date
   (`2026-06-01`, suffix allowed e.g. `2026-06-01_pr512`). It must match the run pattern
   (`^\d{4}-\d{2}-\d{2}([._-].+)?$` or `^v\d+`), or `generate.mjs` will ignore it.
3. **Strict naming**: every file must be named **exactly** `<id>.png`, where `<id>` is the stable
   screen id from `screens.meta.json` (e.g. `2_excercises.png`, `8_excercise-dark.png`). The id
   is the cross-run comparison key, so a misnamed file silently becomes a different screen. If the
   source filenames are inconsistent, rename them to the canonical ids while copying. See
   `reference/capture.md` for the conventions and the seeding command.
4. Copy into `screen-inventory/assets/<run>/` and **downscale each to 620px wide**
   (`sips --resampleWidth 620 "$f"`).
   - **Full run** (default for a broad UI pass): include every existing id.
   - **Targeted run** (scoped change): include only the ids your change affects. `generate.mjs`
     carries every screen you did *not* recapture forward from its last run, so `0 missing` still
     holds and only the recaptured ids are diffed.
   - New screen captured for the first time → name it with a new id AND add its metadata to
     `screens.meta.json`.
   - A state that wasn't captured → leave it out and add a line to `screens.meta.json` →
     `notCaptured`; never fabricate.
5. Regenerate: `cd screen-inventory && node generate.mjs` (prints runs, screens-with-files, and
   how many changed vs the previous run).
6. Verify (below), then report: run label, screens captured, number changed, anything skipped.

## Files (the contract)

```
screen-inventory/
  index.html        presentation + interactions (stable; do not hand-edit per run)
  manifest.js       AUTO-GENERATED data; never hand-edit
  generate.mjs      scans assets/<run>/, merges screens.meta.json, writes manifest.js
  screens.meta.json human-authored: flows + per-screen metadata
  assets/<run>/<id>.png   one folder per capture run
```

Screen **id** = the PNG filename without extension. Current ids follow `N_screen` /
`N_screen-state` with a `-dark` suffix for dark-mode shots (e.g. `4_workout`,
`4_workout-dark`, `9_excercise_edit`). Ids are **stable across runs** (same screen → same
filename, forever); that is the comparison key. (Note: ids keep the project's existing
`excercise` spelling; match it exactly.)

## Adding a screen's metadata

Append to `screens.meta.json` → `screens[]`:

```json
{ "id":"5_workout-excercises", "flow":"f4", "family":"picker",
  "title":"Add exercises", "tag":"modal", "tagClass":"modal",
  "state":"short description of the state", "route":"exercise-picker.tsx" }
```

- `flow` (required): one of the `flows[]` ids (`f1`..`f4`); drives the on-page grouping.
- `family` (required): the component pattern, drives the **Family** filter. Use a key from
  `familyOrder` / `familyLabels`. Keys differ from labels: `home`→Dashboards, `list`→Lists,
  `detail`→Details, `form`→Forms, `editor`→Editors, `summary`→Summaries, `picker`→Pickers,
  `sheet`→Sheets, `menu`→Menus, `alert`→Alerts, `empty`→Empty/stub (the full taxonomy is kept
  for future screens; unused families simply don't show a chip).
- `appearance` (optional): `"dark"` for dark-mode shots (gets a dark backdrop); omit for light.
- `tag` / `tagClass` (overlays, optional): label + `sheet` | `menu` | `alert` | `modal`.
- `generate.mjs` adds `versions` / `changedFromPrev` / `changeRatio`; never author those.

The live `screens.meta.json` is a complete worked example, copy an existing entry.

## Verify (before reporting done)

`generate.mjs` must print no `missing`. Then montage the run to eyeball every shot at once
(cheap, catches blank/misnamed captures):

```sh
# `magick montage` (a subcommand); bare `montage ...` also works.
magick montage screen-inventory/assets/$RUN/*.png -tile 6x -geometry 150x325+3+3 -label '%t' /tmp/sheet.png
```

Read `/tmp/sheet.png`. Optionally open `screen-inventory/index.html` to confirm the page loads.

## Rules

- Never hand-edit `manifest.js`; edit `screens.meta.json`, then re-run `generate.mjs`.
- `index.html` is a stable template, only touch it to add a genuine viewer feature.
- Reuse ids across runs, that is what aligns versions; match the existing spelling exactly.
- No fake screenshots; uncaptured states go in `screens.meta.json` → `notCaptured`.
- Dark shots carry `appearance:"dark"` and a `-dark` id; they live in their natural flow (no
  separate dark-mode flow), reachable via the Appearance = Dark filter.

## Rebuilding from scratch (rare)

Not normally needed, the scaffold is committed. To recreate: copy the committed `index.html`
and `generate.mjs` (the canonical templates), author `screens.meta.json` (enumerate routes
under `src/app/`), drop run #1 into `assets/<run>/` per `reference/capture.md`, then
`node generate.mjs`.
