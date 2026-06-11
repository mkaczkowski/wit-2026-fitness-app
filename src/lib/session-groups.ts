import type { SessionSet } from '@/data/sessions';
import type { Exercise, ExerciseCategory } from '@/db/schema';
import { formatWeight, type Unit } from '@/lib/units';

/** Sets for one exercise, grouped under the exercise they belong to. */
export type ExerciseGroup = {
  exerciseId: number;
  name: string;
  // The exercise's category drives which logging inputs render (Gym vs Cardio).
  // `undefined` when the id is not in the catalog (e.g. a deleted exercise), in
  // which case logging inputs are hidden since we cannot know its set shape.
  category: ExerciseCategory | undefined;
  sets: SessionSet[];
};

/**
 * Build a session's exercise groups in display order: the exercises added to the
 * session (`exerciseIds`, M2.3) first, then any exercise that only appears in
 * logged sets (defensive , should not happen, since logging targets an added
 * exercise). Each group carries its own logged sets. Names are resolved off the
 * cached catalog; an unknown id (e.g. a deleted exercise) falls back to a stable
 * label rather than throwing. Shared by the active-session screen (M2.4) and the
 * finish summary (M2.7).
 */
export function buildExerciseGroups(
  exerciseIds: number[],
  sets: SessionSet[],
  exerciseById: Map<number, Exercise>,
): ExerciseGroup[] {
  // Group sets by exercise in a single pass.
  const setsByExercise = new Map<number, SessionSet[]>();
  for (const set of sets) {
    const existing = setsByExercise.get(set.exerciseId);
    if (existing === undefined) {
      setsByExercise.set(set.exerciseId, [set]);
    } else {
      existing.push(set);
    }
  }
  // Display order: added exercises first, then any that only appear in sets.
  const orderedIds = [...exerciseIds];
  const seen = new Set(exerciseIds);
  for (const set of sets) {
    if (!seen.has(set.exerciseId)) {
      seen.add(set.exerciseId);
      orderedIds.push(set.exerciseId);
    }
  }
  return orderedIds.map((exerciseId) => {
    const exercise = exerciseById.get(exerciseId);
    return {
      exerciseId,
      name: exercise?.name ?? `Exercise #${exerciseId}`,
      category: exercise?.category,
      sets: setsByExercise.get(exerciseId) ?? [],
    };
  });
}

/**
 * Short label for a logged set chip (e.g. `60 kg × 8` for Gym, `5:00` for
 * Cardio). The Gym weight carries the session's `unit` so the chip is never an
 * ambiguous bare number (M5).
 */
export function setChipLabel(set: SessionSet, unit: Unit): string {
  if (set.category === 'Gym') {
    return `${formatWeight(set.weight, unit)} × ${set.reps}`;
  }
  if (set.category === 'Cardio') {
    const minutes = Math.floor(set.durationSec / 60);
    const seconds = set.durationSec % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
  // Exhaustiveness guard: a new set category must add a branch here rather than
  // silently rendering as Cardio.
  throw new Error(`setChipLabel: unhandled set category ${(set as SessionSet).category}`);
}
