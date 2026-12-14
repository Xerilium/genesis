import type { ErrorMetadata } from "./parse-entry.js";

export interface Issue {
  rule: "coverage" | "orphan";
  code: string;
  message: string;
}

export interface ValidateInput {
  entries: ErrorMetadata[];
  sourceCodes: Set<string>;
}

/** @req FR:error-registry/validate.orphans.owned */
function isOwned(entry: ErrorMetadata): boolean {
  return entry.source === undefined || entry.source.startsWith("feature:");
}

// Matches `new AppError(errors, 'Code', ...)` — the constructor call form. The
// registry argument is optional so a bare `new AppError('Code')` reads too.
const APP_ERROR_POSITIONAL =
  /new\s+AppError\s*\(\s*(?:[\w.]+\s*,\s*)?['"]([A-Z][A-Za-z0-9]*)['"]/g;
// Matches `AppError.create(errors, 'Code', ...)` — the static factory call form.
const APP_ERROR_CREATE =
  /\bAppError\.create\s*(?:<[^>]+>)?\s*\(\s*(?:[\w.]+\s*,\s*)?['"]([A-Z][A-Za-z0-9]*)['"]/g;
// Matches `errors.create('Code', ...)`, `registry.create('Code', ...)`,
// `errors().create('Code', ...)` (an accessor named `errors`), and
// `context.get(ErrorSlots.registry).create('Code', ...)` — the registry factory
// call form. Limited to these receivers so `Logger.create('Source')` never reads
// as a code.
const REGISTRY_CREATE =
  /(?:\b(?:errors|registry)(?:\(\))?|ErrorSlots\.registry\))\s*\.create\s*(?:<[^>]+>)?\s*\(\s*['"]([A-Z][A-Za-z0-9]*)['"]/g;
// Matches `ErrorCodes.X` and any other `*ErrorCodes.X` accessor — covers
// per-feature constant unions if any future feature defines its own subset
// alongside the generated `ErrorCodes`.
const ERROR_CODES_ACCESS = /\b\w*ErrorCodes\.([A-Z][A-Za-z0-9]*)/g;
// Matches a code declared as a value inside an `*ErrorCodes = { ... }` constant
// (e.g., `WidgetOffline: "WidgetOffline"`). This lets the
// validator see codes that are only returned as string literals from helper
// functions inside the same file — every code present in the constant is
// reachable at runtime, even when callers reference it indirectly.
const ERROR_CODES_DECLARATION =
  /^\s*([A-Z][A-Za-z0-9]*)\s*:\s*['"]([A-Z][A-Za-z0-9]*)['"]/gm;

/** Checks the registry entries against the codes that source references. */
export class RegistryValidator {
  /**
   * @req FR:error-registry/validate.@api
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   * @req FR:error-registry/validate.frontmatter
   * @req FR:error-registry/validate.coverage
   * @req FR:error-registry/validate.orphans
   * @req FR:error-registry/validate.output
   * @req FR:error-registry/registry.uniqueness
   */
  static findIssues({ entries, sourceCodes }: ValidateInput): Issue[] {
    const issues: Issue[] = [];
    const byCode = new Map(entries.map((e) => [e.code, e]));

    // FR:validate.coverage — every source code must have a registry entry.
    for (const code of sourceCodes) {
      if (!byCode.has(code)) {
        issues.push({
          rule: "coverage",
          code,
          message: `Code "${code}" is referenced in source but has no registry entry.`,
        });
      }
    }

    // FR:validate.orphans — owned entries (source unset or feature:*) must be
    // referenced in source. External codes (source: upstream, etc) are exempt.
    for (const entry of entries) {
      if (isOwned(entry) && !sourceCodes.has(entry.code)) {
        issues.push({
          rule: "orphan",
          code: entry.code,
          message: `Code "${entry.code}" has a registry entry but is not referenced in source.`,
        });
      }
    }

    return issues;
  }

  /**
   * Pulls error-code string literals from a source file. Regex-based; intentionally
   * catches only literal references — features are expected to pass literal codes
   * or use `ErrorCodes.X`, not construct codes dynamically.
   *
   * @req FR:error-registry/validate.input
   * @req FR:error-registry/validate.forms
   */
  static extractSourceCodes(source: string): Set<string> {
    const codes = new Set<string>();
    for (const re of [
      APP_ERROR_POSITIONAL,
      APP_ERROR_CREATE,
      REGISTRY_CREATE,
      ERROR_CODES_ACCESS,
    ]) {
      re.lastIndex = 0;
      for (const m of source.matchAll(re)) {
        codes.add(m[1]!);
      }
    }
    // Constant-declaration form: key MUST equal value AND the enclosing
    // const name MUST contain `ErrorCodes`, so we don't false-positive on
    // any other object literal whose key happens to equal its value
    // (e.g. enum long-label maps where `OperatorName: 'OperatorName'`).
    ERROR_CODES_DECLARATION.lastIndex = 0;
    for (const m of source.matchAll(ERROR_CODES_DECLARATION)) {
      // Both capture groups and the match index are always set for this pattern.
      if (m[1] === m[2]) {
        // Look back from the match for the nearest `const X = {` or
        // `const X: ... = {` declaration; require X to end in `ErrorCodes`.
        const prefix = source.slice(0, m.index);
        const constDecl = prefix.match(
          /(?:const|let|var)\s+(\w+)\s*(?::\s*[^=]+)?\s*=\s*\{[^}]*$/,
        );
        if (constDecl && /ErrorCodes$/.test(constDecl[1]!)) codes.add(m[2]!);
      }
    }
    return codes;
  }
}
