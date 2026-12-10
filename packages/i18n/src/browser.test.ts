import { describe, it, expect, afterEach, vi } from "vitest";
import { browserLocale } from "./browser";

function stubLanguages(
  languages: string[] | undefined,
  language?: string,
): void {
  vi.stubGlobal("navigator", { languages, language });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("browserLocale", () => {
  // @req FR:i18n/lang.browser
  it("maps the browser language tag to i18n.lang (primary subtag) and i18n.region (full tag)", () => {
    stubLanguages(["fr-FR"]);
    expect(browserLocale()).toEqual({
      "i18n.lang": "fr",
      "i18n.region": "fr-FR",
    });
  });

  // @req FR:i18n/lang.browser
  it("uses the first entry of navigator.languages", () => {
    stubLanguages(["de-DE", "en-US"]);
    expect(browserLocale()).toEqual({
      "i18n.lang": "de",
      "i18n.region": "de-DE",
    });
  });

  // @req FR:i18n/lang.browser
  it("falls back to navigator.language when languages is empty", () => {
    stubLanguages(undefined, "es-ES");
    expect(browserLocale()).toEqual({
      "i18n.lang": "es",
      "i18n.region": "es-ES",
    });
  });

  // @req FR:i18n/lang.browser.empty
  it("returns no keys when the browser exposes no language", () => {
    stubLanguages(undefined, undefined);
    expect(browserLocale()).toEqual({});
  });

  // @req FR:i18n/lang.browser.empty
  it("returns no keys when the runtime has no navigator", () => {
    vi.stubGlobal("navigator", undefined);
    expect(browserLocale()).toEqual({});
  });

  // @req FR:i18n/lang.browser
  it("handles a bare language tag with no region subtag", () => {
    stubLanguages(["en"]);
    expect(browserLocale()).toEqual({ "i18n.lang": "en", "i18n.region": "en" });
  });
});
