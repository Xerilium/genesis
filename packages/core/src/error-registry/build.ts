import fs from "node:fs";
import path from "node:path";
import { CatalogGenerator } from "./generate-catalog.js";
import { CodesGenerator } from "./generate-codes.js";
import { LocalesGenerator } from "./generate-locales.js";
import { EntryParser } from "./parse-entry.js";

export type { ErrorContent, ErrorEntry, ErrorMetadata } from "./parse-entry.js";
export { EntryParser } from "./parse-entry.js";
export { CodesGenerator } from "./generate-codes.js";
export { LocalesGenerator } from "./generate-locales.js";
export {
  CatalogGenerator,
  type ErrorCatalog,
  type CatalogEntry,
} from "./generate-catalog.js";
export type { Issue, ValidateInput } from "./validate.js";
export { RegistryValidator } from "./validate.js";

// @req FR:error-registry/build.input
export interface BuildRegistryOptions {
  packageName: string;
  /** The module that declares `RegisteredErrorCodes`; the generated module augments it. */
  augmentModule: string;
  codesDir: string;
  distDir: string;
  localesDir: string;
}

/** Builds the generated outputs of a package from its `codes/*.md` entries. */
export class RegistryBuilder {
  /**
   * @req FR:error-registry/build.@api
   * @req FR:error-registry/build.input
   * @req FR:error-registry/build.invocation
   * @req FR:error-registry/build.drift
   * @req FR:error-registry/build.output
   * @req FR:error-registry/build.missing
   */
  static build(options: BuildRegistryOptions): { count: number } {
    const { packageName, augmentModule, codesDir, distDir, localesDir } =
      options;

    const entries = RegistryBuilder.#loadEntries(codesDir);

    RegistryBuilder.#write(
      path.join(distDir, "codes.ts"),
      CodesGenerator.generate(entries, { packageName, augmentModule }),
    );
    RegistryBuilder.#write(
      path.join(distDir, "codes.json"),
      CatalogGenerator.generate(packageName, entries),
    );
    RegistryBuilder.#write(
      path.join(localesDir, "errors.json"),
      LocalesGenerator.generate(entries),
    );

    return { count: entries.length };
  }

  static #loadEntries(codesDir: string) {
    if (!fs.existsSync(codesDir)) return [];
    return fs
      .readdirSync(codesDir)
      .filter((f) => f.endsWith(".md"))
      .map((file) => {
        const raw = fs.readFileSync(path.join(codesDir, file), "utf-8");
        return EntryParser.parseEntry(raw, file);
      });
  }

  static #write(filePath: string, contents: string) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, contents);
  }
}
