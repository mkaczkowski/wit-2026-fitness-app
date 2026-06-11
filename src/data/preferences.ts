import { useQuery } from '@tanstack/react-query';
import { eq } from 'drizzle-orm';

import { db } from '@/data/db';
import { preferences } from '@/db/schema';
import {
  DEFAULT_PREFERENCES,
  type PreferencesPatch,
  preferencesPatchSchema,
  preferencesSchema,
  type PreferencesValues,
} from '@/lib/preferences-schema';

/** Query key for the cached user preferences. */
export const preferencesQueryKey = ['preferences'] as const;

/** Preferences live in a single row whose primary key is always this id. */
const PREFERENCES_ROW_ID = 1;

/**
 * Read the persisted preferences (M5), or {@link DEFAULT_PREFERENCES} when no row
 * has been written yet (fresh install). Never returns null, so every consumer
 * (createSession, the theme effect, the settings screen) gets a concrete value.
 * The stored row is validated through {@link preferencesSchema} at the read
 * boundary so a corrupt value surfaces rather than silently flowing through.
 */
export async function getPreferences(): Promise<PreferencesValues> {
  const rows = await db
    .select()
    .from(preferences)
    .where(eq(preferences.id, PREFERENCES_ROW_ID))
    .limit(1);
  const row = rows[0];
  if (!row) {
    return DEFAULT_PREFERENCES;
  }
  return preferencesSchema.parse({ unit: row.unit, themeMode: row.themeMode });
}

/**
 * Persist a partial preferences update and return the merged result. Validates
 * `patch` through {@link preferencesPatchSchema} before touching the DB, then
 * upserts the singleton row (insert with defaults on first write, update the
 * given fields on every subsequent write). An empty patch is a no-op: it returns
 * the current preferences without issuing SQL (an empty `set` is invalid).
 *
 * Callers should invalidate {@link preferencesQueryKey} on success so dependent
 * screens refetch.
 */
export async function updatePreferences(patch: PreferencesPatch): Promise<PreferencesValues> {
  const values = preferencesPatchSchema.parse(patch);
  if (Object.keys(values).length === 0) {
    return getPreferences();
  }
  const [row] = await db
    .insert(preferences)
    .values({ id: PREFERENCES_ROW_ID, ...DEFAULT_PREFERENCES, ...values })
    .onConflictDoUpdate({ target: preferences.id, set: values })
    .returning();
  if (!row) {
    throw new Error('updatePreferences: upsert returned no row');
  }
  return preferencesSchema.parse({ unit: row.unit, themeMode: row.themeMode });
}

/**
 * React Query hook for the persisted preferences. Preferences only change on
 * explicit user action, so they never go stale on their own; invalidate
 * {@link preferencesQueryKey} on writes. `enabled` defaults to `true`; pass
 * `false` to defer the read until it is safe (before migrations have created the
 * `preferences` table on first launch), mirroring `useActiveSession`.
 */
export function usePreferences(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: preferencesQueryKey,
    queryFn: getPreferences,
    staleTime: Infinity,
    enabled: options?.enabled ?? true,
  });
}
