import { defineConfig } from "vitest/config";

/**
 * Test run for the core package. The coverage thresholds fail the run below 100%.
 *
 * @req NFR:runtime-conventions/core.coverage
 */
const config = defineConfig({
  test: {
    environment: "node",
    globalSetup: ["../../tools/verify-install.ts"],
    include: ["src/**/*.test.{ts,tsx}"],
    restoreMocks: true,
    coverage: {
      provider: "v8",
      include: ["src/**/*.{ts,tsx}"],
      exclude: [
        "src/**/*.test.{ts,tsx}",
        "src/index.ts",
        "src/**/index.ts",
        "src/**/generated/**",
        "src/test/error-fixtures.ts",
      ],
      thresholds: {
        lines: 100,
        functions: 100,
        statements: 100,
        branches: 100,
      },
    },
  },
});

export default config;
