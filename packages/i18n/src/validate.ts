import type { Catalog } from "./i18n.js";

// Collect every leaf key path (dot-joined) in a nested catalog.
function leafKeys(catalog: Catalog, prefix = ""): string[] {
  const keys: string[] = [];
  for (const [key, value] of Object.entries(catalog)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (value !== null && typeof value === "object") {
      keys.push(...leafKeys(value as Catalog, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

// @req FR:i18n/strings.missing
// @req FR:i18n/strings.missing.@function
// @req FR:i18n/strings.missing.report
export function validateCatalog(
  language: string,
  catalog: Catalog,
  english: Catalog,
): void {
  const have = new Set(leafKeys(catalog));
  const missing = leafKeys(english).filter((key) => !have.has(key));
  if (missing.length > 0) {
    throw new Error(
      `[i18n] "${language}" catalog is missing ${missing.length} key(s):\n  ${missing.join("\n  ")}`,
    );
  }
}
