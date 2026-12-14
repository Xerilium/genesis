import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Linter, RuleTester } from "eslint";
import tsParser from "@typescript-eslint/parser";
import { describe, expect, it } from "vitest";
import rule from "./no-req-in-string.js";

RuleTester.describe = describe;
RuleTester.it = it;

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    ecmaVersion: 2022,
    sourceType: "module",
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

// One report per tag found, so `{ line }` is what every invalid case asserts.
const at = (line) => ({ messageId: "inString", line });

ruleTester.run("no-req-in-string", rule, {
  valid: [
    {
      name: "a tag on a comment line above the test is not a string literal",
      code: `// @req FR:foo/bar
it('does the thing', () => {});`,
    },
    {
      name: "a comment INSIDE the call (after the opening punctuator) is not a string literal",
      code: `it(/** @req FR:foo/bar */ 'does the thing', () => {});`,
    },
    {
      name: "a string literal with no tag is not flagged",
      code: `it('does the thing', () => {});`,
    },
    {
      name: "a template literal with no tag is not flagged",
      code: `it(\`does the thing\`, () => {});`,
    },
    {
      name: "a string that only mentions a requirement id in prose, without the @req marker, is not flagged",
      code: `it('covers FR:foo/bar end to end', () => {});`,
    },
  ],

  invalid: [
    {
      name: "a tag inside an `it` title (single-quoted string) reports",
      code: `it('does the thing @req FR:foo/bar', () => {});`,
      errors: [at(1)],
    },
    {
      name: "a tag inside a `describe` title reports",
      code: `describe('the feature @req FR:foo/bar', () => {});`,
      errors: [at(1)],
    },
    {
      name: "a tag inside a template-literal title reports",
      code: "it(`does the thing @req FR:foo/bar`, () => {});",
      errors: [at(1)],
    },
    {
      name: "an NFR tag inside a string reports",
      code: `it('is fast @req NFR:foo/bar', () => {});`,
      errors: [at(1)],
    },
    {
      name: "two tags in one string each report individually",
      code: `it('does two things @req FR:foo/one @req FR:foo/two', () => {});`,
      errors: [at(1), at(1)],
    },
    {
      name: "a tag inside a string that is not a test title also reports — any string literal is invisible to the scanner",
      code: `export const NOTE = 'see @req FR:foo/bar for context';`,
      errors: [at(1)],
    },
    {
      name: "a tag on the second line of a multi-line template literal reports at its real line",
      code: `it(\`does the thing
  @req FR:foo/bar\`, () => {});`,
      errors: [at(2)],
    },
  ],
});

describe("scope: packages/** and tools/**", () => {
  // Rooted at the repo so a `files` glob matches the paths passed to `verify`.
  const linter = new Linter({ cwd: REPO_ROOT });
  const config = {
    files: ["packages/**/*.{ts,tsx}", "tools/**/*.{ts,js,mjs,cjs}"],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2022,
      sourceType: "module",
    },
    plugins: { localReq: { rules: { "no-req-in-string": rule } } },
    rules: { "localReq/no-req-in-string": "error" },
  };

  // @req FR:runtime-conventions/lint.traceability.string
  it("a package source file carrying a string-literal @req tag is in scope", () => {
    // Built from parts so this fixture's own tag text is not a finding.
    const tag = ["@req", "FR:foo/bar"].join(" ");
    const code = `export const NOTE = 'see ${tag} for context';`;
    const messages = linter.verify(
      code,
      { ...config, files: ["packages/core/src/example.ts"] },
      "packages/core/src/example.ts",
    );
    expect(messages.length).toBeGreaterThan(0);
  });

  it("the sibling rule's own test fixtures (tools/eslint/no-file-level-req.test.js) are in scope and clean", () => {
    // That file builds its tag text from parts (`['@', 'req'].join('')`)
    // since it tests comment PLACEMENT, not string content, so it carries zero
    // real string-literal `@req` occurrences despite being covered by this
    // rule's `files` glob (not glob-excluded).
    const messages = linter.verify(
      fs.readFileSync(
        path.join(REPO_ROOT, "tools/eslint/no-file-level-req.test.js"),
        "utf8",
      ),
      { ...config, files: ["tools/eslint/no-file-level-req.test.js"] },
      "tools/eslint/no-file-level-req.test.js",
    );
    expect(messages.length).toBe(0);
  });
});
