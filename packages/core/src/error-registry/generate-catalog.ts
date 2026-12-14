import type { ErrorEntry } from "./parse-entry.js";

export interface CatalogEntry {
  code: string;
  message: string;
  severity: string;
  category: string;
  description: string;
  mitigation: string;
  source?: string;
  since?: string;
  related?: string[];
}

export interface ErrorCatalog {
  package: string;
  version: 1;
  entries: CatalogEntry[];
}

/** Writes the JSON catalog of a set of entries, with no internal notes. */
export class CatalogGenerator {
  /**
   * @req FR:error-registry/catalog.@json
   * @req FR:error-registry/catalog.input
   * @req FR:error-registry/catalog.shape
   * @req FR:error-registry/catalog.shape.sorted
   * @req FR:error-registry/build.internal-notes
   */
  static generate(packageName: string, entries: ErrorEntry[]): string {
    const sorted = [...entries].sort((a, b) =>
      a.metadata.code.localeCompare(b.metadata.code),
    );
    const catalog: ErrorCatalog = {
      package: packageName,
      version: 1,
      entries: sorted.map(({ metadata, content }) => {
        // @req FR:error-registry/catalog.shape.entry
        const out: CatalogEntry = {
          code: metadata.code,
          message: metadata.message,
          severity: metadata.severity,
          category: metadata.category,
          description: content.description,
          mitigation: content.mitigation,
        };
        // @req FR:error-registry/catalog.shape.optional
        if (metadata.source !== undefined) out.source = metadata.source;
        if (metadata.since !== undefined) out.since = metadata.since;
        if (metadata.related !== undefined) out.related = metadata.related;
        return out;
      }),
    };
    return JSON.stringify(catalog, null, 2) + "\n";
  }
}
