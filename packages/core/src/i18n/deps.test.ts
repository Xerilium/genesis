import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const DIR = path.dirname(new URL(import.meta.url).pathname);
const ALLOWED = new Set(["i18next", "react-i18next"]);

function importedModules(source: string): string[] {
  return [...source.matchAll(/(?:from|import)\s+"([^"]+)"/g)].map((m) => m[1]!);
}

describe("i18n imports", () => {
  // @req NFR:i18n/i18n.deps
  it("import only i18next, react-i18next, node builtins, and the Context modules", () => {
    const files = (fs.readdirSync(DIR, { recursive: true }) as string[]).filter(
      (f) =>
        f.endsWith(".ts") && !f.endsWith(".test.ts") && !f.startsWith("test"),
    );
    expect(files.length).toBeGreaterThan(0);
    for (const file of files) {
      const source = fs.readFileSync(path.join(DIR, file), "utf8");
      for (const module of importedModules(source)) {
        const allowed =
          module.startsWith("./") ||
          module.startsWith("../context/") ||
          module.startsWith("../../context/") ||
          module.startsWith("node:") ||
          ALLOWED.has(module);
        expect(allowed, `${file} imports ${module}`).toBe(true);
      }
    }
  });
});
