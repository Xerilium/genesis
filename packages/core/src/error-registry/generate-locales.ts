import { CatalogKeys } from "./catalog-keys.js";
import type { ErrorEntry } from "./parse-entry.js";

/** Writes the English locale catalog for a set of entries. */
export class LocalesGenerator {
  /**
   * @req FR:error-registry/loc.@json
   * @req FR:error-registry/loc.input
   * @req FR:error-registry/loc.shape
   * @req FR:error-registry/loc.shape.sorted
   * @req FR:error-registry/loc.shape.placeholders
   * @req FR:error-registry/loc.shape.mitigation
   * @req FR:error-registry/loc.shape.description
   * @req FR:error-registry/loc.regenerate
   */
  static generate(entries: ErrorEntry[]): string {
    const sorted = [...entries].sort((a, b) =>
      a.metadata.code.localeCompare(b.metadata.code),
    );
    const catalog: Record<string, string> = {};
    for (const { metadata, content } of sorted) {
      catalog[metadata.code] = metadata.message;
      catalog[CatalogKeys.mitigation(metadata.code)] = content.mitigation;
      catalog[CatalogKeys.description(metadata.code)] = content.description;
    }
    return JSON.stringify(catalog, null, 2) + "\n";
  }
}
