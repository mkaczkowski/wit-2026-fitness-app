# WIT Fitness: Visual Screen Inventory

A self-contained, browsable gallery of every screen in the WIT Fitness app,
grouped by user flow, with version-over-version comparison built in.

Open `index.html` directly in a browser (no server needed).

## What it's for

A living visual reference for the whole app:

- **Scroll every screen** grouped by user flow to judge look-and-feel, spacing, typography and pattern consistency in one place.
- **Compare a screen against an earlier capture** (blink) to catch unintended UI changes (visual regressions) over time.

## How to use it (the `screen-inventory` skill maintains this)

Screenshots are **supplied manually** (there is no simulator automation in this repo). The
**`screen-inventory` Claude Code skill** turns a folder of screenshots into a new versioned run
and regenerates the manifest:

- **Add a run / add a screen / compare runs:** ask Claude (e.g. "add this folder as a new screen-inventory run", "add the new X screen to the inventory", "compare the UI against the last run") or invoke `/screen-inventory`, and hand it the folder of PNGs. It copies them in under the right ids, downscales to 620px, and regenerates `manifest.js`.
- **Just browse the result:** open `index.html` (no server). See *Reviewing* below.

The manual steps further down are documented for reference; the skill performs them for you.

## Files

| File | Role |
|---|---|
| `index.html` | Presentation + interactions. Stable template; rarely edited. |
| `manifest.js` | **Auto-generated** data (`window.WIT_FITNESS_MANIFEST`). Never edit by hand. |
| `screens.meta.json` | Human-authored metadata: flows, family taxonomy, and per-screen title / state / route / family / appearance / tag. |
| `generate.mjs` | Scans `assets/<run>/`, merges metadata, writes `manifest.js`. |
| `assets/<run>/<id>.png` | Screenshots. One folder per **capture run** (e.g. `assets/v1/`, `assets/2026-06-01/`). |

The screen **id** is the PNG filename without extension (e.g. `2_excercises`, `8_excercise-dark`).
It is stable across runs, that is what lets the tool line up versions for comparison. Match the
existing ids (and their `excercise` spelling) exactly.

## Reviewing (in the browser)

- **Click any shot** to open the full-size viewer.
- **← / →** move between screens, **Esc** closes.
- **Run** selector (top-right, appears with ≥2 runs) browses the whole app at an older snapshot.
- **Filters use two facets that combine (AND):**
  - **Family** — the component pattern a screen belongs to (Dashboards, Lists, Details, Forms, Editors, Summaries, Pickers, …). This is what lets you line up visually similar screens.
  - **Appearance** — All / Light / Dark.
  - Plus a **Changed** toggle (only when a previous run exists and diffs were computed).
- **Size** S / M / L changes grid density.
- Cards show a **`vN`** badge (number of runs that screen exists in) and a **`changed`** badge when the latest run differs from the previous one.

### Comparing versions (blink)

In the viewer, when a screen has ≥2 runs:

- **B** (or the **Blink ✦** button) flips the image between the selected run and the previous one. The eye catches anything that moved.
- **↑ / ↓** step through that screen's available runs.
- The footer shows `<current> vs <baseline>`.

## Adding a new capture run

1. Put the screenshots into a **new run folder**, named with the **canonical ids**:

   ```
   assets/v3/1_home.png
   assets/v3/1_home-dark.png
   assets/v3/2_excercises.png
   ...
   ```

   (Downscale each to 620px wide with `sips --resampleWidth 620`. The `screen-inventory` skill
   automates the copy + rename + downscale, see `.claude/skills/screen-inventory/reference/capture.md`.)

2. If you added genuinely new screens, add their metadata to `screens.meta.json`
   (set `family` to one of the keys in `familyOrder`; add `"appearance": "dark"` for dark-mode shots).

3. Regenerate:

   ```sh
   node generate.mjs
   ```

That's it. The run selector, `vN` / `changed` badges, **Changed** filter, and blink
comparison light up automatically.

## Diffing

`generate.mjs` uses ImageMagick (`magick compare`) when available to flag, per screen,
whether the latest run differs from the previous one (with a small fuzz to ignore codec
noise) and by how much (`changeRatio`). If ImageMagick is not on PATH, diffing is skipped
and everything else still works, you just won't get the **Changed** filter / badges.

Run-folder names may be `v1` / `v2` …, ISO dates (`2026-06-01`), or dates with a suffix
(`2026-06-01_pr123`), they sort oldest → newest.
