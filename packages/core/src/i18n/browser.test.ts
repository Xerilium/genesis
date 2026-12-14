import { describe, it, expect, afterEach, vi } from "vitest";
import { BrowserLocale } from "./browser.js";

function stubLanguages(
  languages: string[] | undefined,
  language?: string,
): void {
  vi.stubGlobal("navigator", { languages, language });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("BrowserLocale", () => {
  // @req FR:i18n/lang.browser
  it("maps the browser language tag to i18n.lang (primary subtag) and i18n.region (full tag)", () => {
    stubLanguages(["fr-FR"]);
    expect(BrowserLocale.get()).toEqual({
      "i18n.lang": "fr",
      "i18n.region": "fr-FR",
    });
  });

  // @req FR:i18n/lang.browser
  it("uses the first entry of navigator.languages", () => {
    stubLanguages(["de-DE", "en-US"]);
    expect(BrowserLocale.get()).toEqual({
      "i18n.lang": "de",
      "i18n.region": "de-DE",
    });
  });

  // @req FR:i18n/lang.browser
  it("falls back to navigator.language when languages is empty", () => {
    stubLanguages(undefined, "es-ES");
    expect(BrowserLocale.get()).toEqual({
      "i18n.lang": "es",
      "i18n.region": "es-ES",
    });
  });

  // @req FR:i18n/lang.browser.none
  it("returns no keys when the browser exposes no language", () => {
    stubLanguages(undefined, undefined);
    expect(BrowserLocale.get()).toEqual({});
  });

  // @req FR:i18n/lang.browser
  it("handles a bare language tag with no region subtag", () => {
    stubLanguages(["en"]);
    expect(BrowserLocale.get()).toEqual({
      "i18n.lang": "en",
      "i18n.region": "en",
    });
  });
});
