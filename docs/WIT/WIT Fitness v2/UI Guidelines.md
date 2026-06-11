---
tags:
  - reference
  - wit-fitness
  - ui
---

# UI Guidelines

How screens are built so they share one look and feel. This is the single place
to read before adding a screen or component; it points at the code that is the
source of truth rather than restating it. For the *why* behind the stack choices
see [[Decisions]] (#7 styling, #8 components) and [[Stack Deviations]] (the
styling gotchas already paid for).

> [!note] This doc is canonical
> The `ui` Claude Code skill (`.claude/skills/ui/`) routes agents here and
> mirrors **only** a short list of load-bearing rules (the Principles below plus
> "stay on the spacing/typography scale"). If you change one of those, change it
> in both places; everything else lives here alone. Keep this guide fresh via the
> `kb-update` skill.

## Principles

1. **Tokens, never raw colors.** Every color comes from a semantic token
   (`bg-background`, `text-muted-foreground`, `border-border`, …). No hex, rgb,
   or `gray-300`-style palette classes anywhere in screens. Tokens auto-flip in
   dark mode, raw colors do not.
2. **Reuse the shell and the patterns.** A screen composes the shared primitives
   below; it does not re-derive padding, safe-area handling, row chrome, or empty
   states inline.
3. **Behavior is explicit.** Loading and error states are rendered, not implied
   (read failures `throw`, see the no-silent-failure rule in [[Stack Deviations]]).
4. **Intentional, not accidental.** The visual system is a deliberate point of
   view, not a framework default. Make the distinctive choices once (an accent, a
   radius, a rhythm), encode them as tokens/components, and apply them
   everywhere. Consistency is how a point of view is *delivered*; it is not a
   substitute for having one. Aim for a modern, professional iOS feel: generous
   breathing room, clear hierarchy, restraint over decoration.

## Tokens

Defined once in `src/global.css` (light on `:root`, dark swapped via
`@media (prefers-color-scheme: dark)`) and mirrored for color-prop APIs in
`src/lib/theme.ts`. Keep the two in sync by hand when adding a token.

> [!tip] Applied
> The modern-iOS [Target design system](#target-design-system-applied) below is
> **now live** in `src/global.css` + `src/lib/theme.ts` ([[Decisions]] #14): the
> warm-orange brand, golden secondary, iOS grouped surfaces, status palette, and
> the 8/12/16/20 radius scale. The summary below describes that live set.

- **Surfaces:** `background` (grouped screen base), `card` (rows, inputs, metric
  cards), `popover` (raised: sheets/menus, a lighter surface for depth in dark
  mode), `muted` (search fields, disabled controls, badges), `accent` (type
  chips, outline/ghost press state).
- **Content:** `foreground` (primary text), `muted-foreground` (secondary,
  disabled, labels), `primary` (warm orange `#ee6934`: filled CTAs, header
  actions/links, active tab tint), `secondary` (golden `#f6b026`: genuine
  secondary emphasis, e.g. the picker's selected-row highlight), `destructive`
  (errors).
- **Lines:** `border` everywhere a hairline is needed.
- **Status:** `success` / `warning` / `info` for state, used as
  `bg-X/15 border-X text-X` (see [[Stack Deviations]]).
- **Radius:** `rounded-md` (12) for buttons/inputs; `rounded-lg` (16) for
  cards/rows; `rounded-sm` (8) for chips; `rounded-xl` (20) for sheets;
  `rounded-full` for pills/badges/icon buttons. Scale (`--radius-*`) in
  `global.css`.
- **Elevation:** the `SHADOW` presets in `theme.ts` (`sm`/`card`/`raised`),
  applied as RN `style` by the `Card` primitive (soft shadows in light, lighter
  surface for depth in dark).

## Spacing scale

Stick to these values; they are what every screen already uses. Do not introduce
new ad-hoc spacing.

- **Screen horizontal padding:** `px-6` (24px). The standard left/right margin.
- **Header block:** `px-6 pt-4 pb-2`.
- **Scroll body:** `contentContainerClassName="gap-6 px-6 py-6"` (lists use
  `pb-6 pt-2`).
- **Footer action bar:** `border-t border-border px-6 py-4`.
- **Gaps:** `gap-6` between sections, `gap-3` inside a form/section group,
  `gap-2` for label+control, `gap-1`/`gap-0.5` for tight stacks.
- **Row/control padding:** `px-4 py-3` (list rows), `px-3 py-2` (steppers, chips),
  `px-3 py-1` / `px-2 py-0.5` (chips, badges).

## Typography

Sizes/weights are reused via the **`variant` prop on `Text`**
(`src/components/ui/text.tsx`), not re-chosen per screen. Reach for a variant
instead of hand-rolling `text-3xl font-bold`; `className` still overrides for
one-offs (e.g. color). `Text` defaults to `variant="body"` (17pt) on
`text-foreground`.

- **`largeTitle`** (34/700): screen titles (Home, Exercises, History, Detail).
- **`title`** (28/700): the metric numbers in `SummaryMetrics`.
- **`title2`** (22/600): celebratory/section heads, the session stepper value.
- **`headline`** (17/600): item headings (list rows, exercise names, set groups).
- **`body`** (17/400, default): primary text.
- **`callout`** (15/400): secondary copy, hints.
- **`footnote`** (13/400): metadata, set chips.
- **`caption`** (12/400): fine print; `SectionLabel` builds on it.
- **`metric`** (34/700): reserved for oversized number displays.
- **Section/field label (overline):** use `<SectionLabel>` — caption size,
  `font-semibold uppercase tracking-[0.5px] text-muted-foreground`.
- **Button text:** owned by the `Button` variants (`text-[15px] font-semibold`).
- **Header action text:** owned by `HeaderButton` (18pt, brand-tinted).
- **Numbers that must align** (metrics, stepper value): add
  `style={{ fontVariant: ['tabular-nums'] }}`.

## Target design system (applied)

> [!success] Applied 2026-06-06
> This is the modern, professional iOS uplift ([[Decisions]] #14) and is **now
> live** in `src/global.css` + `src/lib/theme.ts`. The values below are the
> reference; the summary sections above describe the live set. Side margin was
> kept at `px-6` (24) rather than dropping to 20, the extra breathing room coming
> from larger section gaps (`gap-7`/`gap-8`), 16pt card padding, and the bigger
> radius; the primary CTA height is 56 (`h-14`). Haptics and a custom display
> font from the original proposal were intentionally deferred. Values use the
> Apple HIG / iOS system palette as a base so the app reads native.

### Color tokens

**Brand** (the chosen palette; mode-independent, same hex in light and dark):

| Token | Value | On-color text | Used for |
| --- | --- | --- | --- |
| `primary` | `#ee6934` (warm orange) | white `#ffffff` | filled CTAs, header actions/links, selected toggles, active tab tint |
| `secondary` | `#f6b026` (golden) | near-black `#171717` | genuine secondary emphasis (not a second default button) |

Note: white on the orange is ~3.4:1 (clears 3:1 for bold/large + UI controls, under 4.5:1 for small body text). Acceptable for short button labels; nudge the orange darker or use near-black text if strict AA on small text is required. White on the gold fails contrast, so its foreground is near-black.

**Neutrals + surfaces** (iOS "grouped" look: an off-white/black base with elevated cards):

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `background` | `#F2F2F7` | `#000000` | screen base (grouped) |
| `card` | `#FFFFFF` | `#1C1C1E` | rows, inputs, metric cards |
| `card` (raised) | `#FFFFFF` | `#2C2C2E` | stacked surface (sheet, menu) |
| `foreground` | `#1C1C1E` | `#FFFFFF` | primary text |
| `muted` | `#E5E5EA` | `#2C2C2E` | search fields, disabled, badges |
| `muted-foreground` | `#8E8E93` | `#98989F` | secondary text, labels |
| `accent` | `#EFEFF4` | `#2C2C2E` | type chips, outline/ghost press (neutral) |
| `border` | `#C6C6C8` | `#38383A` | hairline separators |
| `input` | `#E5E5EA` | `#2C2C2E` | input fill |
| `ring` | `#ee6934` | `#ee6934` | focus ring (brand) |

**Status** (iOS system palette; reserved for state, always rendered tinted as `bg-X/15 border-X text-X`, never a solid fill):

| Token | Light | Dark |
| --- | --- | --- |
| `destructive` | `#FF3B30` | `#FF453A` |
| `success` | `#34C759` | `#30D158` |
| `warning` | `#FF9F0A` | `#FF9F0A` |
| `info` | `#007AFF` | `#0A84FF` |

> [!warning] Warm-color adjacency
> `warning` amber sits next to the brand gold. Keeping status colors tinted-only
> (never a solid `secondary`-style fill) is what keeps them from competing with
> the brand.

### Typography & fonts

- **Body / UI: system font (SF Pro).** Keep it: native to iOS, free, performant, no native rebuild, excellent tabular figures.
- **Display (large titles + big numbers): one custom font for personality.** Recommended: **Sora** or **Hanken Grotesk** (modern, professional, free, variable); sportier alternative: **Barlow Semi Condensed**. Apply only to large titles, section headers, the workout timer, and metric numbers. Requires `expo-font` + a native rebuild, so treat as an opt-in follow-up.

Type scale (iOS-aligned; note iOS base body is 17pt, not 16):

| Role | Size / line-height | Weight | Tracking |
| --- | --- | --- | --- |
| Large title | 34 / 41 | 700 | -0.4 |
| Title | 28 / 34 | 700 | -0.3 |
| Title 2 | 22 / 28 | 600 | -0.2 |
| Headline (item) | 17 / 22 | 600 | 0 |
| Body | 17 / 24 | 400 | 0 |
| Callout / secondary | 15 / 20 | 400 | 0 |
| Footnote / caption | 13 / 18 | 400 | 0 |
| Overline label | 12 / 16 | 600 | +0.6, uppercase |
| Metric (number) | 32-40 / 1.0 | 700 | -0.5, tabular figures |

Weights: 400 regular, 500 medium, 600 semibold, 700 bold.

### Spacing & layout (8pt grid, more breathing room)

Scale (px): `2, 4, 8, 12, 16, 20, 24, 32, 40, 48`.

| Use | Target |
| --- | --- |
| Screen horizontal margin | 20 (iOS reading margin) |
| Section gap (major) | 32 |
| Group gap (within a section) | 16 |
| Label + control gap | 8 |
| Card / row padding | 16 |
| Chip / badge padding | 8 x 4 |
| Min touch target | 44 |
| Primary CTA height | 52 |
| Large-title block | 8 above, 16 below |

The breathing room comes from the larger section gaps (32) and card padding (16), paired with the tighter, iOS-standard 20pt side margin.

### Radius

| Step | Target | Used for |
| --- | --- | --- |
| sm | 8px | chips, small tags |
| md | 12px | buttons, inputs (`--radius` base) |
| lg | 16px | cards, rows |
| xl | 20px | sheets, modals |
| full | 9999 | pills, badges, icon buttons, avatars |

Main softening vs today: cards/rows go from ~10px to 16px.

### Shadows & elevation

iOS-only, via RN `shadow*` props. Light mode uses soft shadows; **dark mode uses a lighter surface color for depth, not shadow** (shadows are near-invisible on black).

| Token | offset-y | blur | color (light) |
| --- | --- | --- | --- |
| `shadow-sm` | 1 | 2 | `rgba(0,0,0,0.06)` |
| `shadow-card` | 2 | 8 | `rgba(0,0,0,0.08)` |
| `shadow-raised` | 8 | 24 | `rgba(0,0,0,0.12)` |

Dark mode: resting `card` `#1C1C1E`, raised `#2C2C2E`; apply shadow only on floating sheets, opacity ~0.4.

### Motion

| Token | Value |
| --- | --- |
| `duration-fast` | 120ms |
| `duration-base` | 200ms |
| `duration-slow` | 320ms |
| `easing-enter` | ease-out |
| `easing-exit` | ease-in |
| press | spring, scale 0.97 (optional, key CTAs only) |

Usage rules live in [Motion & interaction](#motion--interaction) above.

### Iconography (opt-in, needs a native dep)

Replace the text-glyph affordances (`›` `+` `×` `✓` `−`) with **SF Symbols** via `expo-symbols`. Sizes 17 / 20 / 24, weight medium/semibold, brand tint for active/selected. This is the single highest-impact "professional" upgrade, but it needs an `expo run:ios` rebuild.

## Shared components

Reach for these before writing markup. All live under `src/components/ui/`
(generic primitives) or `src/components/` (feature-shared).

| Component | File | Use for |
| --- | --- | --- |
| `Screen` | `ui/screen.tsx` | Root of every screen. Safe-area + `bg-background`; centralises the `flex-1` inline-style workaround. Pass `edges={['bottom']}` for modal sheets. |
| `Card` | `ui/card.tsx` | Elevated grouped surface (16 radius + `SHADOW`). Metric cards, session exercise cards, the stepper shell. `elevation` = `sm`/`card`/`raised`/`none`. Reach for this before a hand-rolled bordered/padded `View`. |
| `SectionLabel` | `ui/section-label.tsx` | Every uppercase overline (section names, form field labels, metric labels). |
| `EmptyState` | `ui/empty-state.tsx` | Centered zero-data state: `title` + optional `hint`, `icon` (SF Symbol), `action` (CTA slot); `muted` for the plain "nothing yet" case. |
| `SearchEmptyState` | `ui/empty-state.tsx` | Filtered-list empty state; distinguishes empty data from a no-match search. |
| `Loading` | `ui/loading.tsx` | The single centered, brand-tinted loading state. Use instead of inline "Loading…" text or a bare `ActivityIndicator`. |
| `ListRow` + `Chevron` | `ui/list-row.tsx` | Tappable elevated row. Left content as `children`, right affordance as `trailing` (`<Chevron />` = SF Symbol, for navigation; a status label/icon otherwise). |
| `Button` | `ui/button.tsx` | All buttons; variants `default`/`destructive`/`outline`/`secondary`/`ghost`, sizes `default` (44)/`sm`/`lg` (56 CTA). Built-in `loading` spinner — don't hand-roll "Saving…". |
| `IconButton` | `ui/icon-button.tsx` | Round 44pt SF Symbol button (catalog "+", session stepper −/+). Variants `muted`/`card`/`primary`. |
| `Icon` | `ui/icon.tsx` | SF Symbol wrapper (the only iconography seam). Tints from semantic tokens via the theme mirror. iOS-only (`expo-symbols`, already linked). |
| `HeaderButton` | `ui/header-button.tsx` | Native-header text action (Cancel/Save/Create/Edit). 18pt, unified tint: `primary` (affirmative) / `neutral` (cancel), muted when disabled. |
| `Text` | `ui/text.tsx` | All text. `variant` prop drives the type scale. Never use RN `Text` directly. |
| `TextInput` | `ui/text-input.tsx` | All text inputs (17pt, 44 min height, brand focus ring, optional `leadingIcon`). Never RN `TextInput` directly (SDK 56 crash, see [[Stack Deviations]]). |
| `ExerciseBaseFields` | `exercise-base-fields.tsx` | Shared create/edit exercise form fields. |
| `SummaryMetrics`, `ExerciseSetGroups` | `session-summary-view.tsx` | Session metrics card (2×2 grid on a `Card`) + per-exercise set breakdown (summary and detail). |

## Motion & interaction

Motion should feel native and purposeful, never decorative. The bar is one
intentional moment done well, not many scattered micro-interactions.

- **Press feedback is universal and consistent.** Every tappable surface dims on
  press (`active:opacity-80`; `Button` owns its own per-variant feedback). Don't
  invent per-screen press styles.
- **Touch targets ≥ 44pt** (iOS HIG). Small glyph controls compensate with
  `hitSlop`.
- **Animate with `react-native-reanimated`** (already in the tree via RNR). Favor
  a single purposeful transition (a content reveal on load, a state change) over
  sprinkled effects. Keep it quick (~150–250ms) with standard easing; use spring
  only for direct-manipulation feel.
- **Respect reduce-motion.** Gate non-essential animation on Reanimated's
  `useReducedMotion()` (falls back to no/!instant motion). Never make motion
  load-bearing for understanding state.
- **Haptics via `src/lib/haptics.ts`** for meaningful confirmations (set logged,
  workout saved), not for decoration ([[Decisions]] #12).

## Accessibility

- Tappable non-`Button` elements get `accessibilityRole="button"` and, when the
  visible label is not self-describing, an `accessibilityLabel`. `ListRow`
  defaults the role.
- Toggle controls expose `accessibilityState={{ selected }}`.
- Small touch targets get `hitSlop` (8–12px).
- A row that must expose its child `Text` to Maestro passes `accessible={false}`
  (forwarded by `ListRow`).

## When to extract a component

- **Inline** while a pattern lives on one screen and is small.
- **Promote to `src/components/ui/`** once the same presentational markup appears
  on a third screen, or whenever it carries the design system (a row, a label, a
  shell). Keep it presentational and slot-based (`children` / `trailing`), so
  per-screen content stays at the call site.
- **Promote to `src/components/`** when the shared piece is feature-aware (knows
  about exercises, sessions, the form schema).
- A screen-local helper function (e.g. `Stepper`, `SessionRow`) is fine for
  markup that is genuinely specific to that one screen.
