import { describe, it, expect, beforeEach } from "vitest";
import type { Module } from "i18next";
import { configureI18n, getConfigReader, getI18nLogger } from "./runtime";
import { initI18n } from "./i18n";
import { resetActiveI18n } from "./activeI18n";
import { getRegion } from "./format";
import { loadConfig, recordingLogger } from "./test/config";

const en = { App: { title: "Sample app" } };

beforeEach(() => {
  configureI18n();
  resetActiveI18n();
});

describe("configureI18n", () => {
  // @req FR:i18n/runtime.@function
  // @req FR:i18n/runtime.input
  it("routes settings and warnings to the supplied reader and logger", () => {
    const { logger, warnings } = recordingLogger();
    loadConfig(
      {
        "i18n.region": "de-DE",
        "i18n.fiscalStart": 7,
        "i18n.enablePseudoLoc": true,
      },
      logger,
    );

    const config = getConfigReader();
    expect(config.get("i18n.region")).toBe("de-DE");
    expect(config.getNumber("i18n.fiscalStart")).toBe(7);
    expect(config.isEnabled("i18n.enablePseudoLoc")).toBe(true);
    expect(config.get("i18n.lang")).toBeUndefined();
    expect(config.getNumber("i18n.missing")).toBeUndefined();

    getI18nLogger().warn("i18n", "Sample", { a: 1 });
    expect(warnings).toEqual([
      { source: "i18n", code: "Sample", context: { a: 1 } },
    ]);
  });

  // @req FR:i18n/runtime.default
  it("leaves every setting unset and drops warnings when nothing is supplied", () => {
    const config = getConfigReader();
    expect(config.get("i18n.region")).toBeUndefined();
    expect(config.isEnabled("i18n.enablePseudoLoc")).toBe(false);
    expect(config.getNumber("i18n.fiscalStart")).toBeUndefined();
    expect(() => getI18nLogger().warn("i18n", "Sample")).not.toThrow();
    expect(getRegion()).toBe("en-US");
  });

  // @req FR:i18n/runtime.default
  it("resets an omitted part to its default", () => {
    loadConfig({ "i18n.region": "de-DE" });
    configureI18n({});
    expect(getConfigReader().get("i18n.region")).toBeUndefined();
  });
});

describe("initI18n wiring", () => {
  // @req FR:i18n/runtime.init
  it("applies the config and logger options through configureI18n", async () => {
    const { logger, warnings } = recordingLogger();
    const config = {
      get: (key: string) => (key === "i18n.lang" ? "fr" : undefined),
      isEnabled: () => false,
      getNumber: () => undefined,
    };
    await initI18n({ en, config, logger, loadLanguage: async () => null });
    expect(getConfigReader()).toBe(config);
    expect(getI18nLogger()).toBe(logger);
    expect(warnings.map((w) => w.code)).toEqual(["CatalogMissing"]);
  });

  // @req FR:i18n/runtime.init
  it("keeps the reader and logger it already holds when the options omit them", async () => {
    const { logger } = recordingLogger();
    loadConfig({ "i18n.lang": "en" }, logger);
    const reader = getConfigReader();
    await initI18n({ en });
    expect(getConfigReader()).toBe(reader);
    expect(getI18nLogger()).toBe(logger);
  });

  // @req FR:i18n/runtime.init
  it("replaces only the part the options supply", async () => {
    const { logger } = recordingLogger();
    loadConfig({ "i18n.lang": "en" });
    const reader = getConfigReader();
    await initI18n({ en, logger });
    expect(getConfigReader()).toBe(reader);
    expect(getI18nLogger()).toBe(logger);

    const config = {
      get: () => undefined,
      isEnabled: () => false,
      getNumber: () => undefined,
    };
    await initI18n({ en, config });
    expect(getConfigReader()).toBe(config);
    expect(getI18nLogger()).toBe(logger);
  });

  // @req FR:i18n/runtime.framework
  it("installs each plugin it receives on the instance", async () => {
    let installed: unknown;
    const plugin = {
      type: "3rdParty",
      init(instance: unknown) {
        installed = instance;
      },
    } as Module;
    const i18n = await initI18n({ en, use: [plugin] });
    expect(installed).toBe(i18n);
  });
});
