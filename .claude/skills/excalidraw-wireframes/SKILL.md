---
name: excalidraw-wireframes
description: Create clean, professional UI mockups and wireframes with the Excalidraw MCP. Use when designing app screens, mobile/iOS wireframes, mockups, dashboards, or product UI in Excalidraw, to keep the visual style, palette, and conventions consistent across sessions.
---

# Excalidraw Wireframes & UI Mockups

Conventions for producing **clean, professional, high-contrast** UI wireframes with the Excalidraw MCP. The goal is "product mockup", not "hand-drawn sketch". Follow these rules unless the user explicitly asks for a sketchy/whiteboard look.

## Tool workflow

1. `read_excalidraw_format` once per session before the first `edit_scene_content` write. It is the source of truth for element fields and binding rules.
2. `list_collections` to get the target collection id (default collection is named `Main`).
3. `create_scene` with that `collectionId`.
4. `edit_scene_content` for all writes. One coherent screen/diagram per call; split large work across calls (it is fine to add screen-by-screen).
5. `search_scene_content` to find elements; use `get_scene_content` only when you need full payload or real persisted ids.
6. Always end by giving the user the scene link: `https://app.excalidraw.com/s/<workspaceId>/<sceneId>`.

To edit existing elements, capture the `addedElementIds` returned from each add call and reuse them for `update`/`delete`. Deleting a container also removes its bound label.

## The "clean professional" style (non-negotiable defaults)

| Property | Value | Why |
|----------|-------|-----|
| `roughness` | `0` | Crisp edges, not wobbly/hand-drawn |
| `fontFamily` | `2` (normal sans) | Reads as a real app, not a sketch. Do NOT use 5/7/8 for app mockups |
| `roundness` | `{"type":3}` on shapes/buttons/cards | Soft modern corners. Omit on thin progress bars / full-bleed images |
| `fillStyle` | `solid` | Flat fills, no hachure |

**Contrast is the most important rule.** Never put light-grey text on a light-grey background, it reads as broken/disabled. Body text is dark on light surfaces. Use the tertiary grey only for placeholders, captions, and inactive states.

**One accent + neutrals.** Pick a single brand accent (blue by default) and reserve other colors strictly for semantic status (success / warning / danger). Do not color decoratively.

## Palette

```
Accent (blue)    fill #228be6   stroke/dark-text #1971c2
Accent tint      bg #e7f5ff     on-blue light text #dbe4ff / #bac8ff
Text             primary #1e1e1e   secondary #868e96   strong-secondary #495057   placeholder/inactive #adb5bd
Borders          #e9ecef (cards)   #dee2e6 / #ced4da (controls)
Surfaces         white #ffffff     muted #f1f3f5
Success (green)  fill #2f9e44  stroke #2b8a3e  tint bg #ebfbee  border #40c057
Warning (amber)  text #e67700  stroke #f59f00  tint bg #fff9db
Danger (red)     text #e03131  stroke #fa5252  tint bg #fff5f5
Device chrome    #1e1e1e (frame, status bar, dynamic island, home indicator)
```

Filled primary buttons use the accent fill with a darker accent stroke and **white label text** (set `strokeColor:"#ffffff"` inside the `label` object). Pills/badges use a tint background + status stroke + matching dark status text.

## Typography scale (all `fontFamily: 2`)

| Role | size | color |
|------|------|-------|
| Large screen title (iOS) | 24-26 | `#1e1e1e` |
| Hero metric / timer | 32-52 | accent or `#1e1e1e` |
| Hero stat number | 22-24 | `#1e1e1e` |
| Section header | 16 | `#1e1e1e` |
| Card title | 14-15 | `#1e1e1e` |
| Body | 13-14 | `#1e1e1e` / `#868e96` |
| Meta / secondary | 12 | `#868e96` |
| Caption / tab label / stat label | 11 | `#868e96` |
| Eyebrow / overline (UPPERCASE) | 11 | `#868e96` or light-on-accent |

Hierarchy comes from **size + color**, not bold (fontFamily 2 has no bold variant here).

## iOS device frame recipe

Reusable spec so screens stay identical across sessions.

- **Frame**: rectangle `360 × 740`, `strokeColor #1e1e1e`, `strokeWidth 2`, white bg, `roughness 0`, `roundness {type:3}`.
- **Lay screens left-to-right**, phone left edges spaced **440px apart** (e.g. x = 80, 520, 960, 1400, 1840). Put a small grey caption (`fontSize 15`, `#868e96`) centered above each phone.
- **Status bar** (top, inside frame at y+10..y+36):
  - Time `9:41`, `fontSize 13`, `#1e1e1e`, at `left+24`.
  - Dynamic Island: black rounded rect `110 × 26`, centered horizontally, at `y+10`.
  - Battery cluster at right: body rect `22 × 11` (stroke `#1e1e1e`, transparent fill) + fill rect `15 × 7` (black) + nub `2 × 5` (black).
- **Home indicator**: black rounded rect `130 × 4`, centered, near the bottom (`y ≈ frameBottom - 8`).
- **Tab bar** (screens with navigation): rect `360 × 60` white with `#e9ecef` border at the bottom; 4 items each = a `28 × 28` rounded icon square + an 11px label below. Active item uses accent fill + accent label; inactive uses `#e9ecef` icon + grey label.
- **Content margin**: ~20px inside the frame edges.

## Component patterns

- **Card / list row**: white rect, `#e9ecef` border, `roundness {type:3}`, `roughness 0`. Title (14-15, dark) + meta line (12, grey). Optional leading `32×32` (list) or `68×68` (workout tile) tinted thumbnail square.
- **Primary button**: accent fill + darker accent stroke, `roundness {type:3}`, white label (15-17).
- **Secondary / link**: plain accent-colored text, no fill.
- **Pill / badge**: tint bg + status stroke + dark status text, `roundness {type:3}`, label 10-11.
- **Stat card**: white bordered rect; big number on top, small grey label under.
- **Progress bar**: track rect (full width, `#e9ecef`, transparent stroke) + fill rect (accent) at the same x/y, width = percentage. `roundness {type:3}`, no border.
- **Hero/promo card**: accent-filled rect with white title, light-accent eyebrow + meta, optional white circular action.
- **Image placeholder**: tinted rect (`#e7f5ff` / `#f1f3f5`) with a centered muted label like "Exercise Demo".

## Text rules

- Use `label` for text that belongs inside a shape (buttons, pills, cards with a single line). Excalidraw lays it out and keeps it bound.
- Use standalone `text` for titles, multi-line card content, captions, eyebrows, and anything that must sit at a precise position.
- Give standalone text generous `width`/`height` so it never clips.
- **No emoji** in scene text.
- **No em dashes** (project rule). Use a middot `·` or a hyphen `-` instead (e.g. `45 min · 8 exercises`).

## Pre-write checklist

- `roughness 0`, `fontFamily 2`, `roundness {type:3}` applied consistently.
- Contrast verified: no grey-on-grey; button labels are white on accent fills.
- One accent color; other colors are semantic only.
- Device chrome present (status bar, dynamic island, home indicator) for mobile screens.
- Consistent 440px screen spacing and shared internal grid across screens.
- Captions above each screen; scene link reported back to the user at the end.
