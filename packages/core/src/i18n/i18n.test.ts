import { beforeEach, describe, expect, it, vi } from "vitest";
import { TestI18n } from "./test/test-i18n.js";

let t: TestI18n;

const enCatalog = {
  App: { title: "Genesis", signIn: "Sign in", greeting: "Hi {{name}}" },
};

beforeEach(() => {
  t = TestI18n.create();
});

describe("I18n.init", () => {
  // @req FR:i18n/strings.@api
  // @req FR:i18n/strings.terminal-period
  it('collapses the doubled period where a value ending in "." closes a sentence', async () => {
    const i18n = await t.i18n.init({
      en: { App: { compares: "Compares {{period}} with {{previous}}." } },
    });
    expect(
      i18n.t("App.compares", { period: "Okt.", previous: "Sept.", count: 2 }),
    ).toBe("Compares Okt. with Sept.");
    expect(i18n.t("App.compares", { period: "Oct", previous: "Sep" })).toBe(
      "Compares Oct with Sep.",
    );
  });

  /**
   * @req FR:i18n/strings.input
   */
  it("takes the English catalog as the only required option", async () => {
    const i18n = await t.i18n.init({ en: enCatalog });
    expect(i18n.isInitialized).toBe(true);
  });

  /**
   * @req FR:i18n/strings.lookup
   */
  it("resolves a string from the bundled English catalog by key", async () => {
    const i18n = await t.i18n.init({ en: enCatalog });
    expect(i18n.t("App.title")).toBe("Genesis");
    expect(i18n.t("App.signIn")).toBe("Sign in");
  });

  // @req FR:i18n/strings.active-only
  it("initializes synchronously from bundled English resources without invoking the loader", async () => {
    const loadLanguage = vi.fn();
    t.load({ "i18n.lang": "en" });
    const i18n = await t.i18n.init({ en: enCatalog, loadLanguage });
    expect(i18n.isInitialized).toBe(true);
    expect(loadLanguage).not.toHaveBeenCalled();
  });

  // @req FR:i18n/strings.active-only
  // @req FR:i18n/strings.active-only.no-inactive
  it("fetches only the active non-English language via the loader", async () => {
    const loadLanguage = vi.fn(async (lng: string) =>
      lng === "fr"
        ? { App: { title: "Genesis FR", signIn: "Se connecter" } }
        : null,
    );
    t.load({ "i18n.lang": "fr" });
    const i18n = await t.i18n.init({ en: enCatalog, loadLanguage });
    expect(loadLanguage).toHaveBeenCalledExactlyOnceWith("fr");
    expect(i18n.t("App.title")).toBe("Genesis FR");
  });

  /**
   * @req FR:i18n/strings.active-only.region
   */
  it("retries the loader with the primary subtag when a region-tagged catalog is missing", async () => {
    const loadLanguage = vi.fn(async (lng: string) =>
      lng === "fr"
        ? { App: { title: "Genesis FR", signIn: "Se connecter" } }
        : null,
    );
    t.load({ "i18n.lang": "fr-FR" });
    const i18n = await t.i18n.init({ en: enCatalog, loadLanguage });
    expect(loadLanguage).toHaveBeenCalledWith("fr-FR");
    expect(loadLanguage).toHaveBeenCalledWith("fr");
    expect(i18n.t("App.title")).toBe("Genesis FR");
  });

  /**
   * @req FR:i18n/lang.default
   */
  it("falls through to English when the catalog loader rejects", async () => {
    const loadLanguage = vi.fn(async () => {
      throw new Error("network failure");
    });
    t.load({ "i18n.lang": "fr" });
    const i18n = await t.i18n.init({ en: enCatalog, loadLanguage });
    expect(i18n.isInitialized).toBe(true);
    expect(i18n.t("App.title")).toBe("Genesis");
  });

  /**
   * @req FR:i18n/strings.lookup
   */
  it("returns the key itself when it is absent from every catalog", async () => {
    const i18n = await t.i18n.init({ en: enCatalog });
    // A missing key resolves to the key text — the missing-key handler logs it for telemetry.
    expect(i18n.t("App.unknownKey")).toBe("App.unknownKey");
  });

  /**
   * @req FR:i18n/lang.resolution
   */
  it("resolves the active language from the i18n.lang config setting", async () => {
    t.load({ "i18n.lang": "fr" });
    const i18n = await t.i18n.init({
      en: enCatalog,
      loadLanguage: async () => ({
        App: { title: "Genesis FR", signIn: "Se connecter" },
      }),
    });
    expect(i18n.language).toBe("fr");
  });

  /**
   * @req FR:i18n/lang.default
   */
  it("defaults to English when i18n.lang is unset", async () => {
    const i18n = await t.i18n.init({ en: enCatalog });
    expect(i18n.language).toBe("en");
  });

  /**
   * @req FR:i18n/lang.default
   */
  it("falls back to the English value when a key is absent from the active catalog", async () => {
    t.load({ "i18n.lang": "fr" });
    const i18n = await t.i18n.init({
      en: enCatalog,
      loadLanguage: async () => ({ App: { title: "Genesis FR" } }),
    });
    expect(i18n.t("App.signIn")).toBe("Sign in");
  });

  // @req FR:i18n/lang.default.rendered
  it("reports the default language when no catalog loads for the requested language", async () => {
    t.load({ "i18n.lang": "de-DE" });
    const i18n = await t.i18n.init({
      en: enCatalog,
      loadLanguage: async () => null,
    });
    expect(i18n.language).toBe("en");
    expect(t.active.getLanguage()).toBe("en");
  });

  // @req FR:i18n/lang.default.rendered
  it("reports the default language for a non-English request when no loader is supplied", async () => {
    t.load({ "i18n.lang": "ar" });
    const i18n = await t.i18n.init({ en: enCatalog });
    expect(i18n.language).toBe("en");
  });

  // @req FR:i18n/lang.default.rendered
  it("keeps a regional English tag, since English is what renders", async () => {
    t.load({ "i18n.lang": "en-GB" });
    const i18n = await t.i18n.init({
      en: enCatalog,
      loadLanguage: async () => null,
    });
    expect(i18n.language).toBe("en-GB");
  });

  /**
   * @req FR:i18n/strings.pseudoloc
   */
  it("applies the qps-ploc post-processor when that pseudo-locale is active and enabled", async () => {
    t.load({ "i18n.lang": "qps-ploc", "i18n.enablePseudoLoc": true });
    const i18n = await t.i18n.init({ en: enCatalog });
    const out = i18n.t("App.title");
    expect(out).not.toBe("Genesis");
    // Standard pseudotranslation: bracketed and expanded past +40% of the source length.
    expect(out.startsWith("[")).toBe(true);
    expect(out.endsWith("]")).toBe(true);
    expect(out.length).toBeGreaterThanOrEqual(
      Math.ceil("Genesis".length * 1.4),
    );
  });

  /**
   * @req FR:i18n/strings.pseudoloc
   */
  it("applies the qps-empty post-processor when that pseudo-locale is active and enabled", async () => {
    t.load({ "i18n.lang": "qps-empty", "i18n.enablePseudoLoc": true });
    const i18n = await t.i18n.init({ en: enCatalog });
    expect(i18n.t("App.title")).toBe("");
    expect(i18n.t("App.signIn")).toBe("");
  });

  /**
   * @req FR:i18n/strings.pseudoloc.disabled
   */
  it("ignores a pseudo-locale request when i18n.enablePseudoLoc is off", async () => {
    // i18n.enablePseudoLoc is unset (production default) — the UI must not blank.
    t.load({ "i18n.lang": "qps-empty" });
    const i18n = await t.i18n.init({ en: enCatalog });
    expect(i18n.t("App.title")).toBe("Genesis");
  });
});

describe("ActiveI18n.get", () => {
  it("returns null before I18n.init runs", () => {
    expect(t.active.get()).toBeNull();
  });

  it("returns the instance created by the most recent I18n.init", async () => {
    const i18n = await t.i18n.init({ en: enCatalog });
    expect(t.active.get()).toBe(i18n);
  });

  it("returns the most recent instance when I18n.init is called twice", async () => {
    await t.i18n.init({ en: enCatalog });
    const second = await t.i18n.init({ en: { App: { title: "Second" } } });
    expect(t.active.get()).toBe(second);
  });
});

describe("ActiveI18n.resolveString", () => {
  it("returns an empty string before I18n.init runs", () => {
    expect(t.active.resolveString("App.title")).toBe("");
  });

  it("returns the resolved string for a known key", async () => {
    await t.i18n.init({ en: enCatalog });
    expect(t.active.resolveString("App.title")).toBe("Genesis");
  });

  it("returns an empty string for a key the catalog has no entry for", async () => {
    await t.i18n.init({ en: enCatalog });
    expect(t.active.resolveString("App.missing")).toBe("");
  });

  // i18next's default `escapeValue: true` HTML-escapes interpolated values — correct for
  // a React render target, but wrong for a non-HTML target this function serves (e.g. an
  // spreadsheet cell), where nothing decodes the entity back out.
  // @req FR:i18n/strings.enforced
  // @req FR:i18n/strings.enforced.escape
  it("does not HTML-escape an interpolated value", async () => {
    await t.i18n.init({ en: enCatalog });
    expect(t.active.resolveString("App.greeting", { name: "Ann's" })).toBe(
      "Hi Ann's",
    );
  });
});

describe("ActiveI18n.getLanguage", () => {
  // @req FR:i18n/lang.default
  it("falls back to the default language before I18n.init resolves", () => {
    expect(t.active.getLanguage()).toBe("en");
  });

  // @req FR:i18n/lang.@api
  it("returns the active instance language", async () => {
    t.load({ "i18n.lang": "fr" });
    await t.i18n.init({
      en: enCatalog,
      loadLanguage: async () => ({ App: { title: "Titre" } }),
    });
    expect(t.active.getLanguage()).toBe("fr");
  });

  // @req FR:i18n/lang.resolution.session
  it("keeps the resolved language for the session when i18n.lang changes after init", async () => {
    t.load({ "i18n.lang": "fr" });
    await t.i18n.init({
      en: enCatalog,
      loadLanguage: async () => ({ App: { title: "Titre" } }),
    });
    t.load({ "i18n.lang": "de" });
    expect(t.active.getLanguage()).toBe("fr");
  });

  // @req FR:i18n/lang.default
  it("falls back to the default language when the instance reports no language", async () => {
    const instance = await t.i18n.init({ en: enCatalog });
    // i18next can report an empty `language` between a language change and its resolution;
    // a bare `Intl.DisplayNames([''])` would throw, so the fallback has to hold here too.
    Object.defineProperty(instance, "language", {
      value: "",
      configurable: true,
    });
    expect(t.active.getLanguage()).toBe("en");
  });

  // @req FR:i18n/lang.default.malformed
  it("falls back to the default language when the instance reports a malformed tag", async () => {
    const instance = await t.i18n.init({ en: enCatalog });
    // `i18n.lang` is writable from the querystring and persisted user settings, and i18next
    // passes an unknown value through verbatim. A hyphen/underscore slip (`en_US`) would make
    // `new Intl.DisplayNames(['en_US'])` throw `RangeError` out of every naming call site, so
    // `getLanguage` validates and degrades to the default rather than propagating the throw.
    Object.defineProperty(instance, "language", {
      value: "en_US",
      configurable: true,
    });
    expect(t.active.getLanguage()).toBe("en");
  });

  // @req FR:i18n/lang.default.malformed
  // @req FR:i18n/lang.default.malformed.verbatim
  it("returns a supported non-default tag through the real init flow, unchanged", async () => {
    // Drive a tag that actually reaches `getLanguage` — `?i18n.lang=fr-FR` via the config port, the
    // highest-priority provider — rather than injecting one with `defineProperty`. i18next
    // sets `instance.language` to the requested tag, and validation returns it verbatim: a
    // supported tag is accepted un-canonicalized, byte-identical for callers.
    t.load({ "i18n.lang": "fr-FR" });
    await t.i18n.init({
      en: enCatalog,
      loadLanguage: async () => ({ App: { title: "Titre" } }),
    });
    expect(t.active.getLanguage()).toBe("fr-FR");
  });

  // @req FR:i18n/lang.default.malformed
  it("falls back to the default language for a structurally valid but unsupported tag", async () => {
    // A well-formed but unknown tag (`zz-ZZ`) survives a structure-only check like
    // `Intl.getCanonicalLocales`, then best-fit-resolves to the BROWSER's default locale at
    // every `Intl.DisplayNames` call site — the browser-language bleed-through `getLanguage`
    // exists to prevent. `Intl.DisplayNames.supportedLocalesOf` returns an empty list for it,
    // so `getLanguage` degrades to the default. Driven through the real config port + I18n.init path,
    // where i18next carries `zz-ZZ` to `instance.language` verbatim.
    // The loader returns a catalog so `zz-ZZ` survives init (FR:i18n/lang.default.rendered would
    // otherwise resolve it to `en` before `getLanguage` ever validates it).
    t.load({ "i18n.lang": "zz-ZZ" });
    await t.i18n.init({ en: enCatalog, loadLanguage: async () => enCatalog });
    expect(t.active.get()?.language).toBe("zz-ZZ");
    expect(t.active.getLanguage()).toBe("en");
  });
});

describe("I18n warnings", () => {
  // @req FR:i18n/strings.warnings
  // @req FR:i18n/strings.active-only.region
  it("warns CatalogLoadFailed when the loader rejects, then CatalogMissing", async () => {
    t.load({ "i18n.lang": "fr" });
    await t.i18n.init({
      en: enCatalog,
      loadLanguage: async () => {
        throw new Error("network failure");
      },
    });
    expect(t.warnings.map((w) => [w.source, w.action, w.code])).toEqual([
      ["I18n", "LoadCatalog", "CatalogLoadFailed"],
      ["I18n", "LoadCatalog", "CatalogMissing"],
    ]);
    expect(t.warnings[0]?.properties).toMatchObject({ language: "fr" });
  });

  // @req FR:i18n/strings.warnings
  it("warns MissingKey for a key that no catalog holds", async () => {
    const i18n = await t.i18n.init({ en: enCatalog });
    i18n.t("App.unknownKey");
    expect(t.warnings).toEqual([
      expect.objectContaining({
        action: "ResolveString",
        code: "MissingKey",
        properties: {
          key: "App.unknownKey",
          namespace: "translation",
          language: "en",
        },
      }),
    ]);
  });
});
