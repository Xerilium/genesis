import path from "node:path";
import { fileURLToPath } from "node:url";
import { ESLint } from "eslint";
import { beforeAll, describe, expect, it } from "vitest";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const eslint = new ESLint({ cwd: ROOT });

// Severity the repo's real lint config gives `no-console` for `file`: 2 = error, 0 = off.
async function consoleSeverity(file: string): Promise<number | undefined> {
  const config = await eslint.calculateConfigForFile(path.join(ROOT, file));
  const setting = config?.rules?.["no-console"] as
    | unknown[]
    | number
    | undefined;
  return Array.isArray(setting) ? (setting[0] as number) : setting;
}

describe("no-console lint rule", () => {
  // The first calculateConfigForFile call loads the whole repo ESLint config, which can
  // pass the default 5 s test timeout on a cold cache; pay that once here instead.
  beforeAll(
    () =>
      eslint.calculateConfigForFile(
        path.join(ROOT, "packages/core/src/probe.ts"),
      ),
    60_000,
  );

  // @req FR:runtime-conventions/tooling.consoleguard
  // @req FR:runtime-conventions/lint.console
  it("is an error in shipped TypeScript and TSX source of packages", async () => {
    for (const file of [
      "packages/core/src/probe.ts",
      "packages/core/src/probe.tsx",
    ]) {
      expect(await consoleSeverity(file), file).toBe(2);
    }
  });

  // @req FR:runtime-conventions/lint.console.exclusions
  it("is off for test files, scripts, and the console provider", async () => {
    for (const file of [
      "packages/core/src/probe.test.ts",
      "packages/core/src/probe.test.tsx",
      "packages/core/src/test/probe.ts",
      "scripts/probe.ts",
      "packages/core/scripts/build.ts",
      "packages/core/src/logging/providers/console.ts",
    ]) {
      expect(await consoleSeverity(file), file).toBe(0);
    }
  });
});
