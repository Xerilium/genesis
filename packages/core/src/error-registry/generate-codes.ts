import type { ErrorEntry } from "./parse-entry.js";
import { PLACEHOLDER_PATTERN_G } from "./placeholder.js";

const PASCAL_CASE = /^[A-Z][A-Za-z0-9]*$/;

export interface GenerateCodesOptions {
  /**
   * PascalCase package identifier used as the prefix for every emitted
   * exported name (e.g., `Core` → `CoreErrorCode`, `CoreErrorCodes`, …).
   * MUST be PascalCase so the emitted identifiers are valid and read
   * naturally.
   */
  packageName: string;
  /**
   * Module specifier that the generated `declare module` block augments: the
   * module that declares `RegisteredErrorCodes`. A package outside the one that
   * declares it gives the package name; a file inside gives a relative path from
   * the generated file.
   */
  augmentModule: string;
}

/** Writes the typed codes module for a set of entries. */
export class CodesGenerator {
  /**
   * Extracts placeholder names from a message template in document order, with
   * duplicates removed. A "placeholder" is a `{name}` segment where name is
   * lowerCamelCase.
   */
  static extractPlaceholders(message: string): string[] {
    const names: string[] = [];
    for (const m of message.matchAll(PLACEHOLDER_PATTERN_G)) {
      const name = m[1]!;
      if (!names.includes(name)) names.push(name);
    }
    return names;
  }

  /**
   * Escape characters that would break a single-quoted TypeScript string
   * literal in the generated `dist/codes.ts`. Defense in depth — `parseEntry`
   * already rejects multi-line and line/paragraph-separator characters in
   * `message`, but the generator must produce valid TS regardless of input.
   *
   * Exported so callers that assert against `codes.ts`'s generated text (e.g.
   * the internalNotes-leak test) can compare against the same ESCAPED form this
   * function actually emits, rather than the raw source text.
   *
   * @req FR:error-registry/codes.escape
   */
  static escapeForJsStringLiteral(text: string): string {
    return text
      .replace(/\\/g, "\\\\")
      .replace(/'/g, "\\'")
      .replace(/\n/g, "\\n")
      .replace(/\r/g, "\\r")
      .replace(/\u2028/g, "\\u2028")
      .replace(/\u2029/g, "\\u2029");
  }

  /**
   * @req FR:error-registry/codes.target
   * @req FR:error-registry/codes.@union-type
   * @req FR:error-registry/codes.@union-type.simple
   * @req FR:error-registry/codes.@union-type.formatted
   * @req FR:error-registry/codes.@interface
   * @req FR:error-registry/codes.@dictionary
   * @req FR:error-registry/codes.@dictionary.codes
   * @req FR:error-registry/codes.@dictionary.messages
   * @req FR:error-registry/codes.@dictionary.mitigations
   * @req FR:error-registry/codes.@params
   * @req FR:error-registry/codes.@default-export
   * @req FR:error-registry/codes.input
   * @req FR:error-registry/codes.sort
   * @req FR:error-registry/codes.output
   * @req FR:error-registry/$error-code
   */
  static generate(
    entries: ErrorEntry[],
    options: GenerateCodesOptions,
  ): string {
    const { packageName } = options;
    if (!PASCAL_CASE.test(packageName)) {
      throw new Error(
        `generateCodes: packageName "${packageName}" must be PascalCase`,
      );
    }

    const header = `// GENERATED — DO NOT EDIT.
// Source: ${packageName} package codes/*.md
// Regenerate with the package's build script.
`;

    const sorted = [...entries].sort((a, b) =>
      a.metadata.code.localeCompare(b.metadata.code),
    );

    const partitioned = sorted.map((e) => ({
      code: e.metadata.code,
      message: e.metadata.message,
      mitigation: e.content.mitigation,
      placeholders: CodesGenerator.extractPlaceholders(e.metadata.message),
    }));
    const simple = partitioned.filter((e) => e.placeholders.length === 0);
    const formatted = partitioned.filter((e) => e.placeholders.length > 0);

    const allCodes = partitioned.map((e) => e.code);

    const codeUnion = `${packageName}ErrorCode`;
    const codesConst = `${packageName}ErrorCodes`;
    const simpleUnion = `${packageName}SimpleErrorCode`;
    const formattedUnion = `${packageName}FormattedErrorCode`;
    const paramsMap = `${packageName}ErrorParams`;
    const messagesConst = `${packageName}ErrorMessages`;
    const mitigationsConst = `${packageName}ErrorMitigations`;

    const unionBody =
      allCodes.length === 0
        ? "never"
        : allCodes.map((c) => `'${c}'`).join(" | ");
    const constBody =
      allCodes.length === 0
        ? "{}"
        : `{\n${allCodes.map((c) => `  ${c}: '${c}',`).join("\n")}\n}`;

    const simpleUnionBody =
      simple.length === 0
        ? "never"
        : simple.map((e) => `'${e.code}'`).join(" | ");
    const formattedUnionBody =
      formatted.length === 0
        ? "never"
        : formatted.map((e) => `'${e.code}'`).join(" | ");

    const paramsBody =
      formatted.length === 0
        ? "{}"
        : `{\n${formatted
            .map(
              (e) =>
                `  '${e.code}': {\n${e.placeholders
                  .map((p) => `    ${p}: string | number;`)
                  .join("\n")}\n  };`,
            )
            .join("\n")}\n}`;

    const messagesBody =
      allCodes.length === 0
        ? "{}"
        : `{\n${partitioned
            .map(
              (e) =>
                `  ${e.code}: '${CodesGenerator.escapeForJsStringLiteral(e.message)}',`,
            )
            .join("\n")}\n}`;

    const mitigationsBody =
      allCodes.length === 0
        ? "{}"
        : `{\n${partitioned
            .map(
              (e) =>
                `  ${e.code}: '${CodesGenerator.escapeForJsStringLiteral(e.mitigation)}',`,
            )
            .join("\n")}\n}`;

    // Module augmentation block: extends the `RegisteredErrorCodes` interface in
    // `options.augmentModule` with every code in this package. Value type is `never` for simple
    // codes (no params) and the typed params object for formatted codes, so
    // `ErrorParams[C]` derives directly from `RegisteredErrorCodes[C]` and
    // `FormattedErrorCode` partitions into the codes whose value is not `never`.
    const augmentationEntries =
      allCodes.length === 0
        ? ""
        : partitioned
            .map((e) => {
              if (e.placeholders.length === 0) {
                return `    ${e.code}: never;`;
              }
              const props = e.placeholders
                .map((p) => `${p}: string | number`)
                .join("; ");
              return `    ${e.code}: { ${props} };`;
            })
            .join("\n");
    const augmentationBlock =
      allCodes.length === 0
        ? ""
        : `declare module '${options.augmentModule}' {
  interface RegisteredErrorCodes {
${augmentationEntries}
  }
}
`;

    return (
      `${header}\n` +
      `export type ${codeUnion} = ${unionBody};\n\n` +
      `export const ${codesConst} = ${constBody} as const;\n\n` +
      `export type ${simpleUnion} = ${simpleUnionBody};\n\n` +
      `export type ${formattedUnion} = ${formattedUnionBody};\n\n` +
      `export type ${paramsMap} = ${paramsBody};\n\n` +
      `export const ${messagesConst}: Record<${codeUnion}, string> = ${messagesBody};\n\n` +
      `export const ${mitigationsConst}: Record<${codeUnion}, string> = ${mitigationsBody};\n\n` +
      `const messages: Record<string, string> = ${messagesConst};\n` +
      `const mitigations: Record<string, string> = ${mitigationsConst};\n` +
      `export default { messages, mitigations };\n\n` +
      augmentationBlock
    );
  }
}
