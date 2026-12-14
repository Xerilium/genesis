// @vitest-environment jsdom
/// <reference lib="dom" />
import { beforeEach, describe, expect, it } from "vitest";
import type { KeyValueStore } from "../context/key-value-store.js";
import { TestContext } from "../test/test-context.js";
import {
  BrowserEnvironment,
  ConfigExtension,
  ConfigSlots,
  type UserSettings,
} from "./index.js";

const YEAR = 2030;
const ACCOUNT_ID = "acct-1";
const STORAGE_KEY = `genesis.settings.user.${ACCOUNT_ID}`;

/** One record that the capture logger saw. */
interface LogRecord {
  source: string;
  action: string;
  actionModifier?: "warning" | "error";
}

const captured: LogRecord[] = [];

let settings: UserSettings;

function create(storage: KeyValueStore): UserSettings {
  return TestContext.create({
    year: YEAR,
    storage,
    extensions: [
      new ConfigExtension({
        environment: new BrowserEnvironment(window),
        userSettings: {
          logger: {
            trace: () => undefined,
            warn: (action) =>
              void captured.push({
                source: "UserSettings",
                action,
                actionModifier: "warning",
              }),
            error: () => undefined,
          },
        },
      }),
    ],
  }).get(ConfigSlots.userSettings);
}

// Each test builds a fresh Context, so no state leaks between tests.
beforeEach(() => {
  localStorage.clear();
  captured.length = 0;
  settings = create(localStorage);
});

describe("UserSettings hydration via hydrate(accountKey)", () => {
  /**
   * @req FR:config-settings/user-load.store
   * @req FR:config-settings/user-load.hydrate
   * @req FR:config-settings/user-load.hydrate.normalize
   */
  it("lowercases hydrated keys so Config.lookup() (which lowercases) resolves them", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, settings: { Theme: "dark", PageSize: 50 } }),
    );
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()["theme"]).toBe("dark");
    expect(settings.load()["pagesize"]).toBe(50);
    expect(settings.load()["Theme"]).toBeUndefined();
    expect(settings.load()["PageSize"]).toBeUndefined();
  }, 10_000);

  /**
   * @req FR:config-settings/user-load.hydrate
   * @req FR:config-settings/user-load.store.format
   */
  it("hydrates dict from versioned { v, settings } blob on hydrate", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        v: 1,
        settings: { theme: "dark", pagesize: 50, compact: true },
      }),
    );
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()["theme"]).toBe("dark");
    expect(settings.load()["pagesize"]).toBe(50);
    expect(settings.load()["compact"]).toBe(true);
  });

  /**
   * @req FR:config-settings/user-load.hydrate
   * @req FR:config-settings/user-load.store.format
   */
  it("ignores a stored blob that has no version", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ theme: "dark", pagesize: 50 }),
    );
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()).toEqual({});
  });

  /**
   * @req FR:config-settings/user-load.hydrate
   * @req FR:config-settings/user-load.hydrate.primitive
   */
  it("ignores non-primitive values in stored JSON", async () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        v: 1,
        settings: { valid: "yes", obj: { nested: true }, arr: [1, 2] },
      }),
    );
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()["valid"]).toBe("yes");
    expect(settings.load()["obj"]).toBeUndefined();
    expect(settings.load()["arr"]).toBeUndefined();
  });

  /**
   * @req FR:config-settings/user-load.hydrate
   */
  it("starts with empty dict when localStorage entry is corrupt JSON", async () => {
    localStorage.setItem(STORAGE_KEY, "not-json{{{");
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()).toEqual({});
  });

  describe("unreadable stored settings", () => {
    /**
     * @req FR:config-settings/user-load.hydrate.unreadable
     */
    it("logs one warning that carries no stored content when the JSON is corrupt", async () => {
      localStorage.setItem(STORAGE_KEY, "not-json{{{ secret-marker");
      settings.hydrate(ACCOUNT_ID);
      const warnings = captured.filter((r) => r.actionModifier === "warning");
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toMatchObject({
        source: "UserSettings",
        action: "HydrateSettings",
      });
      expect(JSON.stringify(warnings[0])).not.toContain("secret-marker");
    });

    /**
     * @req FR:config-settings/user-load.hydrate.unreadable
     */
    it("logs nothing when the stored settings parse", async () => {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ v: 1, settings: { theme: "dark" } }),
      );
      settings.hydrate(ACCOUNT_ID);
      expect(
        captured.filter((r) => r.actionModifier === "warning"),
      ).toHaveLength(0);
    });
  });

  /**
   * @req FR:config-settings/user-load.hydrate
   */
  it("starts with empty dict when versioned blob is missing the settings field", async () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ v: 1 }));
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()).toEqual({});
  });

  /**
   * @req FR:config-settings/user-load.hydrate.unreadable
   */
  it("returns empty dict when the storage cannot be read on hydrate", () => {
    const blocked: KeyValueStore = {
      getItem: () => {
        throw new Error("SecurityError");
      },
      setItem: () => undefined,
      removeItem: () => undefined,
    };
    const unreadable = create(blocked);
    unreadable.hydrate(ACCOUNT_ID);
    expect(unreadable.load()).toEqual({});
    expect(captured.filter((r) => r.actionModifier === "warning")).toHaveLength(
      1,
    );
  });
});
