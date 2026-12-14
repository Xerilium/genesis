import { describe, expect, it } from "vitest";
import { CodesGenerator } from "./generate-codes.js";

const { extractPlaceholders, generate: generateCodes } = CodesGenerator;
import type { ErrorEntry, ErrorMetadata } from "./parse-entry.js";

function entry(
  metadata: ErrorMetadata,
  mitigation = `Mitigation for ${metadata.code}.`,
): ErrorEntry {
  return {
    metadata,
    content: { description: `Description for ${metadata.code}.`, mitigation },
  };
}

const a = entry({
  code: "AlphaError",
  message: "A.",
  severity: "major",
  category: "X",
});
const b = entry({
  code: "BetaError",
  message: "B.",
  severity: "minor",
  category: "X",
});
const c = entry({
  code: "CharlieError",
  message: "C.",
  severity: "critical",
  category: "X",
});

const TEST_OPTS = {
  packageName: "Test",
  augmentModule: "@scope/runtime",
} as const;

describe("generateCodes", () => {
  /**
   * @req FR:error-registry/codes.@union-type
   * @req FR:error-registry/codes.input
   * @req FR:error-registry/$error-code
   */
  it("emits an exported <Package>ErrorCode union type", () => {
    const out = generateCodes([a, b], TEST_OPTS);
    expect(out).toMatch(/export type TestErrorCode\s*=/);
    expect(out).toContain(`'AlphaError'`);
    expect(out).toContain(`'BetaError'`);
  });

  /**
   * @req FR:error-registry/codes.@dictionary
   * @req FR:error-registry/codes.@dictionary.codes
   */
  it("emits an exported <Package>ErrorCodes const object", () => {
    const out = generateCodes([a, b], TEST_OPTS);
    expect(out).toMatch(/export const TestErrorCodes/);
    expect(out).toContain(`AlphaError: 'AlphaError'`);
    expect(out).toContain(`BetaError: 'BetaError'`);
  });

  /** @req FR:error-registry/codes.sort */
  it("sorts entries alphabetically by code regardless of input order", () => {
    const out = generateCodes([c, a, b], TEST_OPTS);
    const alphaIdx = out.indexOf("AlphaError:");
    const betaIdx = out.indexOf("BetaError:");
    const charlieIdx = out.indexOf("CharlieError:");
    expect(alphaIdx).toBeGreaterThan(0);
    expect(alphaIdx).toBeLessThan(betaIdx);
    expect(betaIdx).toBeLessThan(charlieIdx);
  });

  /** @req FR:error-registry/codes.@dictionary.codes */
  it("marks the ErrorCodes object as readonly (as const)", () => {
    const out = generateCodes([a], TEST_OPTS);
    expect(out).toMatch(/\}\s*as\s+const/);
  });

  /** @req FR:error-registry/codes.output */
  it("includes a GENERATED warning header so the file is not hand-edited", () => {
    const out = generateCodes([a], TEST_OPTS);
    expect(out).toMatch(/GENERATED/i);
    expect(out).toMatch(/do not edit/i);
  });

  /** @req FR:error-registry/codes.sort */
  it("is deterministic across runs with identical input", () => {
    const first = generateCodes([a, b], TEST_OPTS);
    const second = generateCodes([a, b], TEST_OPTS);
    expect(first).toBe(second);
  });

  /** @req FR:error-registry/codes.@union-type */
  it("handles an empty registry by emitting `never`", () => {
    const out = generateCodes([], TEST_OPTS);
    expect(out).toMatch(/export type TestErrorCode\s*=\s*never/);
    expect(out).toMatch(
      /export const TestErrorCodes\s*=\s*\{\s*\}\s*as\s+const/,
    );
  });

  /**
   * @req FR:error-registry/codes.@union-type.simple
   * @req FR:error-registry/codes.@union-type.formatted
   */
  it("emits SimpleErrorCode and FormattedErrorCode unions partitioned by placeholder presence", () => {
    const formatted = entry({
      code: "NeedsParams",
      message: "Failed for item {itemId}.",
      severity: "major",
      category: "X",
    });
    const out = generateCodes([a, formatted], TEST_OPTS);
    expect(out).toMatch(/export type TestSimpleErrorCode\s*=\s*'AlphaError'/);
    expect(out).toMatch(
      /export type TestFormattedErrorCode\s*=\s*'NeedsParams'/,
    );
  });

  /**
   * @req FR:error-registry/codes.@union-type.simple
   * @req FR:error-registry/codes.@union-type.formatted
   */
  it("emits `never` for SimpleErrorCode and FormattedErrorCode when their partitions are empty", () => {
    const out = generateCodes([], TEST_OPTS);
    expect(out).toMatch(/export type TestSimpleErrorCode\s*=\s*never/);
    expect(out).toMatch(/export type TestFormattedErrorCode\s*=\s*never/);
  });

  /** @req FR:error-registry/codes.@params */
  it("emits a typed params interface for each formatted code (one prop per placeholder)", () => {
    const formatted = entry({
      code: "NeedsParams",
      message: "Failed for item {itemId} with status {status}.",
      severity: "major",
      category: "X",
    });
    const out = generateCodes([formatted], TEST_OPTS);
    expect(out).toContain(`'NeedsParams':`);
    expect(out).toMatch(/itemId\s*:\s*string\s*\|\s*number/);
    expect(out).toMatch(/status\s*:\s*string\s*\|\s*number/);
  });

  /** @req FR:error-registry/codes.@dictionary.messages */
  it("emits a <Package>ErrorMessages catalog mapping code to its raw template string", () => {
    const formatted = entry({
      code: "NeedsParams",
      message: "Failed for item {itemId}.",
      severity: "major",
      category: "X",
    });
    const out = generateCodes([a, formatted], TEST_OPTS);
    expect(out).toMatch(/export const TestErrorMessages/);
    expect(out).toContain(`AlphaError: 'A.'`);
    expect(out).toContain(`NeedsParams: 'Failed for item {itemId}.'`);
  });

  /**
   * @req FR:error-registry/codes.@dictionary.messages
   * @req FR:error-registry/codes.escape
   */
  it("escapes single quotes and backslashes in message text for valid TS", () => {
    const tricky = entry({
      code: "TrickyError",
      message: "It's a problem with \\ backslashes.",
      severity: "major",
      category: "X",
    });
    const out = generateCodes([tricky], TEST_OPTS);
    expect(out).toContain("It\\'s a problem with \\\\ backslashes.");
  });

  /**
   * @req FR:error-registry/codes.@dictionary.messages
   * @req FR:error-registry/codes.escape
   */
  it("escapes newline and line/paragraph separators as defense in depth", () => {
    const naughty = entry({
      code: "NaughtyError",
      message:
        "a" +
        String.fromCharCode(0x0a) +
        "b" +
        String.fromCharCode(0x0d) +
        "c" +
        String.fromCharCode(0x2028) +
        "d" +
        String.fromCharCode(0x2029) +
        "e",
      severity: "major",
      category: "X",
    });
    const out = generateCodes([naughty], TEST_OPTS);
    expect(out).toContain("a\\nb\\rc\\u2028d\\u2029e");
  });

  /**
   * @req FR:error-registry/codes.@dictionary.mitigations
   */
  it("emits a <Package>ErrorMitigations catalog mapping code to its raw mitigation body", () => {
    const withMitigation = entry(
      {
        code: "HasMitigation",
        message: "Failed.",
        severity: "major",
        category: "X",
      },
      "1. Do this.\n2. Then that.",
    );
    const out = generateCodes([withMitigation], TEST_OPTS);
    expect(out).toMatch(/export const TestErrorMitigations/);
    expect(out).toContain("HasMitigation: '1. Do this.\\n2. Then that.'");
  });

  /**
   * @req FR:error-registry/codes.@dictionary.mitigations
   * @req FR:error-registry/codes.escape
   */
  it("escapes single quotes, backslashes, and newlines in mitigation text for valid TS", () => {
    const tricky = entry(
      {
        code: "TrickyError",
        message: "Failed.",
        severity: "major",
        category: "X",
      },
      "It's a \\ multi-line\nmitigation.",
    );
    const out = generateCodes([tricky], TEST_OPTS);
    expect(out).toContain("It\\'s a \\\\ multi-line\\nmitigation.");
  });

  /** @req FR:error-registry/codes.@dictionary.mitigations */
  it("emits an empty object for ErrorMitigations when the registry is empty", () => {
    const out = generateCodes([], TEST_OPTS);
    expect(out).toMatch(
      /export const TestErrorMitigations\s*:\s*Record<TestErrorCode,\s*string>\s*=\s*\{\s*\}/,
    );
  });

  /** @req FR:error-registry/codes.@default-export */
  it("emits a default export with a messages map for runtime registration", () => {
    const out = generateCodes([a, b], TEST_OPTS);
    expect(out).toMatch(/export default\s*\{\s*messages,\s*mitigations\s*\}/);
  });

  /** @req FR:error-registry/codes.@default-export */
  it("emits a default export whose mitigations map is the ErrorMitigations catalog", () => {
    const out = generateCodes([a], TEST_OPTS);
    expect(out).toMatch(
      /const mitigations: Record<string, string> = TestErrorMitigations;/,
    );
  });

  /** @req FR:error-registry/codes.@interface */
  it("emits a TS module-augmentation block extending RegisteredErrorCodes", () => {
    const out = generateCodes([a, b], TEST_OPTS);
    expect(out).toMatch(/declare module '@scope\/runtime'/);
    expect(out).toMatch(/interface RegisteredErrorCodes/);
    // Simple codes augment with `never` (no params); formatted codes augment
    // with their typed params shape.
    expect(out).toMatch(/AlphaError:\s*never/);
    expect(out).toMatch(/BetaError:\s*never/);
  });

  /** @req FR:error-registry/codes.@interface */
  it("augments RegisteredErrorCodes with a typed params shape for formatted codes", () => {
    const formatted = entry({
      code: "NeedsParams",
      message: "Failed for {itemId}.",
      severity: "major",
      category: "X",
    });
    const out = generateCodes([formatted], TEST_OPTS);
    expect(out).toMatch(
      /NeedsParams:\s*\{\s*itemId:\s*string\s*\|\s*number\s*\}/,
    );
  });

  /** @req FR:error-registry/codes.@interface */
  it("omits the augmentation block when the registry is empty", () => {
    const out = generateCodes([], TEST_OPTS);
    expect(out).not.toMatch(/declare module '@scope\/runtime'/);
  });

  it("rejects a non-PascalCase package name", () => {
    expect(() =>
      generateCodes([a], { ...TEST_OPTS, packageName: "lowercase" }),
    ).toThrow(/PascalCase/);
    expect(() =>
      generateCodes([a], { ...TEST_OPTS, packageName: "has-hyphen" }),
    ).toThrow(/PascalCase/);
  });

  it("extractPlaceholders dedupes repeated placeholder names in document order", () => {
    expect(
      extractPlaceholders("Hello {name}, again {name}, then {other}."),
    ).toEqual(["name", "other"]);
  });
});
