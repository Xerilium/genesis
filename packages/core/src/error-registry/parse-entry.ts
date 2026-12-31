import matter from "gray-matter";

const SEVERITY = [
  "critical",
  "major",
  "minor",
  "warning",
  "informational",
] as const;
type Severity = (typeof SEVERITY)[number];

/** @req FR:error-registry/$error-metadata */
export interface ErrorMetadata {
  code: string;
  message: string;
  severity: Severity;
  category: string;
  source?: string;
  since?: string;
  related?: string[];
}

/** @req FR:error-registry/$error-content */
export interface ErrorContent {
  description: string;
  mitigation: string;
  internalNotes?: string;
}

export interface ErrorEntry {
  metadata: ErrorMetadata;
  content: ErrorContent;
}

const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;

/** Reads one `codes/*.md` file into an entry. */
export class EntryParser {
  /**
   * @req FR:error-registry/registry.filename
   * @req FR:error-registry/registry.frontmatter
   * @req FR:error-registry/registry.frontmatter.code
   * @req FR:error-registry/registry.frontmatter.severity
   * @req FR:error-registry/registry.frontmatter.message
   * @req FR:error-registry/$error-metadata
   */
  static parseMetadata(raw: string, filename: string): ErrorMetadata {
    const parsed = matter(raw);
    const fm = parsed.data as Record<string, unknown>;

    const code = requireString(fm, "code", filename);
    const message = requireString(fm, "message", filename);
    const severity = requireString(fm, "severity", filename);
    const category = requireString(fm, "category", filename);

    if (!PASCAL_CASE.test(code)) {
      throw new Error(`${filename}: code "${code}" must be PascalCase`);
    }

    const expectedCode = filename.replace(/\.md$/, "");
    if (code !== expectedCode) {
      throw new Error(
        `${filename}: filename does not match code "${code}" (expected ${code}.md)`,
      );
    }

    if (!(SEVERITY as readonly string[]).includes(severity)) {
      throw new Error(
        `${filename}: severity "${severity}" must be one of ${SEVERITY.join(", ")}`,
      );
    }

    // `message` is emitted as a single-quoted TypeScript string literal in
    // `dist/codes.ts`. Reject any character that would break that literal so
    // the generator never emits malformed TS, even if escaping logic drifts.
    if (/[\n\r\u2028\u2029]/.test(message)) {
      throw new Error(
        `${filename}: message MUST be a single line (no newlines or line/paragraph separators)`,
      );
    }

    const source = optionalString(fm, "source", filename);
    const since = optionalString(fm, "since", filename);
    const related = optionalStringArray(fm, "related", filename);

    return {
      code,
      message,
      severity: severity as Severity,
      category,
      ...(source !== undefined && { source }),
      ...(since !== undefined && { since }),
      ...(related !== undefined && { related }),
    };
  }

  /**
   * @req FR:error-registry/registry.sections
   * @req FR:error-registry/registry.sections.required
   * @req FR:error-registry/$error-content
   */
  static parseContent(raw: string): ErrorContent {
    const body = matter(raw).content;
    const description = extractDescription(body);
    const mitigation = extractSection(body, "Mitigation");
    const internalNotes = extractOptionalSection(body, "Internal notes");
    return {
      description,
      mitigation,
      ...(internalNotes !== undefined && { internalNotes }),
    };
  }

  /**
   * Asserts the body opens with `# {code}` so each entry is a valid standalone
   * Markdown document and renders correctly on aggregated surfaces.
   *
   * @req FR:error-registry/registry.h1
   */
  static assertH1Matches(raw: string, code: string): void {
    const body = matter(raw).content;
    // Strip leading whitespace, then require the very first non-whitespace line
    // to be `# {code}`. Anchored to body start so text before the H1 fails.
    const trimmed = body.replace(/^\s+/, "");
    const match = trimmed.match(/^#\s+(.+?)\s*(?:\n|$)/);
    if (!match || match[1]?.trim() !== code) {
      throw new Error(
        `Body MUST start with a level-1 heading matching code: "# ${code}"`,
      );
    }
  }

  /**
   * @req FR:error-registry/registry.@md
   * @req FR:error-registry/registry.input
   * @req FR:error-registry/registry.output
   * @req FR:error-registry/registry.line-endings
   */
  static parseEntry(raw: string, filename: string): ErrorEntry {
    // Normalized here rather than at each call site because section bodies are
    // embedded verbatim into generated string literals: a CRLF checkout otherwise
    // bakes `\r\n` inside the values in codes.ts/codes.json/errors.json, which the
    // drift gates read as a real content difference and no `.gitattributes` rule
    // can reach.
    const normalized = raw.replace(/\r\n/g, "\n");
    const metadata = EntryParser.parseMetadata(normalized, filename);
    EntryParser.assertH1Matches(normalized, metadata.code);
    return {
      metadata,
      content: EntryParser.parseContent(normalized),
    };
  }
}

function extractSection(body: string, name: string): string {
  const found = extractOptionalSection(body, name);
  if (found === undefined) {
    throw new Error(`Missing required section: ## ${name}`);
  }
  return found;
}

function extractOptionalSection(
  body: string,
  name: string,
): string | undefined {
  // Split on H2 boundaries so H3+ subsections stay inside their parent H2.
  const sections = body.split(/^##\s+/m);
  for (const section of sections) {
    const lines = section.split("\n");
    const heading = lines[0]?.trim();
    if (heading === name) {
      return lines.slice(1).join("\n").trim();
    }
  }
  return undefined;
}

function extractDescription(body: string): string {
  // Strip everything up to and including the H1 line; what remains is the
  // body that follows the heading.
  const afterH1 = body.replace(/^[\s\S]*?^#\s[^\n]*\n/m, "");
  // `split` always returns at least one element, so the first index is safe.
  const beforeFirstH2 = afterH1.split(/^##\s+/m)[0]!;
  const description = beforeFirstH2.trim();
  if (description.length === 0) {
    throw new Error(
      "Missing description: body must include prose between the level-1 heading and the first level-2 heading",
    );
  }
  return description;
}

function requireString(
  fm: Record<string, unknown>,
  key: string,
  filename: string,
): string {
  const value = fm[key];
  if (typeof value !== "string" || value.length === 0) {
    throw new Error(`${filename}: missing required field "${key}"`);
  }
  return value;
}

function optionalString(
  fm: Record<string, unknown>,
  key: string,
  filename: string,
): string | undefined {
  const value = fm[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") {
    throw new Error(`${filename}: field "${key}" must be a string`);
  }
  return value;
}

function optionalStringArray(
  fm: Record<string, unknown>,
  key: string,
  filename: string,
): string[] | undefined {
  const value = fm[key];
  if (value === undefined || value === null) return undefined;
  if (!Array.isArray(value) || !value.every((v) => typeof v === "string")) {
    throw new Error(`${filename}: field "${key}" must be an array of strings`);
  }
  return value as string[];
}
