/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // The repo has no test files yet; without this, `jest` exits non-zero ("No
  // tests found") and fails any `typecheck && lint && test` gate. An empty run
  // is a pass, not a regression. Self-resolves once the first test lands.
  passWithNoTests: true,
  // Allowlist ESM-published native deps so Babel transforms them instead of
  // choking on `import` syntax inside node_modules. pnpm resolves every dep to
  // its real path under `node_modules/.pnpm/<name>@<version>/...` (scoped `/`
  // encoded as `+`), so the allowlist is anchored on `.pnpm/` and matches by
  // package-name prefix. A pattern anchored on the first `node_modules/` would
  // ignore everything under `.pnpm`, including React Native's own jest preset
  // (`@react-native/js-polyfills`), and fail every suite at setup.
  transformIgnorePatterns: [
    'node_modules/.pnpm/(?!(jest-)?(react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?|@expo-google-fonts|react-navigation|@react-navigation|react-native-svg|react-native-css|nativewind|drizzle-orm|@rn-primitives))',
  ],
  moduleNameMapper: {
    // The local Drizzle module is the mock seam (never mock expo-sqlite directly).
    '^@/data/db$': '<rootDir>/__mocks__/db.ts',
    // NativeWind's styled() becomes a pass-through under Jest (no Metro CSS pipeline).
    '^nativewind$': '<rootDir>/__mocks__/nativewind.js',
    // Mirror the tsconfig `@/*` path alias.
    '^@/(.*)$': '<rootDir>/src/$1',
  },
};
