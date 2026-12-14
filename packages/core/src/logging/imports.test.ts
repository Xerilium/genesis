import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const loggingRoot = dirname(fileURLToPath(import.meta.url));

/** Every non-test TypeScript source file under `src/logging/`, recursively. */
function loggingSources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory())
      return entry === "test" ? [] : loggingSources(full);
    if (!/\.tsx?$/.test(entry) || /\.test\.tsx?$/.test(entry)) return [];
    return [full];
  });
}

/** Matches an import from a barrel (`'../errors'`, `'../config/index.js'`) of another area. */
const AREA_BARREL = /from\s+'\.\.\/(?!context\/)[a-z-]+(\/index(\.[jt]s)?)?'/;

describe("logging module graph", () => {
  // Logging reaches other areas through the Context, never through an import,
  // so no import cycle can form between areas.
  // @req FR:logging/context.no-area-imports
  it("imports no other runtime area, only the Context", () => {
    const offenders = loggingSources(loggingRoot).filter((file) =>
      AREA_BARREL.test(readFileSync(file, "utf8")),
    );

    expect(offenders).toEqual([]);
  });

  // Guards the guard: a scan that finds no files would pass vacuously.
  // @req FR:logging/context.no-area-imports
  it("scans the logging sources it claims to scan", () => {
    const scanned = loggingSources(loggingRoot);

    expect(scanned.some((file) => file.endsWith("logger.ts"))).toBe(true);
    expect(scanned.some((file) => file.endsWith("dangerously.ts"))).toBe(true);
    expect(scanned.some((file) => file.endsWith("session.ts"))).toBe(true);
    expect(scanned.some((file) => file.endsWith("providers/console.ts"))).toBe(
      true,
    );
    expect(scanned.some((file) => file.includes(".test."))).toBe(false);
  });

  // @req FR:logging/context.no-area-imports
  it("flags an import of another area barrel", () => {
    expect(AREA_BARREL.test("import { X } from '../errors/index.js';")).toBe(
      true,
    );
    expect(AREA_BARREL.test("import { X } from '../context/context.js';")).toBe(
      false,
    );
  });
});
