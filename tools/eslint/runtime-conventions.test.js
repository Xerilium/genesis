import path from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";
import runtimeConventions from "./runtime-conventions.js";

const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);
const SHIPPED_FILE = path.join(REPO_ROOT, "packages/core/src/example.ts");

// Linting through the repository's own config proves the rules are wired and scoped.
const eslint = new ESLint({ cwd: REPO_ROOT });

// The `no-restricted-syntax` findings that the repo config reports for `code` at `file`.
async function findings(code, file = SHIPPED_FILE) {
  const [result] = await eslint.lintText(code, { filePath: file });
  return result.messages
    .filter((m) => m.ruleId === "no-restricted-syntax")
    .map((m) => m.message);
}

describe("runtime pattern lint rules", () => {
  // @req FR:runtime-conventions/lint.state.binding
  it.each([
    ["let", "let count = 0;\nexport class A { get() { return count; } }"],
    ["var", "var count = 0;\nexport class A { get() { return count; } }"],
    ["exported let", "export let count = 0;"],
  ])("reports a module-level %s", async (_name, code) => {
    expect((await findings(code)).join(" ")).toMatch(/Module state/);
  });

  // @req FR:runtime-conventions/lint.state.binding
  it("accepts a `let` inside a function", async () => {
    expect(
      await findings(
        "export class A { run() { let n = 0; n += 1; return n; } }",
      ),
    ).toEqual([]);
  });

  // @req FR:runtime-conventions/lint.state.collection
  it.each(["Map", "Set", "WeakMap", "WeakSet"])(
    "reports a module-level %s",
    async (name) => {
      expect(
        await findings(`const cache = new ${name}();\nexport class A {}`),
      ).not.toEqual([]);
      expect(await findings(`export const cache = new ${name}();`)).not.toEqual(
        [],
      );
    },
  );

  // @req FR:runtime-conventions/lint.state.collection
  it("accepts a Map owned by an instance", async () => {
    expect(
      await findings(
        "export class A { readonly #cache = new Map<string, string>(); }",
      ),
    ).toEqual([]);
  });

  // @req FR:runtime-conventions/lint.state.literal
  // @req FR:runtime-conventions/lint.state.collection
  it.each([
    "const items = [] as string[];\nexport class A {}",
    "export const registry = {} satisfies Record<string, string>;",
    "const cache = new globalThis.Map<string, string>();\nexport class A {}",
    "const cache = new Set<string>() as Set<string>;\nexport class A {}",
  ])("reports state behind a type assertion or a global: %s", async (code) => {
    expect(await findings(code)).not.toEqual([]);
  });

  // @req FR:runtime-conventions/lint.loose.list
  it.each([
    "function load() {}\nexport { load };",
    "const load = () => 1;\nexport { load as run };",
    "export {};",
  ])("reports an export list: %s", async (code) => {
    expect(await findings(code)).not.toEqual([]);
  });

  // @req FR:runtime-conventions/lint.loose.list
  it("accepts a re-export from another module", async () => {
    expect(await findings("export { Genesis } from './genesis.js';")).toEqual(
      [],
    );
  });

  // @req FR:runtime-conventions/lint.state.literal
  it.each([
    ["array", "const items = [];\nexport class A {}"],
    ["exported array", "export const items = [];"],
    ["object", "const registry = {};\nexport class A {}"],
    ["exported object", "export const registry = {};"],
  ])("reports a module-level empty %s", async (_name, code) => {
    expect(await findings(code)).not.toEqual([]);
  });

  // @req FR:runtime-conventions/lint.state.literal
  it("accepts a constant with content", async () => {
    expect(
      await findings("export const LEVELS = ['debug', 'info'] as const;"),
    ).toEqual([]);
  });

  // @req FR:runtime-conventions/lint.reset
  it.each([
    "export function _resetLoggingForTests() {}",
    "export const __resetRegistryForTests = 1;",
    "const a = 1;\nexport { a as _resetA };",
    "export class A { static _resetForTests() {} }",
    "export class A { static _resetValue = 1; }",
  ])("reports a reset export: %s", async (code) => {
    expect(await findings(code)).not.toEqual([]);
  });

  // @req FR:runtime-conventions/lint.loose
  it.each([
    "export function load() {}",
    "export default function load() {}",
    "export const load = () => 1;",
    "export const load = function () {};",
    "export default () => 1;",
    "export default function () {}",
  ])("reports an exported loose function: %s", async (code) => {
    expect(await findings(code)).not.toEqual([]);
  });

  // @req FR:runtime-conventions/lint.loose.namespace
  it("accepts an exported namespace object, a class, and a static class", async () => {
    const code = [
      "export const Format = { number(value: number) { return String(value); } };",
      "export class Url { static same(a: string, b: string) { return a === b; } }",
      "export class Service { constructor(readonly name: string) {} }",
    ].join("\n");
    expect(await findings(code)).toEqual([]);
  });

  // @req FR:runtime-conventions/lint.scope.tests
  it.each([
    "packages/core/src/example.test.ts",
    "packages/core/src/test/helper.ts",
    "packages/core/scripts/build.ts",
  ])("does not apply to %s", async (file) => {
    const code = "let count = 0;\nexport function helper() { return count; }";
    expect(await findings(code, path.join(REPO_ROOT, file))).toEqual([]);
  });

  // @req FR:runtime-conventions/lint.scope
  it("applies at any depth of a package source folder", async () => {
    const file = path.join(REPO_ROOT, "packages/core/src/area/deep/example.ts");
    expect(await findings("export function load() {}", file)).not.toEqual([]);
  });

  // @req FR:runtime-conventions/lint.guard
  // @req FR:runtime-conventions/lint.@config
  it("fails when the repository config stops applying the rules to shipped source", async () => {
    const config = await eslint.calculateConfigForFile(SHIPPED_FILE);
    expect(config.rules["no-restricted-syntax"][0]).toBe(2);
    expect(config.rules["no-restricted-syntax"].length).toBe(
      runtimeConventions.length + 1,
    );
  });
});
