import { describe, expect, it } from "vitest";
import { LocalesGenerator } from "./generate-locales.js";

import { CatalogKeys } from "./catalog-keys.js";
import type { ErrorEntry } from "./parse-entry.js";

const a: ErrorEntry = {
  metadata: {
    code: "AlphaError",
    message: "Alpha occurred.",
    severity: "major",
    category: "X",
  },
  content: {
    description: "Alpha description.",
    mitigation: "Do the alpha thing.",
  },
};
const b: ErrorEntry = {
  metadata: {
    code: "BetaError",
    message: "Beta occurred for {itemId}.",
    severity: "minor",
    category: "X",
  },
  content: {
    description: "Beta description.",
    mitigation: "1. Retry.\n2. Contact support with {ticketId}.",
  },
};

const generateLocales = LocalesGenerator.generate;

describe("generateLocales", () => {
  /**
   * @req FR:error-registry/loc.@json
   * @req FR:error-registry/loc.input
   */
  it("returns valid JSON", () => {
    const out = generateLocales([a, b]);
    expect(() => JSON.parse(out)).not.toThrow();
  });

  /** @req FR:error-registry/loc.shape */
  it("produces a flat object keyed by code with message values", () => {
    const out = JSON.parse(generateLocales([a, b]));
    expect(out.AlphaError).toBe("Alpha occurred.");
    expect(out.BetaError).toBe("Beta occurred for {itemId}.");
  });

  /**
   * @req FR:error-registry/loc.shape
   * @req FR:error-registry/loc.shape.placeholders
   */
  it("preserves {name} placeholders verbatim in the message value", () => {
    const out = JSON.parse(generateLocales([b]));
    expect(out.BetaError).toBe("Beta occurred for {itemId}.");
  });

  /**
   * @req FR:error-registry/loc.shape.mitigation
   * @req FR:error-registry/$mitigation-key
   */
  it("carries mitigation under a sibling `{code}_mitigation` key, not nested", () => {
    const out = JSON.parse(generateLocales([a, b]));
    expect(out[CatalogKeys.mitigation("AlphaError")]).toBe(
      "Do the alpha thing.",
    );
    expect(out.AlphaError).toBe("Alpha occurred.");
    // The code's own key stays a flat string — never becomes an object.
    expect(typeof out.AlphaError).toBe("string");
  });

  /** @req FR:error-registry/loc.shape.mitigation */
  it("preserves literal {like-this} markers in mitigation verbatim (never treated as placeholders)", () => {
    const out = JSON.parse(generateLocales([b]));
    expect(out[CatalogKeys.mitigation("BetaError")]).toBe(
      "1. Retry.\n2. Contact support with {ticketId}.",
    );
  });

  /**
   * @req FR:error-registry/loc.shape.description
   * @req FR:error-registry/$description-key
   */
  it("carries description under a sibling `{code}_description` key, not nested", () => {
    const out = JSON.parse(generateLocales([a, b]));
    expect(out[CatalogKeys.description("AlphaError")]).toBe(
      "Alpha description.",
    );
    expect(out.AlphaError).toBe("Alpha occurred.");
    // The code's own key stays a flat string — never becomes an object.
    expect(typeof out.AlphaError).toBe("string");
  });

  /** @req FR:error-registry/loc.shape.sorted */
  it("emits keys sorted alphabetically for stable diffs", () => {
    const out = generateLocales([b, a]);
    expect(out.indexOf('"AlphaError"')).toBeLessThan(
      out.indexOf('"BetaError"'),
    );
  });

  /** @req FR:error-registry/loc.regenerate */
  it("is deterministic across runs with identical input", () => {
    expect(generateLocales([a, b])).toBe(generateLocales([a, b]));
  });

  /** @req FR:error-registry/loc.@json */
  it("emits an empty object when the registry is empty", () => {
    expect(JSON.parse(generateLocales([]))).toEqual({});
  });
});
