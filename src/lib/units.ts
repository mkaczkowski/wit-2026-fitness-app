/**
 * Weight units and the theme-override modes, plus the pure display formatters
 * that render a value in a given unit. No React Native or DB imports so these
 * stay trivially unit-testable.
 *
 * Per-session unit semantics (M5): each session stores the unit it was logged
 * in; weight values are raw numbers in that unit with no conversion. A unit is
 * purely a display label. `totalVolume` on a session summary is therefore in
 * that session's own unit and MUST NOT be summed across sessions without
 * normalizing units first (no cross-session aggregation exists today).
 */

/** Weight units offered in Settings, in display order. */
export const UNITS = ['kg', 'lb'] as const;

export type Unit = (typeof UNITS)[number];

/** Default unit for a brand-new install and for pre-M5 sessions. */
export const DEFAULT_UNIT: Unit = 'kg';

/** Theme-override modes offered in Settings, in display order. */
export const THEME_MODES = ['system', 'light', 'dark'] as const;

export type ThemeMode = (typeof THEME_MODES)[number];

/** Default theme mode: follow the OS appearance. */
export const DEFAULT_THEME_MODE: ThemeMode = 'system';

/** Format a single weight value with its unit, e.g. `60 kg`. */
export function formatWeight(value: number, unit: Unit): string {
  return `${value} ${unit}`;
}

/**
 * Format a volume total for display, clamping IEEE-754 accumulation noise (e.g.
 * `102.50000000001`) to at most one decimal and dropping a trailing `.0`, then
 * suffixing the session's unit.
 */
export function formatVolume(value: number, unit: Unit): string {
  return `${Number(value.toFixed(1))} ${unit}`;
}
