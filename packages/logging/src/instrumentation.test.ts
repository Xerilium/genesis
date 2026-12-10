import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Guard: the package's own call sites meet the instrumentation standard.
 * Consumers can point `SCAN_ROOTS` at their own sources to hold them to it.
 *
 * Scans source text because the standard is about how call sites are written.
 * It is a smoke guard: it matches single-quoted literals only.
 */

const SRC_ROOT = dirname(fileURLToPath(import.meta.url));
const SCAN_ROOTS = [SRC_ROOT];

/** `Logger.create('Name')` with a string literal. */
const CREATE_LITERAL = /Logger\.create\(\s*'([^']+)'\s*\)/g;
/** `.trace('X'`, `.start('X'`, `.debug('X'`, `.warn('X'`, `.error('X'`. */
const ACTION_LITERAL = /\.(?:trace|start|debug|warn|error)\(\s*'([^']+)'/g;
/** PascalCase, optionally dotted. Each segment starts uppercase. */
const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*(?:\.[A-Z][A-Za-z0-9]*)*$/;

function sourceFiles(dir: string, acc: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) {
      if (entry === "node_modules" || entry === "dist") continue;
      sourceFiles(full, acc);
    } else if (/\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry)) {
      acc.push(full);
    }
  }
  return acc;
}

/** Strip comments so an action name in prose is not read as a call site. */
function code(file: string): string {
  return readFileSync(file, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/\/\/[^\n]*/g, "");
}

function allSources(): Array<{ rel: string; src: string }> {
  return SCAN_ROOTS.flatMap((root) =>
    sourceFiles(root).map((file) => ({
      rel: relative(root, file),
      src: code(file),
    })),
  );
}

function matchAll(src: string, pattern: RegExp): string[] {
  return [...src.matchAll(new RegExp(pattern.source, pattern.flags))].map(
    (m) => m[1]!,
  );
}

describe("instrumentation standard", () => {
  // @req FR:logging/instrument.source
  it("every Logger source is PascalCase", () => {
    const offenders: string[] = [];
    for (const { rel, src } of allSources()) {
      for (const name of matchAll(src, CREATE_LITERAL)) {
        if (!PASCAL_CASE.test(name))
          offenders.push(`${rel}: Logger.create('${name}')`);
      }
    }
    expect(offenders).toEqual([]);
  });

  // @req FR:logging/instrument.action
  it("every action name is PascalCase", () => {
    const offenders: string[] = [];
    for (const { rel, src } of allSources()) {
      for (const action of matchAll(src, ACTION_LITERAL)) {
        if (!PASCAL_CASE.test(action)) offenders.push(`${rel}: '${action}'`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it("scans the package sources", () => {
    const files = allSources().map((s) => s.rel);
    expect(files).toContain("logger.ts");
    expect(files).toContain("session.ts");
  });
});
