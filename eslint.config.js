import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import noFileLevelReq from './tools/eslint/no-file-level-req.js';
import noReqInString from './tools/eslint/no-req-in-string.js';
import noShippedDevdependency from './tools/eslint/no-shipped-devdependency.js';
import runtimeConventions from './tools/eslint/runtime-conventions.js';

/** Shipped source: no tests, no test support. */
const SHIPPED = ['packages/*/src/**/*.{ts,tsx}'];
const NOT_SHIPPED = ['**/*.test.{ts,tsx}', '**/test/**/*.{ts,tsx}'];

// @req FR:runtime-conventions/lint.@config
export default tseslint.config(
  {
    ignores: [
      '**/dist/**',
      '**/build/**',
      '**/coverage/**',
      '**/generated/**',
      '**/node_modules/**',
      '**/.claude/**',
      '**/.worktrees/**',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.browser, ...globals.es2022 },
    },
    rules: {
      // Allow intentionally-unused variables/args/destructures via `_` prefix.
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', destructuredArrayIgnorePattern: '^_' },
      ],
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}', 'tools/**/*.ts', '**/vitest.config.ts'],
    languageOptions: { globals: { ...globals.node, ...globals.es2022 } },
  },
  {
    files: [...NOT_SHIPPED, 'packages/*/test/**'],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    // @req FR:runtime-conventions/lint.console
    files: ['packages/**/*.{ts,tsx}'],
    rules: { 'no-console': 'error' },
  },
  {
    // @req FR:runtime-conventions/lint.console.exclusions
    files: [
      ...NOT_SHIPPED,
      'scripts/**/*.{ts,tsx,js,mjs,cjs}',
      'packages/*/scripts/**/*.{ts,tsx,js,mjs,cjs}',
      'packages/core/src/logging/providers/console.ts',
    ],
    rules: { 'no-console': 'off' },
  },
  {
    // @req FR:runtime-conventions/lint.scope
    // @req FR:runtime-conventions/lint.state
    // @req FR:runtime-conventions/lint.reset
    // @req FR:runtime-conventions/lint.loose
    files: SHIPPED,
    ignores: NOT_SHIPPED,
    rules: { 'no-restricted-syntax': ['error', ...runtimeConventions] },
  },
  {
    // @req FR:runtime-conventions/lint.traceability
    files: ['packages/**/*.{ts,tsx}'],
    plugins: { local: { rules: { 'no-file-level-req': noFileLevelReq } } },
    rules: { 'local/no-file-level-req': 'error' },
  },
  {
    // @req FR:runtime-conventions/lint.traceability.string
    files: ['packages/**/*.{ts,tsx}', 'tools/**/*.{ts,js,mjs,cjs}'],
    ignores: ['tools/eslint/no-req-in-string.test.js'],
    plugins: { localReq: { rules: { 'no-req-in-string': noReqInString } } },
    rules: { 'localReq/no-req-in-string': 'error' },
  },
  {
    // @req FR:runtime-conventions/lint.dependency
    files: SHIPPED,
    ignores: NOT_SHIPPED,
    plugins: { localDeps: { rules: { 'no-shipped-devdependency': noShippedDevdependency } } },
    rules: { 'localDeps/no-shipped-devdependency': 'error' },
  },
);
