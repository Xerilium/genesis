import { defineConfig } from "vitest/config";

/**
 * Test run for the shared tooling: the guard tests and the lint rule tests.
 *
 * @req FR:runtime-conventions/tooling.sideeffects
 * @req FR:runtime-conventions/tooling.consoleguard
 * @req FR:runtime-conventions/lint.guard
 */
const config = defineConfig({
  test: {
    include: ["*.test.ts", "eslint/*.test.js"],
    globalSetup: ["./verify-install.ts"],
    // The ESLint API parses whole files; a cold cache can pass the default timeout.
    hookTimeout: 60_000,
    testTimeout: 60_000,
  },
});

export default config;
