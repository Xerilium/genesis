import { describe, it, expect, beforeEach, vi } from "vitest";
import { initI18n } from "./i18n";
import { resetActiveI18n } from "./activeI18n";
import { configureI18n } from "./runtime";
import { getRegion, _resetRegionCacheForTests, formatCurrency } from "./format";
import { loadConfig, recordingLogger } from "./test/config";

const en = { App: { title: "Sample app", greeting: "Hi {{name}}" } };

beforeEach(() => {
  configureI18n();
  resetActiveI18n();
  _resetRegionCacheForTests();
});

describe("string warnings", () => {
  // @req FR:i18n/strings.missing-key
  it("logs the key, namespace, and language when a lookup finds no string", async () => {
    const { logger, warnings } = recordingLogger();
    const i18n = await initI18n({ en, logger });
    expect(i18n.t("App.absent")).toBe("App.absent");
    expect(warnings).toEqual([
      {
        source: "i18n",
        code: "CatalogKeyMissing",
        context: {
          key: "App.absent",
          namespace: "translation",
          language: "en",
        },
      },
    ]);
  });

  // @req FR:i18n/strings.active-only.failure
  it("logs the load failure and the missing catalog, then renders English", async () => {
    const { logger, warnings } = recordingLogger();
    loadConfig({ "i18n.lang": "fr" }, logger);
    const failure = new Error("network");
    const i18n = await initI18n({
      en,
      loadLanguage: async () => {
        throw failure;
      },
    });
    expect(i18n.t("App.title")).toBe("Sample app");
    expect(warnings.map((w) => w.code)).toEqual([
      "CatalogLoadFailed",
      "CatalogMissing",
    ]);
    expect(warnings[0]?.context).toEqual({
      language: "fr",
      exception: failure,
    });
    expect(warnings[1]?.context).toEqual({ language: "fr" });
  });

  // @req FR:i18n/strings.active-only.failure
  it("logs a missing catalog when the loader returns none", async () => {
    const { logger, warnings } = recordingLogger();
    loadConfig({ "i18n.lang": "fr" }, logger);
    await initI18n({ en, loadLanguage: async () => null });
    expect(warnings.map((w) => w.code)).toEqual(["CatalogMissing"]);
  });

  // @req FR:i18n/strings.active-only.region
  it("asks the loader for the region tag, then the primary subtag", async () => {
    loadConfig({ "i18n.lang": "pt-BR" });
    const loadLanguage = vi.fn(
      async (_language: string): Promise<null> => null,
    );
    await initI18n({ en, loadLanguage });
    expect(loadLanguage.mock.calls.map((call) => call[0])).toEqual([
      "pt-BR",
      "pt",
    ]);
  });
});

describe("interpolation", () => {
  // @req FR:i18n/strings.interpolate
  it("substitutes each named placeholder", async () => {
    const i18n = await initI18n({ en });
    expect(i18n.t("App.greeting", { name: "Ann" })).toBe("Hi Ann");
  });
});

describe("region warnings", () => {
  // @req FR:i18n/format.region.fallback.log
  it("logs a rejected region once for each distinct value", () => {
    const { logger, warnings } = recordingLogger();
    loadConfig({ "i18n.region": "en_US" }, logger);
    expect(getRegion()).toBe("en-US");
    expect(getRegion()).toBe("en-US");
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({
      source: "i18n",
      code: "RegionInvalid",
      context: { region: "en_US" },
    });

    loadConfig({ "i18n.region": "zz-ZZ" }, logger);
    expect(getRegion()).toBe("en-US");
    expect(warnings).toHaveLength(2);
    expect(warnings[1]?.context).toMatchObject({ region: "zz-ZZ" });
  });

  // @req FR:i18n/format.region.fallback.log
  it("does not log a value again after the setting returns to it", () => {
    const { logger, warnings } = recordingLogger();
    loadConfig({ "i18n.region": "en_US" }, logger);
    getRegion();
    loadConfig({ "i18n.region": "de-DE" }, logger);
    getRegion();
    loadConfig({ "i18n.region": "en_US" }, logger);
    getRegion();
    expect(warnings).toHaveLength(1);
  });

  // @req FR:i18n/format.region.fallback.log
  it("bounds the values it remembers", () => {
    const { logger, warnings } = recordingLogger();
    for (let i = 0; i < 40; i++) {
      loadConfig({ "i18n.region": `bad_${i}` }, logger);
      getRegion();
    }
    expect(warnings).toHaveLength(40);
    loadConfig({ "i18n.region": "bad_39" }, logger);
    getRegion();
    expect(warnings).toHaveLength(40);
  });

  // @req FR:i18n/format.region.fallback.log
  it("logs nothing for a valid region", () => {
    const { logger, warnings } = recordingLogger();
    loadConfig({ "i18n.region": "de-DE" }, logger);
    expect(getRegion()).toBe("de-DE");
    expect(warnings).toEqual([]);
  });
});

describe("currency sign", () => {
  // @req FR:i18n/format.currency.small.sign.outermost
  it("keeps the sign outermost where the locale layout puts it inside", () => {
    loadConfig({ "i18n.region": "nl-NL" });
    _resetRegionCacheForTests();
    expect(formatCurrency(-42.5, "EUR")).toBe("€ -42,50");
    expect(formatCurrency(-0.003, "EUR")).toBe("-<€ 0,01");
  });
});
