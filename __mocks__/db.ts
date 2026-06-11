import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';

// Jest mock seam: feature tests get a stub Drizzle instance instead of booting
// native SQLite. Tests that exercise queries override individual methods.
export const db = {} as ExpoSQLiteDatabase;
