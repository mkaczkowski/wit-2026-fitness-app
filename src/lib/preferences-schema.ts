import { z } from 'zod';

import { DEFAULT_THEME_MODE, DEFAULT_UNIT, THEME_MODES, UNITS } from '@/lib/units';

/**
 * Validation for the persisted user preferences (M5): the weight `unit` applied
 * to new sessions and the `themeMode` override. The single source of truth for
 * what a valid preferences record is, used by `getPreferences`/`updatePreferences`
 * at the data boundary so the same rules apply however the store is written.
 * The unions come from `units.ts` so the schema stays in sync with the column
 * `$type<>()`s.
 */
export const preferencesSchema = z.object({
  unit: z.enum(UNITS),
  themeMode: z.enum(THEME_MODES),
});

export type PreferencesValues = z.infer<typeof preferencesSchema>;

/** A partial update to preferences (one or both fields). */
export const preferencesPatchSchema = preferencesSchema.partial();

export type PreferencesPatch = z.infer<typeof preferencesPatchSchema>;

/** Returned by `getPreferences` when no row has been persisted yet. */
export const DEFAULT_PREFERENCES: PreferencesValues = {
  unit: DEFAULT_UNIT,
  themeMode: DEFAULT_THEME_MODE,
};
