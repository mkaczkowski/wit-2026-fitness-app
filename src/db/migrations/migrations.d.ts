// Hand-written: the generated migrations.js ships no types, so useMigrations()
// would otherwise infer `any`. Mirrors the shape drizzle's migrator expects.
declare const migrations: {
  journal: {
    entries: { idx: number; when: number; tag: string; breakpoints: boolean }[];
  };
  migrations: Record<string, string>;
};

export default migrations;
