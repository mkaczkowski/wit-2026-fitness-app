import { sql } from 'drizzle-orm';

import { db } from '@/data/db';
import { type NewExercise, exercises } from '@/db/schema';

/**
 * Curated starter catalog. No external/remote source was finalized (see the
 * open decision in Decisions.md), so the seed is a small hand-picked list that
 * covers both categories on a fresh install. All entries are catalog (not
 * custom) exercises; `isCustom` defaults to false.
 *
 * `type` is a free-form sub-classification (muscle group for Gym, modality for
 * Cardio) surfaced as the TYPE chip on the detail screen.
 */
const SEED_EXERCISES: readonly NewExercise[] = [
  // Gym
  {
    name: 'Barbell Back Squat',
    category: 'Gym',
    type: 'Legs',
    instructions:
      'Rest the bar across your upper back, brace your core, and squat until your hips drop below your knees. Drive through your heels to stand.',
  },
  {
    name: 'Bench Press',
    category: 'Gym',
    type: 'Chest',
    instructions:
      'Lie on the bench, lower the bar to mid-chest with elbows tucked, then press it back up until your arms are straight.',
  },
  {
    name: 'Deadlift',
    category: 'Gym',
    type: 'Back',
    instructions:
      'Hinge at the hips with a flat back, grip the bar outside your knees, and stand tall by driving your hips forward.',
  },
  {
    name: 'Overhead Press',
    category: 'Gym',
    type: 'Shoulders',
    instructions:
      'From racked at the shoulders, press the bar overhead until your arms lock out, then lower under control.',
  },
  {
    name: 'Pull-Up',
    category: 'Gym',
    type: 'Back',
    instructions:
      'Hang from the bar with an overhand grip and pull your chin above the bar, then lower until your arms are straight.',
  },
  {
    name: 'Dumbbell Bicep Curl',
    category: 'Gym',
    type: 'Arms',
    instructions:
      'Curl the dumbbells toward your shoulders without swinging, squeeze at the top, then lower slowly.',
  },
  // Cardio
  {
    name: 'Running',
    category: 'Cardio',
    type: 'Endurance',
    instructions:
      'Maintain a steady pace at a conversational effort, landing softly mid-foot and keeping an upright posture.',
  },
  {
    name: 'Cycling',
    category: 'Cardio',
    type: 'Endurance',
    instructions:
      'Pedal at a consistent cadence, adjusting resistance to hold your target effort.',
  },
  {
    name: 'Rowing',
    category: 'Cardio',
    type: 'Full Body',
    instructions:
      'Drive with your legs first, then swing back and pull the handle to your sternum; reverse the order on the recovery.',
  },
  {
    name: 'Jump Rope',
    category: 'Cardio',
    type: 'Conditioning',
    instructions:
      'Turn the rope from your wrists and hop just high enough to clear it, staying light on the balls of your feet.',
  },
];

// Dedupe concurrent callers (React Strict Mode / fast-refresh can fire the
// seeding effect twice in the same JS context): both would otherwise pass the
// count check before either insert lands and double-seed the catalog.
let seedInFlight: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  const rows = await db.select({ count: sql<number>`count(*)` }).from(exercises);
  const count = Number(rows[0]?.count ?? 0);

  if (count > 0) {
    return;
  }

  await db.insert(exercises).values([...SEED_EXERCISES]);
}

/**
 * Populate the exercise catalog on first launch. Idempotent: if any exercises
 * already exist, it does nothing, so it is safe to call on every startup, and
 * concurrent calls share a single in-flight run.
 */
export function seedExercises(): Promise<void> {
  if (!seedInFlight) {
    seedInFlight = runSeed().catch((err: unknown) => {
      // Clear the cache on failure so a later launch can retry the seed.
      seedInFlight = null;
      throw err;
    });
  }
  return seedInFlight;
}
