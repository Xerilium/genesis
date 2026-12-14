import path from "node:path";
import { fileURLToPath } from "node:url";
import { Linter, RuleTester } from "eslint";
import tsParser from "@typescript-eslint/parser";
import { describe, expect, it } from "vitest";
import rule from "./no-file-level-req.js";

RuleTester.describe = describe;
RuleTester.it = it;

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

// This suite's FIXTURES are @req text -- it tests where a tag may sit, not
// whether it resolves. Written without the literal marker so this `.js` file
// does not read its own fixtures as broken references to a fictional `FR:foo/bar`.
const TAG = ["@", "req"].join("");

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    ecmaVersion: 2022,
    sourceType: "module",
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
});

// One report per tag line, so `{ line }` is what every invalid case asserts.
const at = (line) => ({ messageId: "fileLevel", line });

// A tag at the end of a line of code: right element, unreadable position.
const trailing = (line) => ({ messageId: "trailing", line });

describe("tag placement", () => {
  const linter = new Linter({ cwd: REPO_ROOT });
  const config = {
    files: ["**/*.ts"],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2022,
      sourceType: "module",
    },
    plugins: { local: { rules: { "no-file-level-req": rule } } },
    rules: { "local/no-file-level-req": "error" },
  };

  // @req FR:runtime-conventions/lint.traceability.header
  it("reports a tag in a file header and a tag at the end of a code line", () => {
    const header = `/**\n * ${TAG} FR:foo/bar\n */\nexport * from './x';`;
    const trailingTag = `export const A = 1; // ${TAG} FR:foo/bar`;
    for (const code of [header, trailingTag]) {
      expect(linter.verify(code, config, "a.ts"), code).toHaveLength(1);
    }
  });

  it("accepts a tag on the element that it documents", () => {
    const code = `/**\n * ${TAG} FR:foo/bar\n */\nexport const A = 1;`;
    expect(linter.verify(code, config, "a.ts")).toEqual([]);
  });
});

ruleTester.run("no-file-level-req", rule, {
  valid: [
    {
      name: "JSDoc on an exported function is that function’s doc comment",
      code: `/**
 * Does the thing.
 * ${TAG} FR:foo/bar
 */
export function f() {}`,
    },
    {
      name: "JSDoc on an exported const",
      code: `/**
 * ${TAG} FR:foo/bar
 */
export const A = 1;`,
    },
    {
      name: "JSDoc on an export default",
      code: `/**
 * ${TAG} FR:foo/bar
 */
export default function f() {}`,
    },
    {
      name: "line-comment doc block where the tag is not the last line",
      code: `// ${TAG} FR:foo/bar
// Explains the export.
export function f() {}`,
    },
    {
      name: "a disable directive between the doc comment and its declaration does not orphan the block",
      code: `/**
 * ${TAG} FR:foo/bar
 */
// eslint-disable-next-line no-console
export function f() {
  console.log('x');
}`,
    },
    {
      name: "a tag on a declaration below the imports is attached",
      code: `import x from 'y';

// ${TAG} FR:foo/bar
export function f() {
  return x;
}`,
    },
    {
      name: "a tag on a non-exported declaration below the first statement is attached",
      code: `import x from 'y';

/**
 * ${TAG} FR:foo/bar
 */
const v = x;
export default v;`,
    },
    {
      name: "a tag on a barrel re-export line below the first one is attached",
      code: `export { a } from './a';

// The remainder.
// ${TAG} FR:foo/bar
export { b } from './b';`,
    },
    {
      name: "a tag on a nested element — JSX, `it(...)` — is attached",
      code: `import { it } from 'vitest';

export function C() {
  return (
    <div>
      {/* ${TAG} FR:foo/jsx */}
      <span />
    </div>
  );
}

it('does the thing', () => {
  // ${TAG} FR:foo/test
  expect(1).toBe(1);
});`,
    },
    {
      name: "a disable directive bridges a mid-file doc block to its declaration",
      code: `import x from 'y';

/**
 * ${TAG} FR:foo/bar
 */
// eslint-disable-next-line no-console
export function f() {
  console.log(x);
}`,
    },
    {
      name: "a comment-only file has nothing to attach a tag to",
      code: `/**
 * ${TAG} FR:foo/bar
 */`,
    },
    {
      name: "a header with no tag",
      code: `/**
 * Just prose.
 */
import x from 'y';
export default x;`,
    },
    {
      // The boundary of the trailing check: this comment sits after an OPENING
      // punctuator, so it is inside an expression rather than behind a
      // statement. It is unreadable to the scanner like a trailing tag, but it
      // needs its own rule.
      name: "a tag in an `it(...)` title position is not a trailing tag",
      code: `it(/** ${TAG} FR:foo/bar */ 'works', () => {});`,
    },
    {
      // A second, narrower boundary: a `case` label closes at `:`, not at the
      // end of a unit — its consequent statements are the unit, and a tag
      // trailing THOSE already reports (see the invalid case below). A tag
      // with nothing but the label before it is a known, documented gap, not
      // a silently-passing one — see the rule header.
      name: "a tag trailing a bare `case` label (nothing but the colon before it) is a known gap",
      code: `export function f(x) {
  switch (x) {
    case 1: // ${TAG} FR:foo/bar
      return 1;
  }
}`,
    },
  ],

  invalid: [
    {
      // Right element, unreadable position: the line starts with `export`, so
      // Catalyst's COMMENT_LINE_PATTERN drops the tag and the requirement
      // reports uncovered. Nothing about the element it documents saves it.
      name: "trailing tag on the file’s LAST line is unreadable to the scanner",
      code: `import x from 'y';
export const A = x; // ${TAG} FR:foo/bar`,
      errors: [trailing(2)],
    },
    {
      // Diagnosed as unreadable, not as detached: the trailing check runs
      // before the forward walk, so the blank line below never gets a say.
      name: "trailing tag followed by a blank line reports as unreadable, not as a header",
      code: `import x from 'y';
export const A = x; // ${TAG} FR:foo/bar

export const B = 2;`,
      errors: [trailing(2)],
    },
    {
      name: "trailing tag on a non-first import is unreadable too",
      code: `import a from 'a';
import x from 'y'; // ${TAG} FR:foo/bar
export default [a, x];`,
      errors: [trailing(2)],
    },
    {
      // Nesting changes nothing: the line still starts with code.
      name: "trailing tag inside a function body is unreadable",
      code: `function f() {
  const v = 1; // ${TAG} FR:foo/bar
  return v;
}
export default f;`,
      errors: [trailing(2)],
    },
    {
      // The bypass the trailing check also closes: the same header tag, moved
      // to the end of the first import's line. Read forward it would attach to
      // `export const B` and pass.
      name: "trailing tag on a FIRST-position import is both a header slot and unreadable",
      code: `import x from 'y'; // ${TAG} FR:foo/bar
export const B = x;`,
      errors: [trailing(1)],
    },
    {
      name: "trailing tag on a NON-exported first declaration reports",
      code: `const v = 1; // ${TAG} FR:foo/bar
export default v;`,
      errors: [trailing(1)],
    },
    {
      // A field trailing on `;` — the property signature's own range includes
      // the semicolon, same as a statement.
      name: "trailing tag on a type/interface field (semicolon separator) reports",
      code: `type Foo = {
  mode?: string; // ${TAG} FR:foo/bar
  other: string;
};
export default {} as Foo;`,
      errors: [trailing(2)],
    },
    {
      // Same field, comma separator instead — both are valid TS member
      // separators and both must be caught the same way.
      name: "trailing tag on a type/interface field (comma separator) reports",
      code: `type Foo = {
  mode?: string, // ${TAG} FR:foo/bar
  other: string,
};
export default {} as Foo;`,
      errors: [trailing(2)],
    },
    {
      // Object properties do NOT include the trailing comma in their own
      // range (unlike a property signature) — the separator-stripping retry
      // is what this case is pinning.
      name: "trailing tag on an object literal key reports",
      code: `export const x = {
  buildQueries: () => 1, // ${TAG} FR:foo/bar
  other: 2,
};`,
      errors: [trailing(2)],
    },
    {
      name: "trailing tag on a class field reports",
      code: `export class C {
  x = 1; // ${TAG} FR:foo/bar
  y = 2;
}`,
      errors: [trailing(2)],
    },
    {
      name: "trailing tag on an enum value reports",
      code: `export enum E {
  A = 1, // ${TAG} FR:foo/bar
  B = 2,
}`,
      errors: [trailing(2)],
    },
    {
      name: "trailing tag on a JSX attribute reports",
      code: `export function C() {
  return (
    <div
      id="x" // ${TAG} FR:foo/bar
    />
  );
}`,
      errors: [trailing(4)],
    },
    {
      // The array element itself can be any expression type — this is the
      // structural `isListEntry` path, not a node-type-suffix match.
      name: "trailing tag on an array list entry reports",
      code: `export const arr = [
  'a', // ${TAG} FR:foo/bar
  'b',
];`,
      errors: [trailing(2)],
    },
    {
      // The `case` label itself is a documented gap (see the valid case
      // above), but its consequent — an ordinary statement — is not.
      name: "trailing tag on a `case` arm’s consequent statement reports",
      code: `export function f(x) {
  switch (x) {
    case 1:
      return 1; // ${TAG} FR:foo/bar
  }
}`,
      errors: [trailing(4)],
    },
    {
      name: "header above an import",
      code: `/**
 * ${TAG} FR:foo/bar
 */
import x from 'y';
export default x;`,
      errors: [at(2)],
    },
    {
      name: "header above an `export *` barrel",
      code: `/**
 * ${TAG} FR:foo/bar
 */
export * from './x';`,
      errors: [at(2)],
    },
    {
      name: "header above a specifier-only re-export barrel",
      code: `/**
 * ${TAG} FR:foo/bar
 */
export { a } from './a';`,
      errors: [at(2)],
    },
    {
      name: "header above a NON-exported first declaration is a header, not its doc",
      code: `/**
 * ${TAG} FR:foo/bar
 */
const v = 1;
export default v;`,
      errors: [at(2)],
    },
    {
      name: "every tag line in a multi-tag header reports individually",
      code: `/**
 * Prose.
 * ${TAG} FR:foo/one
 * ${TAG} FR:foo/two
 * ${TAG} NFR:foo/three
 */
import x from 'y';
export default x;`,
      errors: [at(3), at(4), at(5)],
    },
    {
      name: "an earlier block still reports when a later one documents the export",
      code: `/**
 * ${TAG} FR:foo/bar
 */

/**
 * Doc for the export.
 * ${TAG} FR:foo/ok
 */
export function f() {}`,
      errors: [at(2)],
    },
    {
      name: "a blank line between the block and the export breaks the doc-comment bond",
      code: `/**
 * ${TAG} FR:foo/bar
 */

export const A = 1;`,
      errors: [at(2)],
    },
    {
      name: "a detached header-shaped block BELOW the imports documents nothing either",
      code: `import x from './x';

/**
 * Module header.
 * ${TAG} FR:foo/detached
 */

export function f() {
  return x;
}`,
      errors: [at(5)],
    },
    {
      name: "a trailing block after the last statement documents nothing",
      code: `export const A = 1;

/**
 * ${TAG} FR:foo/trailing
 */`,
      errors: [at(4)],
    },
    {
      name: "a detached block inside a function body documents nothing",
      code: `export function f() {
  /**
   * ${TAG} FR:foo/orphan
   */

  return 1;
}`,
      errors: [at(3)],
    },
  ],
});

describe("escape hatch", () => {
  // Rooted at the repo so a `files` glob matches the paths passed to `verify`.
  const linter = new Linter({ cwd: REPO_ROOT });
  const config = {
    files: ["**/*.ts"],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2022,
      sourceType: "module",
    },
    plugins: { local: { rules: { "no-file-level-req": rule } } },
    rules: { "local/no-file-level-req": "error" },
    linterOptions: { reportUnusedDisableDirectives: "error" },
  };
  const header = `/**
 * ${TAG} FR:foo/bar
 */
export * from './x';`;

  it("the file-wide disable suppresses a multi-line header block", () => {
    const messages = linter.verify(
      `/* eslint-disable local/no-file-level-req -- whole-file requirement */\n${header}`,
      config,
      "a.ts",
    );
    expect(messages).toEqual([]);
  });

  it("the file-wide disable also covers a detached block below the imports", () => {
    const messages = linter.verify(
      `/* eslint-disable local/no-file-level-req -- whole-file requirement */
import x from './x';

/**
 * ${TAG} FR:foo/bar
 */

export default x;`,
      config,
      "a.ts",
    );
    expect(messages).toEqual([]);
  });

  it("eslint-disable-next-line does NOT work, which is why the docs do not offer it", () => {
    const messages = linter.verify(
      `// eslint-disable-next-line local/no-file-level-req -- whole-file requirement\n${header}`,
      config,
      "a.ts",
    );
    // Reports land on the tag's own line, never the line after the directive.
    expect(messages.map((m) => m.message)).toEqual([
      expect.stringContaining("Unused eslint-disable directive"),
      expect.stringContaining(`Move \`${TAG} FR:foo/bar\``),
    ]);
  });
});
