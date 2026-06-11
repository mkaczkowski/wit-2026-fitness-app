import { drizzle } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from '@/db/schema';

// This module is the Jest mock seam: tests mock `@/data/db`, never `expo-sqlite`
// (mocking expo-sqlite drags Reanimated/Worklets/native into the Jest VM).
const sqlite = openDatabaseSync('wit-fitness.db', { enableChangeListener: true });

export const db = drizzle(sqlite, { schema });
