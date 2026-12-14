import { describe, expect, it } from "vitest";
import { EntryParser } from "./parse-entry.js";

const { parseMetadata, parseContent, parseEntry, assertH1Matches } =
  EntryParser;

const validRaw = `---
code: SampleError
message: A sample failure occurred.
severity: major
category: Sample
source: feature:sample
---

# SampleError

This is a sample description.

## Mitigation

Try again.
`;

describe("parseMetadata", () => {
  /**
   * @req FR:error-registry/registry.frontmatter
   * @req FR:error-registry/registry.output
   * @req FR:error-registry/$error-metadata
   */
  it("parses valid frontmatter into ErrorMetadata", () => {
    const md = parseMetadata(validRaw, "SampleError.md");
    expect(md.code).toBe("SampleError");
    expect(md.message).toBe("A sample failure occurred.");
    expect(md.severity).toBe("major");
    expect(md.category).toBe("Sample");
    expect(md.source).toBe("feature:sample");
  });

  /** @req FR:error-registry/registry.filename */
  it("throws when code does not match filename", () => {
    expect(() => parseMetadata(validRaw, "WrongName.md")).toThrow(
      /filename.*code/i,
    );
  });

  /** @req FR:error-registry/registry.frontmatter */
  it("throws when required field is missing", () => {
    const raw = validRaw.replace("severity: major\n", "");
    expect(() => parseMetadata(raw, "SampleError.md")).toThrow(/severity/);
  });

  /** @req FR:error-registry/registry.frontmatter.severity */
  it("throws when severity is not in the allowed set", () => {
    const raw = validRaw.replace("severity: major", "severity: bogus");
    expect(() => parseMetadata(raw, "SampleError.md")).toThrow(/severity/);
  });

  /** @req FR:error-registry/registry.frontmatter.message */
  it("throws when message contains a newline (single-line invariant)", () => {
    // YAML multi-line literal (`|`) preserves real newlines in the parsed string.
    const raw = validRaw.replace(
      "message: A sample failure occurred.",
      "message: |\n  Line one.\n  Line two.",
    );
    expect(() => parseMetadata(raw, "SampleError.md")).toThrow(/single line/);
  });

  /** @req FR:error-registry/registry.frontmatter.code */
  it("throws when code is not PascalCase", () => {
    const raw = validRaw
      .replace("code: SampleError", "code: sample_error")
      .replace("# Just to keep file name unique", "");
    expect(() => parseMetadata(raw, "sample_error.md")).toThrow(/PascalCase/);
  });

  /** @req FR:error-registry/$error-metadata */
  it("accepts optional since and related fields", () => {
    const raw = validRaw.replace(
      "source: feature:sample\n",
      "source: feature:sample\nsince: 0.1.0\nrelated: [OtherCode]\n",
    );
    const md = parseMetadata(raw, "SampleError.md");
    expect(md.since).toBe("0.1.0");
    expect(md.related).toEqual(["OtherCode"]);
  });

  /** @req FR:error-registry/$error-metadata */
  it("treats missing source as undefined", () => {
    const raw = validRaw.replace("source: feature:sample\n", "");
    const md = parseMetadata(raw, "SampleError.md");
    expect(md.source).toBeUndefined();
  });

  /** @req FR:error-registry/$error-metadata */
  it("throws when source is not a string", () => {
    const raw = validRaw.replace("source: feature:sample", "source: 123");
    expect(() => parseMetadata(raw, "SampleError.md")).toThrow(
      /source.*string/,
    );
  });

  /** @req FR:error-registry/$error-metadata */
  it("throws when related is not an array of strings", () => {
    const raw = validRaw.replace(
      "source: feature:sample\n",
      "source: feature:sample\nrelated: [1, 2]\n",
    );
    expect(() => parseMetadata(raw, "SampleError.md")).toThrow(
      /related.*array/,
    );
  });
});

describe("parseContent", () => {
  /**
   * @req FR:error-registry/registry.sections
   * @req FR:error-registry/registry.output
   * @req FR:error-registry/$error-content
   */
  it("parses description (pre-H2 body) and Mitigation section", () => {
    const content = parseContent(validRaw);
    expect(content.description).toContain("sample description");
    expect(content.mitigation).toContain("Try again");
    expect(content.internalNotes).toBeUndefined();
  });

  /**
   * @req FR:error-registry/registry.sections
   * @req FR:error-registry/registry.sections.required
   */
  it("throws when no prose exists between H1 and the first H2", () => {
    const raw = validRaw.replace("This is a sample description.\n\n", "");
    expect(() => parseContent(raw)).toThrow(/description/i);
  });

  /** @req FR:error-registry/registry.sections */
  it("throws when Mitigation section is missing", () => {
    const raw = validRaw.replace(/## Mitigation[\s\S]*$/, "");
    expect(() => parseContent(raw)).toThrow(/Mitigation/);
  });

  /** @req FR:error-registry/registry.sections */
  it("preserves nested H3 sub-sections inside Mitigation", () => {
    const raw = validRaw.replace(
      "Try again.",
      "Try again.\n\n### Sub-step\n\nMore detail.",
    );
    const content = parseContent(raw);
    expect(content.mitigation).toContain("### Sub-step");
    expect(content.mitigation).toContain("More detail");
  });

  /** @req FR:error-registry/$error-content */
  it("parses an optional `## Internal notes` section when present", () => {
    const raw =
      validRaw + "\n## Internal notes\n\nDiagnostic detail for engineers.\n";
    const content = parseContent(raw);
    expect(content.internalNotes).toContain("Diagnostic detail for engineers");
  });
});

describe("assertH1Matches", () => {
  /** @req FR:error-registry/registry.h1 */
  it("passes when the body opens with `# {code}`", () => {
    expect(() => assertH1Matches(validRaw, "SampleError")).not.toThrow();
  });

  /** @req FR:error-registry/registry.h1 */
  it("throws when the H1 does not match the code", () => {
    const raw = validRaw.replace("# SampleError", "# OtherCode");
    expect(() => assertH1Matches(raw, "SampleError")).toThrow(/SampleError/);
  });

  /** @req FR:error-registry/registry.h1 */
  it("throws when no H1 is present", () => {
    const raw = validRaw.replace("# SampleError\n\n", "");
    expect(() => assertH1Matches(raw, "SampleError")).toThrow(/level-1/);
  });

  /** @req FR:error-registry/registry.h1 */
  it("throws when prose appears before the H1 (body must OPEN with the heading)", () => {
    const raw = validRaw.replace(
      "# SampleError",
      "Stray prose.\n\n# SampleError",
    );
    expect(() => assertH1Matches(raw, "SampleError")).toThrow(/level-1/);
  });
});

describe("parseEntry", () => {
  /** @req FR:error-registry/registry.input */
  it("returns both metadata and content for a valid entry", () => {
    const entry = parseEntry(validRaw, "SampleError.md");
    expect(entry.metadata.code).toBe("SampleError");
    expect(entry.content.description).toContain("sample description");
    expect(entry.content.mitigation).toContain("Try again");
  });

  /** @req FR:error-registry/registry.h1 */
  it("throws when the H1 does not match the code", () => {
    const raw = validRaw.replace("# SampleError", "# OtherCode");
    expect(() => parseEntry(raw, "SampleError.md")).toThrow(/SampleError/);
  });

  // A multi-line section is the case that matters: its inner newlines survive
  // into the generated string values, where a stray CR is invisible to review.
  /** @req FR:error-registry/registry.line-endings */
  it("parses a CRLF checkout into the same entry as an LF one", () => {
    const multiline = validRaw.replace(
      "Try again.",
      "1. Try again.\n2. Then reload.",
    );
    const fromLf = parseEntry(multiline, "SampleError.md");
    const fromCrlf = parseEntry(
      multiline.replace(/\n/g, "\r\n"),
      "SampleError.md",
    );
    expect(fromCrlf).toEqual(fromLf);
    expect(fromCrlf.content.mitigation).not.toContain("\r");
  });
});
