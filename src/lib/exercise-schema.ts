import { z } from 'zod';

import type { ExerciseCategory } from '@/db/schema';

/**
 * The category options offered by the create/edit exercise form, in display
 * order. Typed against {@link ExerciseCategory} so it stays in sync with the
 * schema's category union.
 */
export const EXERCISE_CATEGORIES = ['Cardio', 'Gym'] as const satisfies readonly ExerciseCategory[];

/**
 * Shared validation for the create-custom-exercise form (M4.1) and the edit form
 * (M4.4). It is the single source of truth for what a valid custom exercise is:
 * a non-empty `name` and a `Cardio`/`Gym` `category`; `type` (muscle group for
 * Gym, modality for Cardio) is optional free text. `name`/`type` are trimmed so
 * a whitespace-only name is rejected and trailing spaces never reach the DB.
 *
 * Used both by the form (via `zodResolver`) and by `createCustomExercise` at the
 * data boundary, so the same rules apply whoever calls the mutation.
 */
export const exerciseFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(80, 'Name must be 80 characters or fewer'),
  category: z.enum(EXERCISE_CATEGORIES),
  type: z.string().trim().max(40, 'Type must be 40 characters or fewer'),
});

export type ExerciseFormValues = z.infer<typeof exerciseFormSchema>;

/**
 * Validation for the edit-exercise form (M4.4). Reuses every rule from
 * {@link exerciseFormSchema} (the create form's single source of truth) and adds
 * the optional `instructions` field, which the detail screen displays but the
 * create form does not capture. Trimmed so trailing whitespace never reaches the
 * DB; empty instructions are allowed.
 *
 * Used both by the edit form (via `zodResolver`) and by `updateExercise` at the
 * data boundary, so the same rules apply whoever calls the mutation.
 */
export const exerciseEditSchema = exerciseFormSchema.extend({
  instructions: z.string().trim().max(1000, 'Instructions must be 1000 characters or fewer'),
});

export type ExerciseEditValues = z.infer<typeof exerciseEditSchema>;
