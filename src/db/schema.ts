import { sql } from 'drizzle-orm';
import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

import type { ThemeMode, Unit } from '@/lib/units';

/**
 * Placeholder table — exists only to generate a real migration and prove the
 * pipeline runs end to end. Feature tables (exercises, sessions, sets) arrive
 * with their milestones.
 *
 * NOT NULL columns are always paired with a default: drizzle-kit otherwise emits
 * `ADD COLUMN ... NOT NULL` with no default, which crashes on devices with
 * existing rows (see Stack Deviations).
 */
export const appMeta = sqliteTable('app_meta', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(current_timestamp)`),
});

export type AppMeta = typeof appMeta.$inferSelect;

/** The two exercise groupings the app supports (see Domain.md). */
export type ExerciseCategory = 'Cardio' | 'Gym';

/**
 * Exercise catalog: both seeded entries and user-created custom exercises live
 * here, distinguished by `isCustom` (Decisions: custom exercises share this
 * table with an `isCustom` flag). Non-key columns default per the NOT NULL rule
 * in Stack Deviations; `name` is required at insert time.
 */
export const exercises = sqliteTable('exercises', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  name: text('name').notNull(),
  category: text('category').$type<ExerciseCategory>().notNull().default('Gym'),
  type: text('type').notNull().default(''),
  instructions: text('instructions').notNull().default(''),
  isCustom: integer('is_custom', { mode: 'boolean' }).notNull().default(false),
});

export type Exercise = typeof exercises.$inferSelect;
export type NewExercise = typeof exercises.$inferInsert;

/**
 * A training session: one dated collection of logged sets (see Domain.md).
 *
 * `sets` and `summary` are raw JSON text columns, not join tables (Domain.md
 * persistence lean: shapes likely to evolve live in a JSON column, validated
 * with Zod at the read boundary). The typed shapes and their parsers live in
 * `src/data/sessions.ts`; this table only stores the serialized strings.
 *
 * Active vs. completed: a session is active while `summary` is NULL and becomes
 * history once finished (M2.7 writes the summary). `sets` and `date` follow the
 * NOT NULL + default rule from Stack Deviations so a migration can never emit a
 * defaultless NOT NULL column.
 */
export const sessions = sqliteTable('sessions', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  // ISO-8601 start instant; the session's canonical date for history grouping.
  date: text('date')
    .notNull()
    .default(sql`(current_timestamp)`),
  // JSON-encoded number[] of exercise ids added to the session, in add-order
  // (see src/data/sessions.ts). Empty array by default.
  exerciseIds: text('exercise_ids').notNull().default('[]'),
  // JSON-encoded SessionSet[] (see src/data/sessions.ts). Empty array while no
  // set has been logged yet.
  sets: text('sets').notNull().default('[]'),
  // JSON-encoded SessionSummary, written on finish (M2.7). NULL while active.
  summary: text('summary'),
  // Weight unit the session was logged in (M5). Stamped at creation from the
  // current preference and never rewritten, so each session keeps its own unit
  // (no conversion of past history). Defaults to 'kg' per the NOT NULL + default
  // rule, which also back-fills pre-M5 rows to kg (the only unit before M5).
  unit: text('unit').$type<Unit>().notNull().default('kg'),
});

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;

/**
 * User preferences (M5): a single persisted row (`id` is always 1) holding the
 * weight `unit` applied to new sessions and the `themeMode` override. A singleton
 * row rather than a key-value table so each preference is a typed column with one
 * validation point. Non-key columns follow the NOT NULL + default rule (Stack
 * Deviations) so a fresh insert and the generated migration are both crash-safe.
 */
export const preferences = sqliteTable('preferences', {
  id: integer('id').primaryKey(),
  unit: text('unit').$type<Unit>().notNull().default('kg'),
  themeMode: text('theme_mode').$type<ThemeMode>().notNull().default('system'),
});

export type Preferences = typeof preferences.$inferSelect;
export type NewPreferences = typeof preferences.$inferInsert;
