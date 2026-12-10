import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { consoleProvider } from "./providers/console.js";
import type { LogError } from "./types.js";
import { Logger } from "./logger.js";
import { init, _resetLoggingForTests } from "./registry.js";
import type { LogRecord } from "./types.js";

const srcRoot = dirname(fileURLToPath(import.meta.url));
const repoRoot = join(srcRoot, "..", "..", "..");

function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return sources(full);
    return /\.ts$/.test(entry) && !/\.test\.ts$/.test(entry) ? [full] : [];
  });
}

describe("instrumentation standard file", () => {
  // @req FR:logging/instrument.@markdown
  // @req FR:logging/instrument.standard
  it("holds one rule for each instrumentation topic", () => {
    const text = readFileSync(
      join(repoRoot, ".xe", "standards", "logging.md"),
      "utf8",
    );
    for (const topic of [
      "Source",
      "Pass",
      "Action",
      "Behavior",
      "Operation",
      "End",
      "Retry",
      "Redirect",
      "Payload",
      "Providers",
    ]) {
      expect(text).toContain(`- **${topic}**:`);
    }
  });
});

describe("telemetry opt-out", () => {
  // @req FR:logging/level.opt-out.single-check
  it("tests for the None level only in level.ts", () => {
    const offenders = sources(srcRoot)
      .filter((file) => !file.endsWith("level.ts"))
      .filter((file) => /['"]None['"]/.test(readFileSync(file, "utf8")))
      .map((file) => relative(srcRoot, file));
    expect(offenders).toEqual([]);
  });
});

describe("package dependencies", () => {
  // @req NFR:logging/no-dependencies
  it("declares no runtime dependency", () => {
    const pkg = JSON.parse(
      readFileSync(join(srcRoot, "..", "package.json"), "utf8"),
    ) as Record<string, unknown>;
    expect(pkg.dependencies).toBeUndefined();
    expect(pkg.peerDependencies).toBeUndefined();
  });
});

describe("consoleProvider surface", () => {
  // @req FR:logging/console.@function
  // @req FR:logging/console.unredacted
  it("returns a provider that declares unredacted", () => {
    const provider = consoleProvider();
    expect(typeof provider.emit).toBe("function");
    expect(provider.unredacted).toBe(true);
  });
});

describe("LogError serialization", () => {
  // @req FR:logging/$log-error
  it("accepts any error with the LogError fields", () => {
    _resetLoggingForTests();
    const records: LogRecord[] = [];
    init({ providers: [{ emit: (r) => records.push(r) }] });
    const err: LogError = { code: "Plain", message: "Plain failure" };
    Logger.create("Shape").error("Check", err);
    expect(records[0]!.data!.error).toEqual({
      code: "Plain",
      message: "Plain failure",
      source: "Shape",
    });
  });
});
