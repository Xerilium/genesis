import { describe, expect, it } from "vitest";
import { CatalogGenerator } from "./generate-catalog.js";

const generateCatalog = CatalogGenerator.generate;
import type { ErrorEntry } from "./parse-entry.js";

function entry(
  code: string,
  message: string,
  extra: Partial<ErrorEntry["metadata"]> = {},
  content: Partial<ErrorEntry["content"]> = {},
): ErrorEntry {
  return {
    metadata: {
      code,
      message,
      severity: "major",
      category: "Test",
      ...extra,
    },
    content: {
      description: `Description for ${code}.`,
      mitigation: `Mitigation for ${code}.`,
      ...content,
    },
  };
}

describe("generateCatalog", () => {
  /**
   * @req FR:error-registry/catalog.@json
   * @req FR:error-registry/catalog.shape
   */
  it("emits a stable JSON shape with package, version, and entries", () => {
    const out = JSON.parse(generateCatalog("Core", [entry("Alpha", "a")]));
    expect(out.package).toBe("Core");
    expect(out.version).toBe(1);
    expect(out.entries).toHaveLength(1);
  });

  /**
   * @req FR:error-registry/catalog.shape.entry
   * @req FR:error-registry/catalog.shape.optional
   */
  it("includes every public field per entry", () => {
    const out = JSON.parse(
      generateCatalog("Core", [
        entry(
          "WithEverything",
          "msg",
          { source: "feature:x", since: "1.2.0", related: ["Other"] },
          { description: "desc", mitigation: "mit" },
        ),
      ]),
    );
    expect(out.entries[0]).toEqual({
      code: "WithEverything",
      message: "msg",
      severity: "major",
      category: "Test",
      description: "desc",
      mitigation: "mit",
      source: "feature:x",
      since: "1.2.0",
      related: ["Other"],
    });
  });

  /** @req FR:error-registry/catalog.shape.optional */
  it("omits optional fields when absent", () => {
    const out = JSON.parse(generateCatalog("Core", [entry("Bare", "m")]));
    const e = out.entries[0];
    expect("source" in e).toBe(false);
    expect("since" in e).toBe(false);
    expect("related" in e).toBe(false);
  });

  /** @req FR:error-registry/build.internal-notes */
  it("never emits internalNotes (engineering-only content)", () => {
    const out = generateCatalog("Core", [
      entry(
        "Sensitive",
        "m",
        {},
        { internalNotes: "secret diagnostic context" },
      ),
    ]);
    expect(out).not.toContain("internalNotes");
    expect(out).not.toContain("secret diagnostic context");
  });

  /** @req FR:error-registry/catalog.shape.sorted */
  it("sorts entries alphabetically by code for deterministic output", () => {
    const out = JSON.parse(
      generateCatalog("Core", [
        entry("Charlie", "c"),
        entry("Alpha", "a"),
        entry("Bravo", "b"),
      ]),
    );
    expect(out.entries.map((e: { code: string }) => e.code)).toEqual([
      "Alpha",
      "Bravo",
      "Charlie",
    ]);
  });
});
