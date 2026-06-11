# Capture playbook (manual)

Screenshots for WIT Fitness are taken **by hand**, there is no Maestro / simulator automation in
this repo. This file is the convention for turning a folder of supplied PNGs into a clean
`assets/<run>/` run. Read it fully before adding a run.

Set two variables first:

```sh
RUN=v3                                            # next vN, or an ISO date like 2026-06-01
A="$PWD/screen-inventory/assets/$RUN"
mkdir -p "$A"
```

The run label must match the generator's pattern (`^\d{4}-\d{2}-\d{2}([._-].+)?$` or `^v\d+`),
otherwise `generate.mjs` ignores the folder.

---

## 1. Naming is the whole game

`generate.mjs` matches each `assets/<run>/<file>.png` to a `screens.meta.json` entry by an
**exact** id (filename without extension). The id is also the cross-run comparison key, so a
file named differently between runs reads as a *different* screen and never blinks against its
predecessor.

Canonical ids in this project (see `screens.meta.json` for the live list):

| id | screen | route |
|---|---|---|
| `1_home` | Home tab | `(tabs)/index.tsx` |
| `2_excercises` | Exercises list | `(tabs)/exercises.tsx` |
| `3_history` | History timeline | `(tabs)/history.tsx` |
| `4_workout` | Workout started | `session.tsx` |
| `5_workout-excercises` | Add-exercise picker | `exercise-picker.tsx` |
| `6_workout-logs` | Workout with logged sets | `session.tsx` |
| `7_workout-summary` | End-of-workout summary | `session-summary.tsx` |
| `8_excercise` | Exercise detail | `detail.tsx` |
| `9_excercise_edit` | Edit exercise form | `edit-exercise.tsx` |

Conventions:
- Light shot uses the bare id; the dark-mode twin appends **`-dark`** (`1_home-dark`).
- Ids keep the project's existing **`excercise`** spelling, match it, don't "correct" it.
- A brand-new screen gets a new `N_name` id AND a `screens.meta.json` entry.

Supplied filenames are often inconsistent (mixed `-`/`_`, stray suffixes, e.g.
`2-excercises1.png`). Normalize to the canonical id while copying, don't trust the source name.

## 2. Seed / add a run

Copy a source folder into the run folder, normalizing names, then downscale. Example used to
seed the first two runs from `~/Desktop/1` and `~/Desktop/2`:

```sh
for pair in "$HOME/Desktop/1:v1" "$HOME/Desktop/2:v2"; do
  src="${pair%%:*}"; run="${pair##*:}"; dst="screen-inventory/assets/$run"
  rm -rf "$dst"; mkdir -p "$dst"
  for f in "$src"/*.png; do
    base="$(basename "$f")"
    case "$base" in 2-excercises1.png|2-excercises.png) base="2_excercises.png" ;; esac
    cp "$f" "$dst/$base"
  done
  for f in "$dst"/*.png; do sips --resampleWidth 620 "$f" >/dev/null 2>&1; done
done
```

Adapt the `case` line to whatever oddities a given drop has. For a clean, already-canonical
folder it collapses to a plain copy + the `sips` downscale loop.

**Downscale every PNG to 620px wide** (crisp at display size, ~half the tokens):

```sh
for f in "$A"/*.png; do sips --resampleWidth 620 "$f" >/dev/null 2>&1; done
```

## 3. Regenerate + verify

```sh
cd screen-inventory && node generate.mjs
```

It prints the runs, screens-with-files, and how many changed vs the previous run. There must be
no `missing` (every `screens.meta.json` id needs a file in at least one run; a run that omits an
id is fine, the screen is carried forward).

**Verify cheaply** with a montage instead of reading every image:

```sh
# `magick montage` (subcommand). `-label '%t'` is filename-without-extension.
magick montage "$A"/*.png -tile 6x -geometry 150x325+3+3 -label '%t' /tmp/sheet.png
```

Read `/tmp/sheet.png`; every tile should be a populated, correctly-labelled screen (no blanks,
no mislabelled shots).

## 4. Diffing

`generate.mjs` masks the status bar + home indicator off each shot, then uses `magick compare`
to flag whether a screen's latest run differs from its own previous capture (and by how much).
A screen only present in one run (e.g. a newly added one) has no baseline and is not flagged
"changed". If ImageMagick is missing, diffing is skipped and the rest still works.

## 5. Capturing the shots yourself (if asked)

If you need to produce the screenshots rather than receive them, run the app
(`pnpm exec expo run:ios`), navigate each
screen, and grab it with `xcrun simctl io booted screenshot <file>.png`. Toggle dark mode with
`xcrun simctl ui booted appearance dark` (revert with `... light`) and capture the `-dark`
twins. Then follow §2–§3.
