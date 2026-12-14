import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import noFileLevelReq from "./no-file-level-req.js";
import noReqInString from "./no-req-in-string.js";
import noShippedDevdependency from "./no-shipped-devdependency.js";
import runtimeConventions from "./runtime-conventions.js";

// Shipped source: no tests, no test support.
const SHIPPED = ["packages/*/src/**/*.{ts,tsx}"];
const NOT_SHIPPED = ["**/*.test.{ts,tsx}", "**/test/**/*.{ts,tsx}"];

/**
 * Bans `console` in packages.
 *
 * @req FR:runtime-conventions/lint.console
 */
const consoleBan = {
  files: ["packages/**/*.{ts,tsx}"],
  rules: { "no-console": "error" },
};

/**
 * Allows `console` in tests, scripts, and the console log provider.
 *
 * @req FR:runtime-conventions/lint.console.exclusions
 */
const consoleExclusions = {
  files: [
    ...NOT_SHIPPED,
    "scripts/**/*.{ts,tsx,js,mjs,cjs}",
    "packages/*/scripts/**/*.{ts,tsx,js,mjs,cjs}",
    "packages/core/src/logging/providers/console.ts",
  ],
  rules: { "no-console": "off" },
};

/**
 * Applies the pattern rules to shipped source and skips tests and test support.
 *
 * @req FR:runtime-conventions/lint.scope
 * @req FR:runtime-conventions/lint.scope.tests
 * @req FR:runtime-conventions/lint.state
 * @req FR:runtime-conventions/lint.reset
 * @req FR:runtime-conventions/lint.loose
 */
const patternRules = {
  files: SHIPPED,
  ignores: NOT_SHIPPED,
  rules: { "no-restricted-syntax": ["error", ...runtimeConventions] },
};

/**
 * Reports a `@req` tag in a file header or at the end of a code line.
 *
 * @req FR:runtime-conventions/lint.traceability
 */
const fileLevelReq = {
  files: ["packages/**/*.{ts,tsx}"],
  plugins: { local: { rules: { "no-file-level-req": noFileLevelReq } } },
  rules: { "local/no-file-level-req": "error" },
};

/**
 * Reports a `@req` tag inside a string.
 *
 * @req FR:runtime-conventions/lint.traceability.string
 */
const reqInString = {
  files: ["packages/**/*.{ts,tsx}", "tools/**/*.{ts,js,mjs,cjs}"],
  ignores: ["tools/eslint/no-req-in-string.test.js"],
  plugins: { localReq: { rules: { "no-req-in-string": noReqInString } } },
  rules: { "localReq/no-req-in-string": "error" },
};

/**
 * Reports a shipped-source import of a package that is not a runtime dependency.
 *
 * @req FR:runtime-conventions/lint.dependency
 */
const shippedDependency = {
  files: SHIPPED,
  ignores: NOT_SHIPPED,
  plugins: {
    localDeps: {
      rules: { "no-shipped-devdependency": noShippedDevdependency },
    },
  },
  rules: { "localDeps/no-shipped-devdependency": "error" },
};

/**
 * The repository lint configuration. `eslint.config.js` at the repository root re-exports it.
 *
 * @req FR:runtime-conventions/lint.@config
 */
const config = tseslint.config(
  {
    ignores: [
      "**/dist/**",
      "**/build/**",
      "**/coverage/**",
      "**/generated/**",
      "**/node_modules/**",
      "**/.claude/**",
      "**/.worktrees/**",
      // The docs site and its mockups hold static browser pages, not package code.
      "docs/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: { ...globals.browser, ...globals.es2022 },
    },
    rules: {
      // Allow intentionally-unused variables/args/destructures via `_` prefix.
      "@typescript-eslint/no-unused-vars": [
        "error",
        {
          argsIgnorePattern: "^_",
          varsIgnorePattern: "^_",
          destructuredArrayIgnorePattern: "^_",
        },
      ],
    },
  },
  {
    files: ["**/*.{js,mjs,cjs}", "tools/**/*.ts", "**/vitest.config.ts"],
    languageOptions: { globals: { ...globals.node, ...globals.es2022 } },
  },
  {
    files: [...NOT_SHIPPED, "packages/*/test/**"],
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
  },
  {
    // Build scripts for the docs site read untyped markdown and HTML trees.
    files: ["scripts/**/*.ts"],
    rules: { "@typescript-eslint/no-explicit-any": "off" },
  },
  consoleBan,
  consoleExclusions,
  patternRules,
  fileLevelReq,
  reqInString,
  shippedDependency,
);

export default config;
