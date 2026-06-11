---
name: ui
description: WIT Fitness UI/UX conventions (tokens, spacing/typography scales, shared components, the component-extraction rule). Use when creating or editing screens under src/app/, components under src/components/, styling/tokens in src/global.css or src/lib/theme.ts, or whenever reasoning about look-and-feel, layout, or visual consistency.
---

# UI - WIT Fitness

One look and feel, enforced by reusing a small set of primitives and a fixed
token/spacing/typography scale. This skill is a **router**: it tells you *when*
UI consistency matters and *where* the rules live. It does not restate the rules,
so it cannot drift from them.

## Source of truth (read this first)

| File | Owns |
|---|---|
| **`docs/WIT/WIT Fitness/UI Guidelines.md`** | **The canonical guide.** Tokens, the spacing scale, the typography hierarchy, the shared-component table (`Screen`, `SectionLabel`, `EmptyState`/`SearchEmptyState`, `ListRow`, `Button`, `Text`, `TextInput`, ...), the a11y conventions, and the "when to extract a component" rule. Read it before writing UI. |
| `CLAUDE.md` | Styling architecture (NativeWind v5 + Tailwind v4, tokens in `global.css`, RNR components owned in `src/components/ui/`), the "never put files under `src/app/`" routing rule |
| `docs/WIT/WIT Fitness/Stack Deviations.md` | The styling gotchas already paid for: dark-mode wiring, `flex-1` on shells, NativeWind v5 `styled` HOC, the `TextInput` crash + wrapper |
| `docs/WIT/WIT Fitness/Decisions.md` | *Why* the stack is what it is (#7 styling, #8 components) |

## Non-negotiables (the rest is in the guide)

These are the stable, must-not-miss rules. For anything more specific (the exact
scale values, which component to reach for, a11y details), open the guide.

1. **Colors via semantic tokens only.** `bg-background`, `text-muted-foreground`,
   `border-border`, ... never raw hex/rgb or palette classes like `gray-300`.
   Tokens auto-flip in dark mode; raw colors do not.
2. **Compose the shared primitives, don't re-roll markup.** Every screen starts
   with `<Screen>`; overlines use `<SectionLabel>`; zero-data uses
   `EmptyState`/`SearchEmptyState`; tappable card rows use `ListRow`. Reach for an
   existing primitive before writing a new bordered/padded `View`.
3. **Stay on the existing spacing/typography scale.** `px-6` screen padding,
   `gap-6` between sections, the `text-3xl`/`text-lg`/`text-base`/`text-sm`/`text-xs`
   hierarchy. Do not introduce new ad-hoc values.
4. **Render loading and error states explicitly.** No silent fallbacks; read
   failures `throw` (see the no-silent-failure rule in Stack Deviations).
5. **Intentional, not accidental.** The look is a deliberate modern-iOS point of
   view (the target palette/scales live in the guide's "Target design system",
   rolled out incrementally), not a framework default. Work through the
   tokens/components; never hardcode raw values. Motion is purposeful and
   reduce-motion aware (see the guide's Motion section).

## Extending the system

- New repeated presentational pattern? Follow the **extraction rule** in the
  guide (inline → promote to `src/components/ui/` on the third use → promote to
  `src/components/` when it becomes feature-aware). Keep promoted components
  presentational and slot-based.
- Changing or adding a **token**? Edit `src/global.css` **and** mirror it in
  `src/lib/theme.ts` (they are kept in sync by hand).

## Keeping this in sync

`UI Guidelines.md` is the single source of truth and is maintained via the
**kb-update** skill (run it after landing UI work or noticing KB/code drift).
This skill holds no scale values or component specs of its own, only the four
stable non-negotiables above, so there is nothing here that can fall out of date
with the guide. If you change a non-negotiable, change it in both places.
