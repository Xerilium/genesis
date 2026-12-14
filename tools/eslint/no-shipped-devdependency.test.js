import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint, Linter, RuleTester } from "eslint";
import tsParser from "@typescript-eslint/parser";
import { describe, expect, it } from "vitest";
import rule from "./no-shipped-devdependency.js";

RuleTester.describe = describe;
RuleTester.it = it;

const ruleTester = new RuleTester({
  languageOptions: {
    parser: tsParser,
    ecmaVersion: 2022,
    sourceType: "module",
  },
});

// A throwaway workspace root holds the package.json the rule reads, so the
// cases cannot drift from a real package. `react` is a dependency, `peer-lib`
// a peer dependency, and `vitest` a devDependency only. `vite` is declared
// nowhere, which is why the type-only cases prove the exemption rather than an
// accident of what is declared.
const ROOT = fs.mkdtempSync(
  path.join(os.tmpdir(), "no-shipped-devdependency-"),
);
fs.mkdirSync(path.join(ROOT, "packages/demo"), { recursive: true });
fs.writeFileSync(
  path.join(ROOT, "packages/demo/package.json"),
  JSON.stringify({
    name: "@scope/demo",
    dependencies: { react: "1.0.0" },
    peerDependencies: { "peer-lib": "1.0.0" },
    devDependencies: { vitest: "1.0.0" },
  }),
);

const FILE = "/repo/packages/demo/src/foo.ts";
const options = [{ root: ROOT }];

ruleTester.run("no-shipped-devdependency", rule, {
  valid: [
    {
      name: "a package declared in the workspace dependencies",
      code: "import { useState } from 'react';",
      filename: FILE,
      options,
    },
    {
      name: "a package declared in the workspace peerDependencies",
      code: "import lib from 'peer-lib';",
      filename: FILE,
      options,
    },
    {
      name: "a subpath import resolves to its package name",
      code: "import x from 'react/jsx-runtime';",
      filename: FILE,
      options,
    },
    {
      name: "a relative import is never checked",
      code: "import { helper } from './helper';",
      filename: FILE,
      options,
    },
    {
      name: "a Node builtin (node: prefix) is never checked",
      code: "import fs from 'node:fs';",
      filename: FILE,
      options,
    },
    {
      name: "a type-only import is erased at compile time and never checked",
      code: "import type { Plugin } from 'vite';",
      filename: FILE,
      options,
    },
    {
      name: "a per-specifier type-only import is erased at compile time and never checked",
      code: "import { type Plugin } from 'vite';",
      filename: FILE,
      options,
    },
    {
      name: "a type-only re-export is erased at compile time and never checked",
      code: "export type { UserConfig } from 'vite';",
      filename: FILE,
      options,
    },
    {
      name: "a re-export from a declared dependency",
      code: "export { useState } from 'react';",
      filename: FILE,
      options,
    },
    {
      name: "a file outside a package src folder is never checked",
      code: "import { z } from 'zod';",
      filename: "/repo/packages/demo/scripts/build.ts",
      options,
    },
    {
      name: "a workspace's self-import of its own package name (Node self-reference) is never checked",
      code: "import { Genesis } from '@scope/demo/sub';",
      filename: FILE,
      options,
    },
  ],

  invalid: [
    {
      name: "a devDependency-only package fails",
      code: "import { vi } from 'vitest';",
      filename: FILE,
      options,
      errors: [{ messageId: "notDeclared" }],
    },
    {
      name: "a dynamic import of a devDependency-only package fails",
      code: "const mod = await import('vitest');",
      filename: FILE,
      options,
      errors: [{ messageId: "notDeclared" }],
    },
    {
      name: "re-exporting a devDependency-only package fails",
      code: "export * from 'vitest';",
      filename: FILE,
      options,
      errors: [{ messageId: "notDeclared" }],
    },
    {
      name: "an undeclared package fails",
      code: "import z from 'zod';",
      filename: FILE,
      options,
      errors: [{ messageId: "notDeclared" }],
    },
    {
      name: "a bare builtin NAME is checked (a same-named npm package would bundle)",
      code: "import { Buffer } from 'buffer';",
      filename: FILE,
      options,
      errors: [{ messageId: "notDeclared" }],
    },
    {
      name: "only the workspace's OWN package name is exempt — a sibling workspace package still fails",
      code: "import { x } from '@scope/tools';",
      filename: FILE,
      options,
      errors: [{ messageId: "notDeclared" }],
    },
  ],
});

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const RULE = "localDeps/no-shipped-devdependency";

// The severity (0 off, 1 warn, 2 error) the repository config gives the rule for a file.
async function severityFor(file) {
  const config = await new ESLint({ cwd: REPO_ROOT }).calculateConfigForFile(
    file,
  );
  return config?.rules?.[RULE]?.[0] ?? 0;
}

describe("dependency check", () => {
  const linter = new Linter({ cwd: "/repo" });
  const config = {
    files: ["**/*.ts"],
    languageOptions: {
      parser: tsParser,
      ecmaVersion: 2022,
      sourceType: "module",
    },
    plugins: { localDeps: { rules: { "no-shipped-devdependency": rule } } },
    rules: { "localDeps/no-shipped-devdependency": ["error", { root: ROOT }] },
  };
  const file = "packages/demo/src/foo.ts";

  // @req FR:runtime-conventions/lint.dependency
  it("reports an import of a package that is only a devDependency", () => {
    expect(
      linter.verify("import { test } from 'vitest';", config, file),
    ).toHaveLength(1);
    expect(
      linter.verify("import { useState } from 'react';", config, file),
    ).toEqual([]);
  });

  // @req FR:runtime-conventions/lint.dependency.types
  it("accepts a type-only import of a package that is not a dependency", () => {
    expect(
      linter.verify("import type { Plugin } from 'vite';", config, file),
    ).toEqual([]);
  });

  // @req FR:runtime-conventions/lint.dependency.builtin
  it("accepts an import with the node: prefix", () => {
    expect(linter.verify("import fs from 'node:fs';", config, file)).toEqual(
      [],
    );
  });
});

describe("repository ESLint configuration", () => {
  it.each([
    "packages/core/src/example.ts",
    "packages/core/src/deep/er/example.tsx",
  ])("fails %s, a shipped source file", async (file) => {
    expect(await severityFor(file)).toBe(2);
  });

  it.each([
    "packages/core/src/example.test.ts",
    "packages/core/src/example.test.tsx",
    "packages/core/src/test/helper.ts",
    "packages/core/vitest.config.ts",
    "packages/core/scripts/build.ts",
  ])("lets %s import a dev dependency", async (file) => {
    expect(await severityFor(file)).toBe(0);
  });
});
