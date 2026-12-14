import { describe, expect, it } from "vitest";
import { RegistryValidator } from "./validate.js";

const { findIssues, extractSourceCodes } = RegistryValidator;
import type { ErrorMetadata } from "./parse-entry.js";

function meta(code: string, source?: string): ErrorMetadata {
  return {
    code,
    message: `${code} happened.`,
    severity: "major",
    category: "X",
    ...(source !== undefined && { source }),
  };
}

describe("findIssues", () => {
  /** @req FR:error-registry/validate.coverage */
  it("flags a source-referenced code that has no registry entry", () => {
    const issues = findIssues({
      entries: [meta("Known", "feature:widgets")],
      sourceCodes: new Set(["Known", "Unknown"]),
    });
    expect(issues).toContainEqual({
      rule: "coverage",
      code: "Unknown",
      message: expect.stringMatching(/no registry entry/i),
    });
  });

  /** @req FR:error-registry/validate.coverage */
  it("does not flag coverage when every source code has a registry entry", () => {
    const issues = findIssues({
      entries: [meta("Known", "feature:widgets")],
      sourceCodes: new Set(["Known"]),
    });
    expect(issues.filter((i) => i.rule === "coverage")).toEqual([]);
  });

  /**
   * @req FR:error-registry/validate.orphans
   * @req FR:error-registry/validate.orphans.owned
   */
  it("flags an owned entry (source: feature:*) with no source reference", () => {
    const issues = findIssues({
      entries: [meta("Orphan", "feature:widgets")],
      sourceCodes: new Set(),
    });
    expect(issues).toContainEqual({
      rule: "orphan",
      code: "Orphan",
      message: expect.stringMatching(/not referenced/i),
    });
  });

  /**
   * @req FR:error-registry/validate.orphans
   * @req FR:error-registry/validate.orphans.owned
   */
  it("flags an entry with unset source (defaulted internal) with no source reference", () => {
    const issues = findIssues({
      entries: [meta("Orphan")],
      sourceCodes: new Set(),
    });
    expect(issues.some((i) => i.rule === "orphan" && i.code === "Orphan")).toBe(
      true,
    );
  });

  /**
   * @req FR:error-registry/validate.orphans
   * @req FR:error-registry/validate.orphans.owned
   */
  it("does NOT flag an external entry (source not feature:*) with no source reference", () => {
    const issues = findIssues({
      entries: [meta("ExternalThing", "upstream")],
      sourceCodes: new Set(),
    });
    expect(issues.filter((i) => i.rule === "orphan")).toEqual([]);
  });

  /** @req FR:error-registry/validate.orphans */
  it("does not flag an owned entry that is referenced in source", () => {
    const issues = findIssues({
      entries: [meta("Used", "feature:widgets")],
      sourceCodes: new Set(["Used"]),
    });
    expect(issues.filter((i) => i.rule === "orphan")).toEqual([]);
  });

  /** @req FR:error-registry/validate.output */
  it("returns an empty array when everything is in order", () => {
    expect(
      findIssues({
        entries: [meta("Used", "feature:widgets")],
        sourceCodes: new Set(["Used"]),
      }),
    ).toEqual([]);
  });
});

describe("extractSourceCodes", () => {
  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it('extracts codes from `AppError.create("X", ...)` factory form (canonical)', () => {
    const codes = extractSourceCodes(
      `throw AppError.create('WidgetOffline', { exception: e });`,
    );
    expect(codes.has("WidgetOffline")).toBe(true);
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it('extracts codes from `AppError.create(errors, "X", ...)` with the registry argument', () => {
    const codes = extractSourceCodes(
      `throw AppError.create(errors, 'WidgetOffline');`,
    );
    expect(codes.has("WidgetOffline")).toBe(true);
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it('extracts codes from the registry factory `errors.create("X", ...)`', () => {
    const codes = extractSourceCodes(
      `a = errors.create('WidgetOffline'); b = registry.create('WidgetFailed', { status: 1 });`,
    );
    expect(codes).toEqual(new Set(["WidgetOffline", "WidgetFailed"]));
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it("extracts codes from an `errors()` accessor call", () => {
    const codes = extractSourceCodes(
      `return this.#errors().create('WidgetOffline');`,
    );
    expect(codes.has("WidgetOffline")).toBe(true);
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it("extracts codes from a registry read straight off the Context", () => {
    const codes = extractSourceCodes(
      `context.get(ErrorSlots.registry).create('WidgetOffline');`,
    );
    expect(codes.has("WidgetOffline")).toBe(true);
  });

  /** @req FR:error-registry/validate.input */
  it('does not read `Logger.create("Source")` as a code', () => {
    expect(
      extractSourceCodes(`const log = Logger.create('AppError');`).size,
    ).toBe(0);
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it('extracts codes from `new AppError(errors, "X")` with the registry argument', () => {
    const codes = extractSourceCodes(
      `throw new AppError(errors, 'WidgetOffline');`,
    );
    expect(codes.has("WidgetOffline")).toBe(true);
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it('extracts codes from `AppError.create<C>("X", ...)` with explicit generic', () => {
    const codes = extractSourceCodes(
      `return AppError.create<SimpleErrorCode>('UnhandledError');`,
    );
    expect(codes.has("UnhandledError")).toBe(true);
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it('extracts codes from `new AppError("X", ...)` positional form', () => {
    const codes = extractSourceCodes(
      `throw new AppError('WidgetExpired', 'msg', { source: 'x' });`,
    );
    expect(codes.has("WidgetExpired")).toBe(true);
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it("extracts codes from `ErrorCodes.X` references", () => {
    const codes = extractSourceCodes(`const c = ErrorCodes.QueryFailed;`);
    expect(codes.has("QueryFailed")).toBe(true);
  });

  /** @req FR:error-registry/validate.input */
  it("returns an empty set for source with no error code references", () => {
    expect(extractSourceCodes(`const x = 1;`).size).toBe(0);
  });

  /** @req FR:error-registry/validate.input */
  it("deduplicates repeated code references", () => {
    const codes = extractSourceCodes(
      `new AppError('X', '...'); const c = ErrorCodes.X;`,
    );
    expect(codes.size).toBe(1);
    expect(codes.has("X")).toBe(true);
  });

  /** @req FR:error-registry/validate.input */
  it("handles double-quoted string literals", () => {
    const codes = extractSourceCodes(`new AppError("Quoted", "msg");`);
    expect(codes.has("Quoted")).toBe(true);
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it("extracts codes from `*ErrorCodes.X` accessors (e.g., future per-feature constants)", () => {
    const codes = extractSourceCodes(
      `const a = FeatureXErrorCodes.SomeCode;\nconst b = MyErrorCodes.OtherCode;`,
    );
    expect(codes.has("SomeCode")).toBe(true);
    expect(codes.has("OtherCode")).toBe(true);
  });

  /**
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  it('extracts codes from an `*ErrorCodes = { Key: "Key" }` declaration', () => {
    const codes = extractSourceCodes(
      `export const FeatureXErrorCodes = {\n  AlphaError: "AlphaError",\n  BetaError: "BetaError",\n} as const;`,
    );
    expect(codes.has("AlphaError")).toBe(true);
    expect(codes.has("BetaError")).toBe(true);
  });

  /** @req FR:error-registry/validate.input */
  it("ignores a key-equals-value object whose constant is not named `*ErrorCodes`", () => {
    const codes = extractSourceCodes(
      `const Labels = {\n  OperatorName: 'OperatorName',\n};`,
    );
    expect(codes.size).toBe(0);
  });

  /** @req FR:error-registry/validate.input */
  it("ignores a key-equals-value line that sits in no constant declaration", () => {
    const codes = extractSourceCodes(`  OperatorName: 'OperatorName',`);
    expect(codes.size).toBe(0);
  });

  /** @req FR:error-registry/validate.input */
  it("does not match object literals where key and value differ", () => {
    const codes = extractSourceCodes(`const obj = { SomeKey: "OtherValue" };`);
    expect(codes.size).toBe(0);
  });

  /** @req FR:error-registry/validate.input */
  it("does not match a declaration line where key and value differ", () => {
    const codes = extractSourceCodes(
      `const FeatureErrorCodes = {\n  SomeKey: "OtherValue",\n};`,
    );
    expect(codes.size).toBe(0);
  });
});
