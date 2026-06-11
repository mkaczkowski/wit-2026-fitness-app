import type { Config } from 'drizzle-kit';

// Kept outside tsconfig#include on purpose — tsc complains about it, drizzle-kit
// loads it directly.
export default {
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/db/schema.ts',
  out: './src/db/migrations',
} satisfies Config;
