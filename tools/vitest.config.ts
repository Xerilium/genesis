import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['*.test.ts', 'eslint/*.test.js'],
    globalSetup: ['./verify-install.ts'],
    // The ESLint API parses whole files; a cold cache can pass the default timeout.
    hookTimeout: 60_000,
    testTimeout: 60_000,
  },
});
