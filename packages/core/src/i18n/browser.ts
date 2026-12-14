/**
 * A flat settings layer: dotted keys to scalar values.
 */
export type SettingsLayer = Record<string, string | number | boolean>;

// The browser provides `navigator`; core builds without the DOM library.
declare const navigator: {
  languages?: readonly string[];
  language?: string;
};

export class BrowserLocale {
  /**
   * Layered between env defaults and user settings so an explicit user choice overrides it.
   *
   * @req FR:i18n/lang.browser
   * @req FR:i18n/lang.browser.none
   */
  static get(): SettingsLayer {
    const tag = (navigator.languages?.[0] ?? navigator.language ?? "").trim();
    // No browser language: contribute nothing, leaving lower config layers in effect.
    if (!tag) return {};
    return {
      "i18n.lang": tag.split("-")[0]!,
      "i18n.region": tag,
    };
  }
}
