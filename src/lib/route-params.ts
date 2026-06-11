/**
 * Parse a numeric route param (Expo Router delivers params as strings) into a
 * finite number, or `undefined` when absent or non-numeric. Shared by the
 * exercise detail (`detail.tsx`) and edit (`edit-exercise.tsx`) screens, which
 * both feed the result to `useExercise` (M4.5 extraction).
 */
export function parseRouteId(value: string | undefined): number | undefined {
  // Treat an empty string as absent: Number('') is 0, a finite-but-invalid id
  // (SQLite rows start at 1) that would otherwise fire a guaranteed-miss query.
  if (value === undefined || value === '') return undefined;
  const id = Number(value);
  return Number.isFinite(id) ? id : undefined;
}
