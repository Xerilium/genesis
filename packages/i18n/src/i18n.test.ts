import { describe, it, expect, beforeEach, vi } from "vitest";
import { loadConfig } from "./test/config";
import { initI18n } from "./i18n";
import {
  getActiveI18n,
  getLanguage,
  resetActiveI18n,
  resolveString,
} from "./activeI18n";

const enCatalog = {
  App: { title: "Sample app", signIn: "Sign in", greeting: "Hi {{name}}" },
};

beforeEach(() => {
  loadConfig({});
  resetActiveI18n();
});

describe("initI18n", () => {
  /** @req FR:i18n/strings.lookup */
  it("resolves a string from the bundled English catalog by key", async () => {
    const i18n = await initI18n({ en: enCatalog });
    expect(i18n.t("App.title")).toBe("Sample app");
    expect(i18n.t("App.signIn")).toBe("Sign in");
  });

  /** @req FR:i18n/strings.active-only */
  it("initializes synchronously from bundled English resources without invoking the loader", async () => {
    const loadLanguage = vi.fn();
    loadConfig({ "i18n.lang": "en" });
    const i18n = await initI18n({ en: enCatalog, loadLanguage });
    expect(i18n.isInitialized).toBe(true);
    expect(loadLanguage).not.toHaveBeenCalled();
  });

  /** @req FR:i18n/strings.active-only */
  // @req FR:i18n/strings.active-only.no-inactive
  it("fetches only the active non-English language via the loader", async () => {
    const loadLanguage = vi.fn(async (lng: string) =>
      lng === "fr"
        ? { App: { title: "Appli exemple", signIn: "Se connecter" } }
        : null,
    );
    loadConfig({ "i18n.lang": "fr" });
    const i18n = await initI18n({ en: enCatalog, loadLanguage });
    expect(loadLanguage).toHaveBeenCalledExactlyOnceWith("fr");
    expect(i18n.t("App.title")).toBe("Appli exemple");
  });

  /** @req FR:i18n/strings.active-only */
  // @req FR:i18n/strings.active-only.region
  it("retries the loader with the primary subtag when a region-tagged catalog is missing", async () => {
    const loadLanguage = vi.fn(async (lng: string) =>
      lng === "fr"
        ? { App: { title: "Appli exemple", signIn: "Se connecter" } }
        : null,
    );
    loadConfig({ "i18n.lang": "fr-FR" });
    const i18n = await initI18n({ en: enCatalog, loadLanguage });
    expect(loadLanguage).toHaveBeenCalledWith("fr-FR");
    expect(loadLanguage).toHaveBeenCalledWith("fr");
    expect(i18n.t("App.title")).toBe("Appli exemple");
  });

  /** @req FR:i18n/lang.default */
  it("falls through to English when the catalog loader rejects", async () => {
    const loadLanguage = vi.fn(async () => {
      throw new Error("network failure");
    });
    loadConfig({ "i18n.lang": "fr" });
    const i18n = await initI18n({ en: enCatalog, loadLanguage });
    expect(i18n.isInitialized).toBe(true);
    expect(i18n.t("App.title")).toBe("Sample app");
  });

  /** @req FR:i18n/strings.lookup */
  it("returns the key itself when it is absent from every catalog", async () => {
    const i18n = await initI18n({ en: enCatalog });
    // A missing key resolves to the key text — the missing-key handler logs it for telemetry.
    expect(i18n.t("App.unknownKey")).toBe("App.unknownKey");
  });

  /** @req FR:i18n/lang.resolution */
  it("resolves the active language from the i18n.lang config setting", async () => {
    loadConfig({ "i18n.lang": "fr" });
    const i18n = await initI18n({
      en: enCatalog,
      loadLanguage: async () => ({
        App: { title: "Appli exemple", signIn: "Se connecter" },
      }),
    });
    expect(i18n.language).toBe("fr");
  });

  /** @req FR:i18n/lang.default */
  it("defaults to English when i18n.lang is unset", async () => {
    const i18n = await initI18n({ en: enCatalog });
    expect(i18n.language).toBe("en");
  });

  /** @req FR:i18n/lang.default */
  it("falls back to the English value when a key is absent from the active catalog", async () => {
    loadConfig({ "i18n.lang": "fr" });
    const i18n = await initI18n({
      en: enCatalog,
      loadLanguage: async () => ({ App: { title: "Appli exemple" } }),
    });
    expect(i18n.t("App.signIn")).toBe("Sign in");
  });

  // @req FR:i18n/lang.default.rendered
  it("reports the default language when no catalog loads for the requested language", async () => {
    loadConfig({ "i18n.lang": "de-DE" });
    const i18n = await initI18n({
      en: enCatalog,
      loadLanguage: async () => null,
    });
    expect(i18n.language).toBe("en");
    expect(getLanguage()).toBe("en");
  });

  // @req FR:i18n/lang.default.rendered
  it("reports the default language for a non-English request when no loader is supplied", async () => {
    loadConfig({ "i18n.lang": "ar" });
    const i18n = await initI18n({ en: enCatalog });
    expect(i18n.language).toBe("en");
  });

  // @req FR:i18n/lang.default.rendered
  it("keeps a regional English tag, since English is what renders", async () => {
    loadConfig({ "i18n.lang": "en-GB" });
    const i18n = await initI18n({
      en: enCatalog,
      loadLanguage: async () => null,
    });
    expect(i18n.language).toBe("en-GB");
  });

  /** @req FR:i18n/strings.pseudoloc */
  // @req FR:i18n/strings.pseudoloc.ploc
  it("applies the qps-ploc post-processor when that pseudo-locale is active and enabled", async () => {
    loadConfig({ "i18n.lang": "qps-ploc", "i18n.enablePseudoLoc": true });
    const i18n = await initI18n({ en: enCatalog });
    const out = i18n.t("App.title");
    expect(out).not.toBe("Sample app");
    // Standard pseudotranslation: bracketed and expanded past +40% of the source length.
    expect(out.startsWith("[")).toBe(true);
    expect(out.endsWith("]")).toBe(true);
    expect(out.length).toBeGreaterThanOrEqual(
      Math.ceil("Sample app".length * 1.4),
    );
  });

  /** @req FR:i18n/strings.pseudoloc */
  // @req FR:i18n/strings.pseudoloc.empty
  it("applies the qps-empty post-processor when that pseudo-locale is active and enabled", async () => {
    loadConfig({ "i18n.lang": "qps-empty", "i18n.enablePseudoLoc": true });
    const i18n = await initI18n({ en: enCatalog });
    expect(i18n.t("App.title")).toBe("");
    expect(i18n.t("App.signIn")).toBe("");
  });

  /** @req FR:i18n/strings.pseudoloc */
  // @req FR:i18n/strings.pseudoloc.inert
  it("ignores a pseudo-locale request when i18n.enablePseudoLoc is off", async () => {
    // i18n.enablePseudoLoc is unset (production default) — the UI must not blank.
    loadConfig({ "i18n.lang": "qps-empty" });
    const i18n = await initI18n({ en: enCatalog });
    expect(i18n.t("App.title")).toBe("Sample app");
  });
});

describe("getActiveI18n", () => {
  it("returns null before initI18n runs", () => {
    expect(getActiveI18n()).toBeNull();
  });

  it("returns the instance created by the most recent initI18n", async () => {
    const i18n = await initI18n({ en: enCatalog });
    expect(getActiveI18n()).toBe(i18n);
  });

  it("returns the most recent instance when initI18n is called twice", async () => {
    await initI18n({ en: enCatalog });
    const second = await initI18n({ en: { App: { title: "Second" } } });
    expect(getActiveI18n()).toBe(second);
  });
});

describe("resolveString", () => {
  // @req FR:i18n/strings.@function.resolve
  // @req FR:i18n/strings.lookup.resolve
  it("returns an empty string before initI18n runs", () => {
    expect(resolveString("App.title")).toBe("");
  });

  it("returns the resolved string for a known key", async () => {
    await initI18n({ en: enCatalog });
    expect(resolveString("App.title")).toBe("Sample app");
  });

  // @req FR:i18n/strings.lookup.resolve
  it("returns an empty string for a key the catalog has no entry for", async () => {
    await initI18n({ en: enCatalog });
    expect(resolveString("App.missing")).toBe("");
  });

  // i18next's default `escapeValue: true` HTML-escapes interpolated values — correct for
  // a React render target, but wrong for a non-HTML target this function serves (e.g. an
  // Excel cell), where nothing decodes the entity back out.
  // @req FR:i18n/strings.lookup.raw
  it("does not HTML-escape an interpolated value", async () => {
    await initI18n({ en: enCatalog });
    expect(resolveString("App.greeting", { name: "Ann's" })).toBe("Hi Ann's");
  });
});

describe("getLanguage", () => {
  // @req FR:i18n/lang.default
  it("falls back to the default language before initI18n resolves", () => {
    expect(getLanguage()).toBe("en");
  });

  // @req FR:i18n/lang.@function
  it("returns the active instance language", async () => {
    loadConfig({ "i18n.lang": "fr" });
    await initI18n({
      en: enCatalog,
      loadLanguage: async () => ({ App: { title: "Titre" } }),
    });
    expect(getLanguage()).toBe("fr");
  });

  // @req FR:i18n/lang.resolution.session
  it("keeps the resolved language for the session when i18n.lang changes after init", async () => {
    loadConfig({ "i18n.lang": "fr" });
    await initI18n({
      en: enCatalog,
      loadLanguage: async () => ({ App: { title: "Titre" } }),
    });
    loadConfig({ "i18n.lang": "de" });
    expect(getLanguage()).toBe("fr");
  });

  // @req FR:i18n/lang.default
  it("falls back to the default language when the instance reports no language", async () => {
    const instance = await initI18n({ en: enCatalog });
    // i18next can report an empty `language` between a language change and its resolution;
    // a bare `Intl.DisplayNames([''])` would throw, so the fallback has to hold here too.
    Object.defineProperty(instance, "language", {
      value: "",
      configurable: true,
    });
    expect(getLanguage()).toBe("en");
  });

  // @req FR:i18n/lang.default.malformed
  // @req FR:i18n/lang.default.malformed.invalid
  it("falls back to the default language when the instance reports a malformed tag", async () => {
    const instance = await initI18n({ en: enCatalog });
    // `i18n.lang` is writable from the querystring, and i18next
    // passes an unknown value through verbatim. A hyphen/underscore slip (`en_US`) would make
    // `new Intl.DisplayNames(['en_US'])` throw `RangeError` out of every naming call site, so
    // `getLanguage` validates and degrades to the default rather than propagating the throw.
    Object.defineProperty(instance, "language", {
      value: "en_US",
      configurable: true,
    });
    expect(getLanguage()).toBe("en");
  });

  // @req FR:i18n/lang.default.malformed
  // @req FR:i18n/lang.default.malformed.verbatim
  it("returns a supported non-default tag through the real init flow, unchanged", async () => {
    // Drive a tag that actually reaches `getLanguage` — `?i18n.lang=fr-FR` via Config, the
    // highest-priority provider — rather than injecting one with `defineProperty`. i18next
    // sets `instance.language` to the requested tag, and validation returns it verbatim: a
    // supported tag is accepted un-canonicalized, byte-identical for callers.
    loadConfig({ "i18n.lang": "fr-FR" });
    await initI18n({
      en: enCatalog,
      loadLanguage: async () => ({ App: { title: "Titre" } }),
    });
    expect(getLanguage()).toBe("fr-FR");
  });

  // @req FR:i18n/lang.default.malformed
  // @req FR:i18n/lang.default.malformed.unknown
  it("falls back to the default language for a structurally valid but unsupported tag", async () => {
    // A well-formed but unknown tag (`zz-ZZ`) survives a structure-only check like
    // `Intl.getCanonicalLocales`, then best-fit-resolves to the BROWSER's default locale at
    // every `Intl.DisplayNames` call site — the browser-language bleed-through `getLanguage`
    // exists to prevent. `Intl.DisplayNames.supportedLocalesOf` returns an empty list for it,
    // so `getLanguage` degrades to the default. Driven through the real Config + initI18n path,
    // where i18next carries `zz-ZZ` to `instance.language` verbatim.
    // The loader returns a catalog so `zz-ZZ` survives init (FR:i18n/lang.default.rendered would
    // otherwise resolve it to `en` before `getLanguage` ever validates it).
    loadConfig({ "i18n.lang": "zz-ZZ" });
    await initI18n({ en: enCatalog, loadLanguage: async () => enCatalog });
    expect(getActiveI18n()?.language).toBe("zz-ZZ");
    expect(getLanguage()).toBe("en");
  });
});
