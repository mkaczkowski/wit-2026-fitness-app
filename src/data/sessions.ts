import { useQuery } from '@tanstack/react-query';
import { desc, eq, isNotNull, isNull } from 'drizzle-orm';
import { z } from 'zod';

import { db } from '@/data/db';
import { getPreferences } from '@/data/preferences';
import { type Session, sessions } from '@/db/schema';

/**
 * Per-set shapes. Gym sets log weight + reps; Cardio sets log duration (see
 * Domain.md). The two are a discriminated union on `category`, which mirrors
 * `ExerciseCategory` so a set carries the same category as its exercise.
 *
 * `exerciseId` references `exercises.id`; `order` is the set's position within
 * the session (0-based). Validation happens at the read boundary
 * ({@link parseSets}), not in the schema, per the Domain.md persistence lean.
 */
const gymSetSchema = z.object({
  category: z.literal('Gym'),
  exerciseId: z.number().int(),
  order: z.number().int().nonnegative(),
  // Weight in the user's unit; reps as a whole count.
  weight: z.number().nonnegative(),
  reps: z.number().int().nonnegative(),
});

const cardioSetSchema = z.object({
  category: z.literal('Cardio'),
  exerciseId: z.number().int(),
  order: z.number().int().nonnegative(),
  // Duration in seconds.
  durationSec: z.number().nonnegative(),
});

export const sessionSetSchema = z.discriminatedUnion('category', [
  gymSetSchema,
  cardioSetSchema,
]);

export const sessionSetsSchema = z.array(sessionSetSchema);

export type SessionSet = z.infer<typeof sessionSetSchema>;

/**
 * Exercise ids added to a session, in add-order (each references
 * `exercises.id`). Stored independently of `sets` so an exercise shows on the
 * active-session screen as soon as it is added (M2.3), before any set is logged.
 */
export const sessionExerciseIdsSchema = z.array(z.number().int().positive());

/**
 * Finish summary written when a session is completed (M2.7) and read by the
 * history screens (M3). Its presence is what marks a session as completed; an
 * active session has no summary.
 */
export const sessionSummarySchema = z.object({
  // ISO-8601 instant the session was finished.
  completedAt: z.string().min(1),
  exerciseCount: z.number().int().nonnegative(),
  setCount: z.number().int().nonnegative(),
  // Sum of weight * reps across Gym sets.
  totalVolume: z.number().nonnegative(),
  // Sum of durationSec across Cardio sets.
  totalDurationSec: z.number().nonnegative(),
});

export type SessionSummary = z.infer<typeof sessionSummarySchema>;

/** A session with its JSON columns parsed and validated into typed values. */
export type ParsedSession = Omit<Session, 'exerciseIds' | 'sets' | 'summary'> & {
  exerciseIds: number[];
  sets: SessionSet[];
  summary: SessionSummary | null;
};

/** Query key for the single active (in-progress) session. */
export const activeSessionQueryKey = ['session', 'active'] as const;

/** Query key for the completed-session history list. */
export const sessionHistoryQueryKey = ['session', 'history'] as const;

/**
 * Validate a stored JSON string column at the read boundary. Throws with the
 * column label and raw value on malformed data rather than silently dropping
 * it, so corruption surfaces instead of losing logged work.
 */
function parseJsonColumn<T>(schema: z.ZodType<T>, raw: string, label: string): T {
  let json: unknown;
  try {
    json = JSON.parse(raw);
  } catch (err) {
    throw new Error(`${label} has unparseable JSON: ${raw}`, { cause: err });
  }
  const result = schema.safeParse(json);
  if (!result.success) {
    throw new Error(`${label} is invalid: ${result.error.message} (raw: ${raw})`);
  }
  return result.data;
}

/** Parse a raw DB row into a fully-typed {@link ParsedSession}. */
function parseSession(row: Session): ParsedSession {
  return {
    ...row,
    exerciseIds: parseJsonColumn(
      sessionExerciseIdsSchema,
      row.exerciseIds,
      `Session ${row.id} exerciseIds`,
    ),
    sets: parseJsonColumn(sessionSetsSchema, row.sets, `Session ${row.id} sets`),
    // null summary (an active session) passes through unchanged.
    summary:
      row.summary === null
        ? null
        : parseJsonColumn(sessionSummarySchema, row.summary, `Session ${row.id} summary`),
  };
}

/**
 * The current active session (no summary yet), or `null` if none is in
 * progress. There is at most one active session at a time; the most recent is
 * returned defensively if more than one ever exists.
 */
export async function getActiveSession(): Promise<ParsedSession | null> {
  const rows = await db
    .select()
    .from(sessions)
    .where(isNull(sessions.summary))
    .orderBy(desc(sessions.id))
    .limit(1);
  const row = rows[0];
  return row ? parseSession(row) : null;
}

/** A single session by id, or `null` if it does not exist. */
export async function getSessionById(id: number): Promise<ParsedSession | null> {
  const rows = await db.select().from(sessions).where(eq(sessions.id, id)).limit(1);
  const row = rows[0];
  return row ? parseSession(row) : null;
}

/** Completed sessions (those with a summary), newest first, for history (M3). */
export async function getCompletedSessions(): Promise<ParsedSession[]> {
  const rows = await db
    .select()
    .from(sessions)
    .where(isNotNull(sessions.summary))
    .orderBy(desc(sessions.date), desc(sessions.id));
  return rows.map(parseSession);
}

/**
 * Start a new active session and return its id. `date` defaults to the insert
 * time; `sets` starts empty and `summary` stays NULL until the session is
 * finished. The session's `unit` is stamped from the current preference at
 * creation and never changed afterwards (M5), so each session keeps the unit it
 * was logged in regardless of later preference changes.
 */
export async function createSession(): Promise<number> {
  const { unit } = await getPreferences();
  const [row] = await db.insert(sessions).values({ unit }).returning({ id: sessions.id });
  if (!row) {
    throw new Error('createSession: insert returned no row');
  }
  return row.id;
}

/**
 * Start a workout: resume the in-progress session if one exists, otherwise
 * create a fresh one. Returns the active session id either way, so starting is
 * idempotent (a second tap re-enters the same session rather than orphaning the
 * first). There is at most one active session at a time.
 */
export async function startOrResumeSession(): Promise<number> {
  const active = await getActiveSession();
  return active ? active.id : createSession();
}

/**
 * Replace the logged sets on a session (the active-session edit path, M2.4).
 * Re-validates with Zod before persisting so malformed in-memory data never
 * reaches storage, and throws if no session matches `id`.
 */
export async function updateSessionSets(id: number, sets: SessionSet[]): Promise<void> {
  const updated = await db
    .update(sessions)
    .set({ sets: JSON.stringify(sessionSetsSchema.parse(sets)) })
    .where(eq(sessions.id, id))
    .returning({ id: sessions.id });
  if (updated.length === 0) {
    throw new Error(`updateSessionSets: no session with id ${id}`);
  }
}

/**
 * Add exercises to a session's membership list (M2.3). Appends each id not
 * already present, preserving existing order then the order given, so an
 * exercise surfaces on the active-session screen before any set is logged.
 * Ids already on the session are ignored (idempotent); if nothing new is added
 * the write is skipped. Throws if no session matches `id`.
 */
export async function addExercisesToSession(id: number, exerciseIds: number[]): Promise<void> {
  const session = await getSessionById(id);
  if (session === null) {
    throw new Error(`addExercisesToSession: no session with id ${id}`);
  }
  const merged = [...session.exerciseIds];
  for (const exerciseId of exerciseIds) {
    if (!merged.includes(exerciseId)) {
      merged.push(exerciseId);
    }
  }
  // Nothing new to add: skip the write rather than persist an identical value.
  if (merged.length === session.exerciseIds.length) {
    return;
  }
  const updated = await db
    .update(sessions)
    .set({ exerciseIds: JSON.stringify(sessionExerciseIdsSchema.parse(merged)) })
    .where(eq(sessions.id, id))
    .returning({ id: sessions.id });
  if (updated.length === 0) {
    throw new Error(`addExercisesToSession: no session with id ${id}`);
  }
}

/**
 * Finish a session by writing its summary, which moves it from active to
 * history. Re-validates the summary before persisting and throws if no session
 * matches `id`. Callers decide whether re-finishing an already-finished session
 * is allowed (query it first if that matters).
 */
export async function finishSession(id: number, summary: SessionSummary): Promise<void> {
  const updated = await db
    .update(sessions)
    .set({ summary: JSON.stringify(sessionSummarySchema.parse(summary)) })
    .where(eq(sessions.id, id))
    .returning({ id: sessions.id });
  if (updated.length === 0) {
    throw new Error(`finishSession: no session with id ${id}`);
  }
}

/**
 * Compute the finish summary from a session's logged sets (M2.7). The exercise
 * count is the number of distinct exercises that have at least one logged set
 * (an added-but-unlogged exercise contributed nothing to the workout, so it is
 * not counted); volume is the sum of weight × reps across Gym sets and duration
 * the sum of seconds across Cardio sets. `completedAt` is stamped at call time,
 * so call this when saving, not while previewing, to get the save instant.
 */
export function summarizeSession(session: ParsedSession): SessionSummary {
  const exerciseIds = new Set<number>();
  let totalVolume = 0;
  let totalDurationSec = 0;
  for (const set of session.sets) {
    exerciseIds.add(set.exerciseId);
    if (set.category === 'Gym') {
      totalVolume += set.weight * set.reps;
    } else {
      totalDurationSec += set.durationSec;
    }
  }
  return {
    completedAt: new Date().toISOString(),
    exerciseCount: exerciseIds.size,
    setCount: session.sets.length,
    totalVolume,
    totalDurationSec,
  };
}

/**
 * React Query hook for the active session. Backs the active-session screen
 * (M2.2) and the cold-start resume flow (M2.6). `enabled` defaults to `true`;
 * pass `false` to defer the read until it is safe (e.g. before migrations have
 * created the `sessions` table on first launch).
 */
export function useActiveSession(options?: { enabled?: boolean }) {
  return useQuery({
    queryKey: activeSessionQueryKey,
    queryFn: getActiveSession,
    enabled: options?.enabled ?? true,
  });
}

/** React Query hook for the completed-session history list (M3). */
export function useCompletedSessions() {
  return useQuery({
    queryKey: sessionHistoryQueryKey,
    queryFn: getCompletedSessions,
  });
}

/** Query key for a single session by id (read-only detail, M3.2). */
export function sessionByIdQueryKey(id: number | null) {
  return ['session', 'byId', id] as const;
}

/**
 * React Query hook for a single session by id, backing the read-only session
 * detail screen (M3.2). `enabled` only when `id` is defined; with `enabled:
 * false` a v5 query stays `pending`, so gate UI on `isLoading`, not `isPending`.
 * When disabled the key carries `null` (never a real id) so a disabled query
 * cannot share cache with a real session.
 */
export function useSession(id: number | undefined) {
  return useQuery({
    queryKey: sessionByIdQueryKey(id ?? null),
    queryFn: () => {
      if (id === undefined) {
        throw new Error('useSession: queryFn ran with an undefined id');
      }
      return getSessionById(id);
    },
    enabled: id !== undefined,
  });
}
