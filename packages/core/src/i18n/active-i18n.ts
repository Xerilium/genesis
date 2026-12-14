import type { i18n as I18nInstance } from "i18next";

// Inlined rather than imported from `i18n.ts`: this module stays free of that
// module's imports, so the readers of the active instance never form a cycle with it.
const DEFAULT_LANGUAGE = "en";

/**
 * Holds the i18n instance that the most recent `I18n.init` returned.
 * Consumers that need string resolution outside the React tree (an error thrown at
 * construction time before any component renders) read it here.
 */
export class ActiveI18n {
  #instance: I18nInstance | null = null;

  /**
   * Returns the i18n instance created by the most recent `I18n.init`, or null if none.
   */
  get(): I18nInstance | null {
    return this.#instance;
  }

  /**
   * @internal Set by `I18n.init`.
   */
  set(instance: I18nInstance): void {
    this.#instance = instance;
  }

  /**
   * Regional FORMATTING is a separate axis; that resolves via `Format.getRegion`.
   *
   * @req FR:i18n/lang.@api
   * @req FR:i18n/lang.resolution.session
   * @req FR:i18n/lang.default
   * @req FR:i18n/lang.default.malformed
   * @req FR:i18n/lang.default.malformed.verbatim
   */
  getLanguage(): string {
    const language = this.#instance?.language;
    if (!language) return DEFAULT_LANGUAGE;
    try {
      // i18next passes an unknown `i18n.lang` through verbatim. A malformed tag (`en_US`)
      // makes `supportedLocalesOf` throw `RangeError` (handled below); a well-formed but
      // unknown one (`zz-ZZ`) returns an EMPTY list — one check covers both while returning
      // the accepted tag un-canonicalized (canonicalizing would rewrite case/script).
      // `Format.getRegion` guards the region setting the same way. The fallback is silent by design.
      if (Intl.DisplayNames.supportedLocalesOf(language).length === 0)
        return DEFAULT_LANGUAGE;
      return language;
    } catch {
      /**
       * Source: `Intl.DisplayNames.supportedLocalesOf` over the active i18next language.
       * Reason: `i18n.lang` is writable from the querystring and persisted user settings —
       *   both outrank app defaults — so a structurally malformed tag (`en_US`) would
       *   otherwise raise a `RangeError` out of every `Intl.DisplayNames` call site built on it.
       * Action: fall back to the default language.
       */
      return DEFAULT_LANGUAGE;
    }
  }

  /**
   * Resolves `key` through the active i18n catalog for a non-hook caller (a pure function
   * outside the React tree — a plain-text export, a filter label formatter), returning `''` when
   * i18n hasn't initialized yet or the catalog has no entry for `key` (i18next echoes the key
   * back verbatim in that case). Callers apply their own English literal as the fallback.
   *
   * Disables i18next's default `escapeValue: true` for `options` — that default HTML-escapes
   * every interpolated value, which is correct for a value React will render as HTML but
   * corrupts one written into a spreadsheet cell or a plain-text label, since nothing downstream
   * decodes the entity back out.
   *
   * @req FR:i18n/strings.enforced
   * @req FR:i18n/strings.enforced.escape
   * @req FR:i18n/strings.@api
   */
  resolveString(key: string, options?: Record<string, unknown>): string {
    const i18n = this.get();
    if (!i18n) return "";
    const resolved = i18n.t(key as never, {
      ...options,
      interpolation: { escapeValue: false },
    }) as unknown;
    return typeof resolved === "string" && resolved && resolved !== key
      ? resolved
      : "";
  }
}
