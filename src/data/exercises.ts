import { useQuery } from '@tanstack/react-query';
import { asc, eq } from 'drizzle-orm';

import { db } from '@/data/db';
import { type Exercise, exercises } from '@/db/schema';
import {
  exerciseEditSchema,
  type ExerciseEditValues,
  exerciseFormSchema,
  type ExerciseFormValues,
} from '@/lib/exercise-schema';

/** Query key for the cached exercise catalog. */
export const exercisesQueryKey = ['exercises'] as const;

/** Read the full exercise catalog (seeded + custom), ordered by name. */
export async function getExercises(): Promise<Exercise[]> {
  return db.select().from(exercises).orderBy(asc(exercises.name));
}

/**
 * Insert a user-created custom exercise (M4.1) and return the persisted row.
 * Re-validates `input` through {@link exerciseFormSchema} so the trim/required
 * rules hold even if a caller bypasses the form, and stamps `isCustom: true` to
 * distinguish it from the seeded catalog (M4.2 surfaces that distinction).
 *
 * Callers should invalidate {@link exercisesQueryKey} on success so the catalog
 * refetches and the new exercise appears in the list.
 */
export async function createCustomExercise(input: ExerciseFormValues): Promise<Exercise> {
  const values = exerciseFormSchema.parse(input);
  const [created] = await db
    .insert(exercises)
    .values({
      name: values.name,
      category: values.category,
      type: values.type,
      isCustom: true,
    })
    .returning();
  if (!created) {
    throw new Error('Failed to create custom exercise: insert returned no row');
  }
  return created;
}

/**
 * Update an existing exercise (M4.4) and return the persisted row. Re-validates
 * `input` through {@link exerciseEditSchema} so the trim/required rules hold even
 * if a caller bypasses the form. Edits name, category, type, and instructions;
 * `isCustom` is intentionally left unchanged (an edit never reclassifies a seeded
 * vs. custom exercise). Throws if no row matches `id`.
 *
 * Callers should invalidate {@link exercisesQueryKey} on success so both the list
 * and the detail screen refetch the updated values.
 */
export async function updateExercise(id: number, input: ExerciseEditValues): Promise<Exercise> {
  const values = exerciseEditSchema.parse(input);
  const [updated] = await db
    .update(exercises)
    .set({
      name: values.name,
      category: values.category,
      type: values.type,
      instructions: values.instructions,
    })
    .where(eq(exercises.id, id))
    .returning();
  if (!updated) {
    throw new Error(`Failed to update exercise: no exercise with id ${id}`);
  }
  return updated;
}

/**
 * Shared cache config for every catalog read. The catalog only changes on
 * explicit user action (custom exercises), so it never goes stale on its own;
 * invalidate {@link exercisesQueryKey} on those writes.
 */
const exercisesQueryOptions = {
  queryKey: exercisesQueryKey,
  queryFn: getExercises,
  staleTime: Infinity,
} as const;

/** React Query hook backing the exercise list screen. */
export function useExercises() {
  return useQuery(exercisesQueryOptions);
}

/**
 * Read a single exercise by id off the cached catalog. Shares {@link useExercises}'
 * query (key + cache) via `select`, so a navigation from the list resolves
 * instantly without a second read. Disabled when `id` is missing so a bare
 * `/detail` navigation does not trigger a catalog fetch; resolves to `undefined`
 * when no row matches (e.g. a stale/invalid route param).
 */
export function useExercise(id: number | undefined) {
  return useQuery({
    ...exercisesQueryOptions,
    enabled: id !== undefined,
    select: (rows): Exercise | undefined =>
      id === undefined ? undefined : rows.find((exercise) => exercise.id === id),
  });
}

/**
 * The cached catalog indexed by id, for screens that resolve many exercises by
 * id (the active session, finish summary, and read-only session detail). Builds
 * the `Map` once per catalog change via `select` and returns `undefined` while
 * the catalog is still loading.
 */
export function useExerciseById(): Map<number, Exercise> | undefined {
  return useQuery({
    ...exercisesQueryOptions,
    select: (rows): Map<number, Exercise> => {
      const map = new Map<number, Exercise>();
      for (const exercise of rows) {
        map.set(exercise.id, exercise);
      }
      return map;
    },
  }).data;
}
