---
name: excalidraw-presentations
description: Build clean, well-structured presentation slide decks with the Excalidraw MCP using native frames (one frame = one slide). Use when creating a slide deck, keynote, pitch deck, talk, or any 16:9 slides in Excalidraw, to keep slide geometry, palette, typography, and presenter-notes conventions consistent across sessions.
---

# Excalidraw Presentations & Slide Decks

Conventions for producing presentation decks with the Excalidraw MCP. Each slide is a native **`frame`** so the deck plays in Excalidraw's presentation mode. The goal is "one clear idea per slide with a real visual structure", not "title + bullet wall". This is the slides counterpart to `excalidraw-wireframes`; the two share a workspace and a sync pipeline but differ in geometry (16:9 frames vs phone frames) and fonts (Lilita One / Excalifont vs sans).

## House style (the default, non-negotiable unless the user asks otherwise)

The default look is the **lively, hand-drawn Excalidraw+ style**: `roughness 1`, the hand-drawn fonts (`7`/`5`/`8`), pastel fills, and the decorative vocabulary below (highlighter title bars, offset-shadow cards, swooshes, sticker icons, sparkles). This is the look to reach for every time.

Polish comes from **restraint, alignment, colour discipline, and meaning**, never from going corporate:
- **Restraint:** 2-4 purposeful decorations per slide, generous whitespace. More decoration is not more professional.
- **Alignment:** everything snaps to a shared grid (see *Layout, alignment & spacing*).
- **Colour discipline:** one dominant accent + a small reused palette (see *Colour system*).
- **Meaning:** the main visual should depict the actual content (a diagram/motif), not decorative filler.

A flat "corporate" mode (`roughness 0`, clean `fontFamily 2`, monochrome) exists only if the **user explicitly asks** for it. Do not default to it; it reads as flat and boring for most talks.

## Tool workflow

1. `read_excalidraw_format` once per session before the first `edit_scene_content` write. It is the source of truth for fields, frames, and bindings. Re-read it when building an unfamiliar slide type.
2. `list_collections` to get the target collection id (default collection is named `Main`).
3. `create_scene` with that `collectionId` and a `name` for the deck (e.g. `WIT Fitness — Pitch Deck`). **`pinned` is a required field** (pass `false`); omitting it fails with `expected nonoptional, received undefined`.
4. `edit_scene_content` for all writes. **One slide per call** (see one-slide-at-a-time below); split the deck across many calls. The tool takes `add` / `update` / `delete` as **separate top-level params** (there is no `operation` field); `add` and `update` are **JSON-stringified arrays** (a string, not a raw array), `delete` is an array of id strings.
5. `take_screenshot` (optionally per-`frameId`) after writing a slide to verify layout before moving on.
6. `search_scene_content` to find elements; `get_scene_content` only when you need full payload or real persisted ids.
7. Always end by giving the user the scene link: `https://app.excalidraw.com/s/<workspaceId>/<sceneId>`.

To edit existing slides, capture the `addedElementIds` returned from each add call and reuse them for `update`/`delete`. Deleting a frame removes its child elements.

## Build one slide at a time (non-negotiable)

Frames misbehave if you wrap content before it is laid out. For each slide:

1. Lay out the slide's elements at their absolute coordinates.
2. Verify nothing overlaps and every arrow that points at a shape is bound.
3. Add the `frame` **last** in the same call, give it a `tempId`, and point every child element's `frameId` at that `tempId`.
4. Screenshot the frame, then move to the next slide.

**Frame coordinates are absolute canvas coordinates.** `frameId` assigns membership only; it does **not** offset children. A frame at `{x:100,y:100}` with a 64px inset title means the title is at `{x:164,y:164}`, never `{x:64,y:64}`.

### Canonical slide skeleton (copy these exact field shapes, change values)

This is the value you JSON-stringify into `edit_scene_content`'s `add` param for one slide (frame 1 at `x:100`). It demonstrates, in one place, every wiring rule: back-to-front add order, `frameId:"f1"` on every child pointing at the frame's `tempId`, the frame added **last**, absolute child coords, highlighter leading the title by 10px, an offset-shadow card (front up-left of shadow by 5/3) whose text is a bound `label`, standalone `text` for title/body, and `presenterNotes`. Adapt coordinates per the geometry recipe; for slide N add `(N-1)*1410` to every `x` and use a fresh `tempId`.

```json
[
  {"type":"rectangle","x":100,"y":100,"width":960,"height":540,"backgroundColor":"#f3f0ff","strokeColor":"transparent","fillStyle":"solid","opacity":20,"frameId":"f1"},
  {"type":"rectangle","x":146,"y":214,"width":340,"height":40,"backgroundColor":"#eebefa","strokeColor":"transparent","fillStyle":"solid","strokeWidth":4,"opacity":80,"frameId":"f1"},
  {"type":"rectangle","x":700,"y":300,"width":260,"height":160,"backgroundColor":"#d0bfff","strokeColor":"#1e1e1e","strokeWidth":1,"fillStyle":"solid","roughness":1,"frameId":"f1"},
  {"type":"rectangle","x":695,"y":297,"width":260,"height":160,"backgroundColor":"#ffffff","strokeColor":"#1e1e1e","strokeWidth":1,"fillStyle":"solid","roughness":1,"frameId":"f1","label":{"text":"Orchestrator","fontFamily":7,"fontSize":20,"strokeColor":"#1e1e1e"}},
  {"type":"text","x":156,"y":160,"width":420,"height":20,"text":"THE EYEBROW","fontFamily":8,"fontSize":15,"strokeColor":"#6741d9","frameId":"f1"},
  {"type":"text","x":156,"y":205,"width":420,"height":50,"text":"Slide title","fontFamily":7,"fontSize":42,"strokeColor":"#1e1e1e","frameId":"f1"},
  {"type":"text","x":156,"y":322,"width":470,"height":30,"text":"One supporting line","fontFamily":5,"fontSize":22,"strokeColor":"#495057","frameId":"f1"},
  {"type":"frame","x":100,"y":100,"width":960,"height":540,"name":"1 · Title","tempId":"f1","customData":{"presenterNotes":"- Main idea in one line\n- Two or three supporting points\n- The transition to the next slide"}}
]
```

The `add` response returns each element's persisted `id` and **remeasured `width`** (titles/labels are remeasured to natural width on add). Capture those: the frame `id` for later edits, the title `width` to check it does not collide with a side visual.

## Slide geometry recipe

Reusable spec so decks stay identical across sessions.

- **Slide size**: `960 × 540` (16:9). Keep every slide 16:9 unless the user asks for another format; slides may differ in size but should not differ in aspect ratio.
- **Lay slides left-to-right**, frame left edges spaced **1410px apart** (960 width + 450 gap): x = 100, 1510, 2920, 4330, ...  Keep all frames at the same `y` (e.g. 100). **Spatial position does not set play order** (see Gotchas): presentation mode walks frames by their fractional `index`, so create frames in left-to-right order so the two agree.
- **Safe area inset**: left/top 48-64px, right/bottom ≥48px. Before writing a child, check bounds:
  `child.x ≥ frame.x`, `child.y ≥ frame.y`, `child.x+width ≤ frame.x+frame.width`, `child.y+height ≤ frame.y+frame.height`.
- **Deck length**: aim for 8-10 slides unless the user specifies a count.
- **Frame `name`**: a short slide title (shows in the frames panel and presentation nav).

## Layout, alignment & spacing (where polish comes from)

A slide looks professional because of alignment and breathing room, not extra decoration. These rules are concrete; follow them exactly.

- **One left edge per column.** Every text block in a column (eyebrow, title, subtitle, body, footer) shares the **same `x`**. Pick one value (e.g. `frame.x + 40`) and set every text block's `x` to it. Ragged left edges are the most common mistake.
- **Markers hang in the margin.** A leading marker (eyebrow `diamond`, bullet dot) sits to the **left** of the text edge (text at `x`, marker at about `x-24`) so the text stays on the single edge.
- **Highlighter leads the title by ~8-12px.** The title `text` sits on the column edge; its highlighter `rectangle` starts ~10px further left, so it reads as a swipe behind the title rather than a misaligned box. The title's `x` still equals the column edge.
- **Equal gaps for repeats.** Repeated cards/nodes/bullets use identical widths and identical gaps (e.g. 3 cards 264 wide at x 2984/3276/3568 → constant 28px gaps), and identical vertical pitch.
- **Cards are content-led.** A card's height ≈ content height + ~60px padding. More than ~90px empty below the content reads as bottom-heavy: shrink the card. Content is top-anchored (chip → title → body), connectors sit at the card's vertical middle.
- **Decoration is backdrop, never foreground.** Keep washes/swooshes/blobs in a corner or margin and **off** the primary content (titles, cards, diagrams). If a decoration overlaps content, move it or fade it. One swoosh per slide.
- **Title vs side-visual.** If a title shares the top band with a visual on the right (a card, mockup, diagram), check the title's right edge (`x` + its *measured* `width`, which the add response returns) against the visual's left edge. If they overlap, shorten the title (smaller `fontSize`) or shift the visual. The highlighter bar behind the title counts too.
- **Whitespace is a feature.** One strong visual plus generous empty space beats filling every corner.

## Presenter notes (always)

Every frame gets `customData.presenterNotes`: 3-8 short bullets using `-` or `*`, explaining the main idea and any supporting points. Notes carry the detail so the **slide stays sparse**. Example:

```json
"customData": { "presenterNotes": "- Open with the core problem\n- Why now\n- Transition to our approach" }
```

## Typography

Hierarchy comes from font family + size, not bold.

| Role | fontFamily | fontSize |
|------|-----------|----------|
| Slide title / major heading | `7` (Lilita One) | 36-48 |
| Subtitle | `5` (Excalifont) | 22-30 |
| Body copy / supporting point | `5` | 18-24 |
| Card / badge / callout label | `7` (label) or `5` | 18-22 |
| Caption / small annotation | `5` | 14-16 |
| Code, API path, command, field, JSON key, file name | `8` (Comic Shanns) | 16-20 |

Default to `7`/`5`/`8` as above. Keep text generous; never squeeze into exact-height boxes. Use legacy `fontFamily 2` (clean sans) only in the opt-in corporate mode the user explicitly requests. (Side effect worth knowing: `take_screenshot` renders `fontFamily 2` but not `5`/`7`/`8` — see Gotchas.)

## Layout patterns (pick one structure per slide)

Never make every slide a title + bullet list. Each slide gets **one** clear structure:

- **Hero statement** — one big claim (fontFamily 7, 44-48) + one supporting visual.
- **Two-column comparison** / **before → after** — two pastel panels side by side.
- **Timeline** — ordered nodes left to right with bound arrows.
- **Workflow / process** — assembly line `before → process → after`.
- **Architecture sketch** — boxes + bound arrows, code identifiers in fontFamily 8.
- **Feature cards** — 2-4 pastel cards with clear hierarchy.
- **Metric callout** — one large number + a small chart or label.
- **Problem → Solution → Result** — three grouped regions.
- **Center idea + grouped supporting points** — radial.

Keep density low: 1 title, 1 visual structure, 2-4 supporting points. No long paragraphs on the slide.

## Palette

**Colour system (decide once, deck-wide).** Choose **one dominant accent** for the whole deck (it sets the mood, e.g. violet/indigo for an AI talk). Then pick a small **supporting set of 2-3 pastels** and reuse the *exact same set* on every slide that needs multiple colours, mapping each colour to a fixed meaning (e.g. the agent nodes on the title slide use the same blue/yellow/violet as the loop cards, in the same order). Never scatter all the pastels at once, and never recolour the same concept differently between slides. Neutrals (`#1e1e1e`/`#495057`/`#868e96`, borders) carry text and structure.

Light pastel fills with darker borders; black/near-black text for important content. Stronger colours only for emphasis, success, warning, or danger.

```
Text        primary #1e1e1e   secondary #495057   muted #868e96
Pastels     blue #d0ebff   green #d3f9d8   yellow #fff3bf   pink #ffdeeb
            violet #eebefa   cyan #c5f6fa   peach #ffe8cc   grey #f1f3f5
Borders     darker sibling of the fill, or #1e1e1e for strong emphasis
Accent      blue fill #228be6 / stroke #1971c2 (white label text)
Success     #2f9e44   Warning #e67700   Danger #e03131
Surfaces    white #ffffff
```

Shape defaults for slides: `fillStyle "solid"`, `roundness {"type":3}`, `roughness 1` for hand-drawn Excalidraw character (or `0` for a clean/corporate deck). Use `label` for text owned by cards/badges/callouts; use standalone `text` for titles, subtitles, body copy, and captions. Never put multiline text inside circles/ellipses/diamonds.

### Per-deck style lock (cross-session consistency)

A deck's identity (its chosen accent, the fixed meaning each supporting colour carries, and its recurring motifs) must survive across editing sessions so slides added later still match. Decide these once when you start a deck and **persist them in the title frame's `customData.deckSpec`** (a short string sitting alongside `presenterNotes`). Any later session that edits or extends the deck should `get_scene_content`, read frame 1's `deckSpec`, and **reuse it verbatim** instead of re-inventing colours or motifs. Record, concretely: dominant accent (fill + stroke), the supporting pastel set with each colour's fixed meaning, the card-accent variants, the mono-kicker style, and the named motifs/devices the deck reuses (e.g. agent-node hero, 4-phase loop, terminal close). Do **not** hardcode any single deck's palette into this skill file; the palette lives with the scene, this skill only defines the mechanism.

## Decorative & UI component recipes (Excalidraw+ slide look)

These are reverse-engineered from the Excalidraw+ "Presentation showcase" template and give the deck its polished, lively character. Each is built from primitive elements (no special tool), so they are fully replicable. Compose 2-4 of these per slide; do not use all at once. The whole vocabulary keeps `roughness 1` (hand-drawn) and a pastel palette. Decorations may bleed slightly **outside** the frame edges on purpose; the frame clips them in presentation mode.

**Make the main visual mean something.** When a slide has a hero, prefer a small diagram/motif of the *actual content* (a node graph, a pipeline, a comparison) over decorative filler. The purely decorative pieces (hatch tags, crosshatch dots, sparkles, swooshes) are **light accents**, never the main event. A title slide for a workflow talk should show the workflow, not a stack of random tilted tags.

**Build order (one add call, back-to-front).** Because z-order follows add order, list a slide's elements in this sequence in the `add` array, frame last: (1) background wash, (2) swooshes / blobs, (3) scattered accents (underlines, hollow shapes), (4) highlighter title bar, (5) card shadow layers, (6) card white fronts (with `label`), (7) accent chips + sticker icons, (8) standalone text (titles, body), (9) dotted connectors, (10) corner ticks, (11) the `frame` (tempId). Anything you add later sits on top, so a wash added after the cards would hide them.

**Slide background wash** (subtle full-bleed tint): one `rectangle` covering the whole frame, `backgroundColor` a pale pastel (`#ebfbee`, `#e7f5ff`, `#fff9db`), `strokeColor "transparent"`, `fillStyle "solid"`, **`opacity 20`**. Add it first so everything sits on top.

**Background swoosh / organic blob** (the soft shapes drifting behind content): a `line` with many points forming a closed organic shape, `roundness {"type":2}` for smooth curves, pastel `backgroundColor` (`#fff9db`/`#b2f2bb`/`#d0ebff`), a slightly darker same-hue `strokeColor`, `strokeWidth 2`, `fillStyle "solid"`, **`opacity 35-50`** (low, so it stays a quiet backdrop). **One per slide**, in a corner or off an edge, **never directly behind the title/cards/diagram**. Hand-authoring 30+ points is tedious; keep a couple of reusable point-sets and just retint/reposition them.

**Highlighter title bar** (marker swipe behind a heading): a sharp-cornered `rectangle` (`roundness` omitted) ~`360×40`, pastel `backgroundColor` (`#eebefa`/`#ffc9c9`/`#ffec99`), `strokeColor "transparent"`, `fillStyle "solid"`, `strokeWidth 4`. Place it behind the title text (add bar first, then the `text` on top). Reads like a highlighter stroke under/over the title.

**Offset drop-shadow card** (the signature card): two same-size sharp-cornered rectangles, thin black border (`strokeColor "#1e1e1e"`, `strokeWidth 1`), `roughness 1`:
  1. **Back (shadow) layer**: the accent-colored rect (`#ffd8a8`/`#ffc9c9`/`#ffec99`/`#a5d8ff`/`#b2f2bb`/`#d0bfff`).
  2. **Front layer**: a white rect (`#ffffff`) offset **up-left by ~5px** (front `x-5, y-3`) so the colored layer peeks out at the bottom-right as a hard shadow.
  Put the card's text/label on the white front. One accent color per card; vary across cards.

**Accent label chip** (faux eyebrow inside a card): a small sharp-cornered `rectangle` ~`130×18`, `backgroundColor` = that card's accent color, `strokeColor "transparent"`, inset ~`10px` from the card's top-left. Sits under or behind the card's title line as a colored tab.

**Dotted connector** (links cards in a flow): a `line` (not arrow) with `strokeStyle "dotted"`, `strokeColor "#1e1e1e"`, `strokeWidth 2`, `roundness {"type":2}`, routed as a gentle S-curve between two cards (8-20 points). For directional flow use an `arrow` with the same dotted style and bind both ends.

**Corner emphasis ticks** (the little "spark" marks around a featured box): at each corner of the hero element, a pair of short 2-point black `line`s (~`14×19` and `~17×13`), `strokeWidth 2`, rotated so they hug the corner (`angle` ≈ `0`, `1.58`, `3.14`, `4.71` for the four corners). Draws the eye to a screenshot/mockup.

**Hatch tags** (bold tilted cards, e.g. a stack of labels): rounded `rectangle`s, `fillStyle "hachure"`, saturated pastel `backgroundColor` (`#7950f2`/`#e64980`/`#eebefa`), darker same-hue `strokeColor`, `strokeWidth 2`, `angle ≈ 5.9` (a slight clockwise tilt), narrow and tall, overlapped into a fan.

**Crosshatch sticker dot**: an `ellipse` ~`60×60`, `fillStyle "cross-hatch"`, pastel `backgroundColor` (`#a5d8ff`), darker `strokeColor` (`#1971c2`). A playful accent bullet or stamp.

**Eyebrow `>` markers** (list lead-ins): a small `diamond` or short `arrow`/`triangle` placed at the start of a heading row, black stroke, ~`16px`, marking each top-level point.

**Flowchart / diagram block** (process or decision flow as the main content): wrap it in a **dashed container** (`rectangle`, `backgroundColor "#ffffff"`, `strokeColor "#bbb"`, `strokeStyle "dashed"`, `strokeWidth 1`, sharp corners). Inside:
- **Process nodes**: rounded `rectangle`s (`roundness {"type":3}`), pastel fill (`#ffc9c9`/`#b2f2bb`/`#a5d8ff`/`#d0bfff`), `strokeColor "#1e1e1e"`, `strokeWidth 2`, with a `label` (fontFamily 5, ~15). Give each a `tempId`.
- **Decision nodes**: `diamond`, yellow/orange (`#ffec99`/`#ffd8a8`), same black border, single-line `label` only (a diamond auto-grows to fit its label, so keep the text short and leave vertical room).
- **Arrows**: `solid` for the committed path, `dotted` for optional/conditional. Bind every arrow to its nodes: `startBinding`/`endBinding` each `{"elementId":"<tempId>","focus":0,"gap":4,"mode":"inside"}` (vary `focus` ±0.3 to fan branches off one node). Bound arrows re-route automatically; the `points` you pass are just an initial hint.
Lay it left-to-right: start node → (dotted) decision → branch (solid) to two outcome nodes → converge on a final node.

**Bullet list** (the main content is points): a vertical run of **circle bullets** + text rows. Each bullet is a small `ellipse` ~`14×14`, `backgroundColor "#99e9f2"` (cyan), `strokeColor "#1e1e1e"`, `strokeWidth 1`, `fillStyle "solid"`; the row text is standalone `text` (fontFamily 5, 18) a few px to its right. Space rows ~48-50px apart. Keep each bullet to one line, no sub-bullets, 4-6 rows. Pair with a supporting offset-shadow card or visual on the right so the slide is not a bare list.

**Bar chart** (sample chart as main content; follows the chart rules below): build from primitives, no chart border/background.
- **Axes**: a vertical and a horizontal `line` (`strokeColor "#868e96"`, `strokeWidth 2`) meeting at the origin; bars share the horizontal baseline.
- **Bars**: `rectangle`s, equal width, equal gaps, baseline-aligned (`y = baseline - height`), pastel fill (`#a5d8ff`) + darker stroke (`#1971c2`), slight `roundness {"type":3}`. Make the key bar (latest/highest) a stronger accent (`#228be6`).
- **Value labels**: standalone `text` (fontFamily 8, ~14, `#495057`) centered just above each bar; the accent bar's label in the accent color.
- **Category labels**: standalone `text` (fontFamily 5, ~13, `#868e96`) centered just below the baseline.
- Add a one-line subtitle under the title naming the metric/units. No 3D, no decorative bar shadows. (For trends use a `line` chart, for part-to-whole a donut; same primitive approach.)

**Funnel**: 4 stacked trapezoid/`diamond` bands shrinking downward (red `#ff8787` → orange `#ffa94d` → green `#69db7c` → blue `#4dabf7`), each with a `dotted` `arrow` pointing right to a faint full-width pastel row band. Sits inside an offset-shadow card.

**Device / window mockup**: a large white rounded `rectangle` with the **double offset shadow** (a cyan/black layer behind), an `×` close glyph (text), a **toggle switch** (rounded-rect track + filled `ellipse` knob), a row of social/app **icon chips** (small rounded rects with a tiny glyph), and a colored CTA rect. Use for "here's the product" slides; pair with corner emphasis ticks.

**Tech / AI accents** (for AI, dev-tooling, or systems talks; keeps the lively style but reads as engineering):
- **Agent / node motif**: small rounded-rect nodes (one per agent/service, using the deck's supporting colours in a fixed order) with **bound arrows** converging into a central **orchestrator** card (an offset-shadow card). Conveys "many specialized parts, one coordinator." This is a strong *meaningful hero* for a workflow talk.
- **Terminal pill**: a dark `rectangle` (`#1e1e1e`, `roundness {"type":3}`) with a `label` in `fontFamily 8` and terminal-green text (`strokeColor "#69db7c"`), e.g. `$ orchestrate --ship`.
- **Terminal window**: a dark `rectangle` (`#1e1e1e`, `roundness {"type":3}`) over an offset accent shadow, with three small traffic-light `ellipse`s (`#ff8787`/`#ffd43b`/`#69db7c`) top-left and several `fontFamily 8` lines showing a command and its output (commands in green `#69db7c`, output in grey `#adb5bd`/`#ced4da`). A strong, on-theme hero for an AI/CLI close. (Light text on the dark fill: text is standalone `text`, not labels.)
- **Sparkle cluster**: 2-3 tiny filled `diamond`s (sizes ~12/7/6) in the accent colour, grouped beside a key element, for an "AI" shimmer.
- **Mono kicker**: render the eyebrow in `fontFamily 8` + the accent colour so it reads like a CLI/code label.

**Scattered accents** (sparingly, to fill negative space): short colored underline `line`s (in the deck's accent/supporting colours, `strokeWidth 2`), hollow `ellipse` outlines, a small outline `triangle`. 2-4 per slide max, low visual weight, never overlapping content.

## Embeds & links

When useful, include source links and `embeddable` elements (e.g. a YouTube video at 560×315). Put information sources as links so the deck is self-documenting.

## Text rules

- **No emoji** in scene text.
- **No em dashes** (project rule). Use a middot `·` or hyphen `-`.
- Give standalone `text` generous `width`/`height` so it never clips.

## Programmatic bulk edits (scripted)

For anything touching many elements (consolidating decks, restyling, recolouring, re-indexing, inserting slides), do **not** hand-paste large `add`/`update` payloads into `edit_scene_content`; one mistyped id silently corrupts a binding. Drive the tool from Python via the same JSON-RPC endpoint `sync.py` uses (`https://api.excalidraw.com/api/v1/mcp` with `EXCALIDRAW_API_KEY`). `scripts/excalidraw_api.py` is a reusable client: `fetch_scene`, `edit_scene(add/update/delete)` (auto-chunked), `frames`, `kids_by_frame`, `verify_play_order`, `reindex_frames`, `back_index`. CLI: `python scripts/excalidraw_api.py {verify|frames|reindex} <sceneId>`.

Patterns this unlocks (all used to build and refactor the WIT deck):
- **Consolidate** scenes: read each source scene, re-home a frame's children onto a new grid slot (offset every child by `target_frame_xy - old_frame_xy`), remap ids to fresh tempIds (frameId, containerId, arrow start/end bindings, boundElements), strip server-managed fields (id/version/seed/updated/index), then re-add.
- **Audit then fix in one pass**: fetch, classify each frame's roles (eyebrow = top `ff8` left text, title = largest `ff7`, lead = next `ff5`), diff against target tokens, emit `update` patches. The same loop drives typography unification, per-phase colour, and decoration.
- **Verify numerically, not just visually** (fonts 5/7/8 are blank in screenshots): compare element `x/y/width/height` against the intended values, and run `verify_play_order` before reporting done.

## Gotchas (already paid for)

- **Presentation order follows the frame `index`, not the canvas x position.** Excalidraw's presentation mode walks frames in the order of their fractional `index` field (the z-order/element-array key), *not* left-to-right by `x`. If frames are created or re-edited out of order, their indices scramble and the deck plays in a jumbled order (e.g. `2 6 5 4 3 8 7 1`) even though the slides sit left-to-right on the canvas. **Diagnose**: `search_scene_content` with `types:["frame"]`, then sort the frames by `index` (lexicographic) and by `x`; if the two orders differ, that mismatch *is* the bug. **Fix**: reassign frame indices so they sort in visual order. **Lighter fix (usually enough, and what worked here):** since presentation order depends only on the *frames'* relative index order, reindex **only the frames** (leave children untouched) by giving them strictly-increasing keys that all sort **after every existing element index**. If existing indices are all `a…`, assigning the frames `b00, b01, … b0N` in left-to-right `x` order does it in one `update` (one `{id, index}` patch per frame). Frames then sort correctly for playback, and because a frame's background is transparent (only its border draws), drawing the frame element last in z-order is harmless. The robust, normalization-proof fix (needed if child z-order also matters) is a full deterministic reindex of the resolved order (each frame in left-to-right `x` order, immediately followed by its children in their current relative order) using freshly generated valid fractional indices (`a0, a1, ... az, b00, b01, ...`, strictly increasing). Generate the keys with the `fractional-indexing` increment algorithm; the server may append a jitter char (`aY` → `aYV`) but order is preserved. Only the `index` changes, so layout/content are untouched. (Manually, dragging frames in the frames panel also rewrites the indices.)
- **`take_screenshot` does not render the hand-drawn fonts.** Text in `fontFamily 5/7/8` (the slide defaults) is blank in screenshots; only `fontFamily 2` renders. The text is in the scene and renders fine in the real app, so don't conclude it's missing. Use screenshots to judge **shapes, layout, spacing, colour**; verify **text position and fit** by reading bounds from `search_scene_content` (returns `text`, `x/y`, `width/height`, `fontFamily`) or from the synced `.excalidraw.md` (parse its ```json block with a small script and check, e.g., that each body text's bottom stays inside its card).
- **Standalone `text` does not wrap on `add`.** The server remeasures `width` to the natural single-line width (ignoring the `width` you pass, even with `autoResize:false`), so long body copy overflows and warns `element_outside_frame_bounds`. Fixes: (1) **manual `\n`s** sized to the card, e.g. `"Repeat last set and\ninline edits keep\nyou moving."` (simplest for card body); (2) **bound `label`** — wraps to the container automatically (best for cards/buttons/callouts); (3) **add then `update`** with `autoResize:false` + explicit `width`/`height` to wrap at render time. Headlines and short labels are fine as plain `add` text.
- **`line` / `arrow` / `freedraw` `points` are relative to the element's `x,y`, not absolute.** The first point is usually `[0,0]` and the rest are offsets from it; the element's `width`/`height` must equal the points' bounding box. This applies to every primitive-built decoration here (swooshes, blobs, dotted connectors, corner ticks, underline accents). Mixing absolute coordinates into `points` produces a giant mis-placed shape. Position the shape with `x,y`; shape it with `points`.
  - **Keep `points` offsets non-negative; anchor `x,y` at the top-left of the path.** Negative offsets (a path that goes left/up from the first point) do **not** reliably shift the element's origin: the server can keep your `x` as-is and extend the bbox the *wrong* way, pushing a left-going arch off the right edge (`element_outside_frame_bounds`). For an L-shaped loop-back or any path that travels left/up, set `x,y` to the leftmost/topmost corner and express every point as a positive offset from there (the first point need not be `[0,0]`). E.g. a Review→Spec arch that ends pointing up into Spec: `x` = Spec's column, points `[[657,0],[657,80],[0,80],[0,0]]` (arrowhead at the final `[0,0]`).
- **`frameId` tempId only works in the creating request.** Once the frame is persisted, new child elements must reference the frame's **real** id, not its `tempId` (you get `Unknown tempId reference`). Capture the frame id from `addedElementIds` / `addedElements`.
- **Frame children use absolute canvas coordinates.** A child at frame-relative `(64,64)` of a frame at `(1510,100)` must be written as `(1574,164)`. Out-of-bounds children still attach but warn; fix them rather than ignore the warning (exception: decorations may bleed off an edge on purpose).
- **Editing or replacing a built slide.** First collect its element ids: every element whose `frameId` equals the frame id, **plus** bound `label` texts (whose `containerId` is one of those), **plus** the frame id itself. Source of truth is `get_scene_content` (it saves to a file when large; parse that JSON). Do **not** parse the on-disk `.excalidraw.md` for live ids: Obsidian may re-compress it into a ```compressed-json``` block that no longer matches the scene. Then `update` elements in place (move/recolour/resize) or `delete` the set and rebuild. Frame **name** is set/edited via the `name` field, not `label`.
- **Two-pass delete for bound arrows.** Deleting a node that has a bound arrow fails with `Bound arrow <id> must reference element <id>`. Delete the **arrows first**, then the nodes (and the rest) in a second `delete` call.
- **`update` never re-measures text width (only `add` does).** Changing `fontFamily`/`fontSize` via `update` leaves the stored `width` stale, and re-sending the same `text` does not refresh it. Left-aligned text still *renders* correctly (it re-flows from its `x`), but anything that reads the width (sizing a highlighter bar, collision checks) will be wrong. To get a true width, delete + re-add the text. For in-place restyling, don't trust the stored width afterward.
- **Decorations added to an existing slide land on top.** A wash/blob/highlighter added later gets the highest `index` and covers content. After adding it, `update` its `index` to a key that sorts before the frame's children (`back_index(i)` → `"0A00"`, lower than any `a…`/`b…`) so it renders behind. Building a slide in one back-to-front `add` avoids this; it only bites on later edits.
- **Two bound arrows between the same pair of shapes overlap** (both route to the centre path), so a bidirectional "request ↔ response" reads as one line. Use **unbound** arrows with explicit points at different `y`, or give each a distinct `startBinding.focus`. For a **left-pointing** arrow, do not reverse the points (`[[w,0],[0,0]]` collapses the bbox to width 1): anchor `x` at the left, use forward points `[[0,0],[w,0]]`, and set `startArrowhead:"arrow"`, `endArrowhead:null`.
- **Insert a slide between two others.** Shift every downstream frame *and its children* right by `1410` (`x += 1410`), place the new frame in the freed slot, and give it a fractional `index` strictly between its neighbours (between `b015` and `b016`, use `b0155`). Then `verify_play_order`. Frame `name`s do not renumber automatically, fix them if the panel labels matter.

## Final check before reporting done (run every time)

After the last slide, before giving the user the link:

1. `search_scene_content` with `types:["frame"]`. Sort the returned frames by `index` (lexicographic) and by `x`. **If the two orders differ, the deck plays scrambled** (frequent after building many slides) — reindex per the play-order gotcha, then re-check. This is not optional; a freshly built deck often needs it.
2. Confirm the frame count equals the intended slide count and every `name` is unique.
3. Confirm `sync.py` SCENES contains this `sceneId` (see below).

## Sync to the repo

Slides are mirrored into `docs/WIT/Excalidraw/` as Obsidian `.excalidraw.md` files by `scripts/sync.py`. After creating a deck scene, add its `sceneId -> filename` to the `SCENES` map in that script so the PostToolUse hook (matcher `mcp__excalidraw__edit_scene_content`) keeps it in sync. Requires `EXCALIDRAW_API_KEY` in the environment.

## Pre-write checklist (per slide)

- House style: `roughness 1`, fonts `7`/`5`/`8`, pastels, decorative vocabulary (corporate/flat only if asked).
- One frame, added last; every child carries the frame `frameId`; child coords absolute and inside the safe area.
- `customData.presenterNotes` (3-8 bullets) on the frame.
- Titles `7` (36-48), body `5`, code `8`. One idea + one structure; no bullet walls, no paragraphs.
- Alignment: shared left `x` per column; markers in the margin; highlighter leads title ~10px; equal widths/gaps/pitch for repeats; cards content-led.
- Colour: one accent + a reused 2-3 pastel set, each mapped to a fixed meaning; never all pastels at once.
- Meaning: main visual depicts the content; hatch/crosshatch/sparkles/swooshes are light accents only.
- Decoration: quiet backdrop (wash opacity 20, swoosh 35-50), off primary content, 2-4 pieces.
- Add order back-to-front: wash → swoosh → highlighter → cards → chips → text → connectors → ticks → frame.
- Arrows to shapes bound (`mode "inside"`); decorative dashed arrows intentionally unbound.
- Slides 16:9, 1410px apart, same `y`, unique frame `name`s; title clears side visuals; no text overflow.
