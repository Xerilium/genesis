import type { i18n as I18nInstance } from "i18next";

// Module-local reference to the i18n instance most recently returned by `initI18n`.
// Code outside a UI tree (an error built before any render, a CLI, an export) reads it
// via `getActiveI18n`. It lives apart from `i18n.ts` so `format.ts` can read the language
// without importing the init code.
let activeI18n: I18nInstance | null = null;

/** Returns the i18n instance created by the most recent `initI18n`, or null if none. */
export function getActiveI18n(): I18nInstance | null {
  return activeI18n;
}

// Inlined rather than imported from `i18n.ts`, which imports this module.
const DEFAULT_LANGUAGE = "en";

/**
 * Regional FORMATTING is a separate axis; that resolves via `getRegion`.
 *
 * @req FR:i18n/lang.@function
 * @req FR:i18n/lang.resolution.session
 * @req FR:i18n/lang.default
 * @req FR:i18n/lang.default.malformed
 * @req FR:i18n/lang.default.malformed.invalid
 * @req FR:i18n/lang.default.malformed.unknown
 * @req FR:i18n/lang.default.malformed.verbatim
 */
export function getLanguage(): string {
  const language = activeI18n?.language;
  if (!language) return DEFAULT_LANGUAGE;
  try {
    // i18next passes an unknown `i18n.lang` through verbatim. A malformed tag (`en_US`)
    // makes `supportedLocalesOf` throw `RangeError` (handled below); a well-formed but
    // unknown one (`zz-ZZ`) returns an EMPTY list — one check covers both while returning
    // the accepted tag un-canonicalized (canonicalizing would rewrite case/script).
    // `getRegion` guards `format.ts` the same way. The fallback is silent by design: this
    // function runs on hot paths and must not log.
    if (Intl.DisplayNames.supportedLocalesOf(language).length === 0)
      return DEFAULT_LANGUAGE;
    return language;
  } catch {
    /**
     * Source: `Intl.DisplayNames.supportedLocalesOf` over the active i18next language.
     * Reason: `i18n.lang` can come from a querystring layer, so a structurally malformed tag (`en_US`) would
     *   otherwise raise a `RangeError` out of every `Intl.DisplayNames` call site built on it.
     * Action: fall back to the default language.
     */
    return DEFAULT_LANGUAGE;
  }
}

/**
 * Resolves `key` through the active i18n catalog for a non-hook caller (a pure function
 * outside a UI tree — a file export, a filter label formatter), returning `''` when
 * i18n hasn't initialized yet or the catalog has no entry for `key` (i18next echoes the key
 * back verbatim in that case). Callers apply their own English literal as the fallback.
 *
 * Disables i18next's default `escapeValue: true` for `options` — that default HTML-escapes
 * every interpolated value, which is correct for a value a UI framework renders as HTML but
 * corrupts one written into a spreadsheet cell or a plain-text label, since nothing downstream
 * decodes the entity back out.
 *
 * @req FR:i18n/strings.@function.resolve
 * @req FR:i18n/strings.lookup.resolve
 * @req FR:i18n/strings.lookup.raw
 */
export function resolveString(
  key: string,
  options?: Record<string, unknown>,
): string {
  const i18n = getActiveI18n();
  if (!i18n) return "";
  const resolved = i18n.t(key as never, {
    ...options,
    interpolation: { escapeValue: false },
  }) as unknown;
  return typeof resolved === "string" && resolved && resolved !== key
    ? resolved
    : "";
}

/** @internal — set by `initI18n`. */
export function setActiveI18n(instance: I18nInstance): void {
  activeI18n = instance;
}

/** Clears the module-local active instance. Test-only. */
export function resetActiveI18n(): void {
  activeI18n = null;
}
