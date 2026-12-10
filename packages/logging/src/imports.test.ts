import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const srcRoot = dirname(fileURLToPath(import.meta.url));

/** Every non-test TypeScript source file under `src/`, recursively. */
function sources(dir: string): string[] {
  return readdirSync(dir).flatMap((entry) => {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) return sources(full);
    if (!/\.ts$/.test(entry) || /\.test\.ts$/.test(entry)) return [];
    return [full];
  });
}

describe("logging module graph", () => {
  // `session` imports `logger` for its fallback warning, and `logger` imports `session`.
  // `Logger` is a `const` near the end of `logger.ts`, so an eager `Logger.create` in
  // `session.ts` would crash the barrel import.
  // @req FR:logging/session.lazy
  it("keeps session Logger.create deferred, never at module scope", () => {
    const source = readFileSync(join(srcRoot, "session.ts"), "utf8");
    const EAGER_CREATE =
      /^(?:export\s+)?(?:const|let|var)\s+[\w$]+\s*(?::[^=]*)?=\s*Logger\.create\s*\(|^Logger\.create\s*\(/;
    const offenders = source
      .split("\n")
      .filter((line) => EAGER_CREATE.test(line));

    expect(offenders).toEqual([]);
    // Guards the guard: the file must still defer a `Logger.create`.
    expect(source).toMatch(/=>\s*\(?_logger \?\?= Logger\.create\(/);
  });

  // @req NFR:logging/no-dependencies
  it("imports only relative modules and node built-ins in shipped code", () => {
    const offenders: string[] = [];
    for (const file of sources(srcRoot)) {
      const text = readFileSync(file, "utf8");
      for (const m of text.matchAll(/(?:from|import)\s+'([^']+)'/g)) {
        const spec = m[1]!;
        if (!spec.startsWith(".") && !spec.startsWith("node:")) {
          offenders.push(`${relative(srcRoot, file)}: ${spec}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });

  // @req FR:logging/console.only
  it("calls console only under providers/", () => {
    const files = sources(srcRoot);
    const offenders = files
      .filter((file) => !relative(srcRoot, file).startsWith("providers"))
      .filter((file) =>
        /\bconsole\s*\.\s*(?:log|debug|info|warn|error|trace)\b/.test(
          stripComments(readFileSync(file, "utf8")),
        ),
      )
      .map((file) => relative(srcRoot, file));

    expect(offenders).toEqual([]);
    // Guards the guard: a provider must still call console.
    const provider = files.find((file) =>
      file.endsWith("providers/console.ts"),
    );
    expect(provider).toBeDefined();
    expect(
      /\bconsole\s*\.\s*(?:log|debug|info|warn|error|trace)\b/.test(
        readFileSync(provider!, "utf8"),
      ),
    ).toBe(true);
  });
});

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
}
