// @vitest-environment jsdom
/// <reference lib="dom" />
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TestContext } from "../test/test-context.js";
import {
  BrowserEnvironment,
  ConfigExtension,
  ConfigSlots,
  type Config,
  type ConfigLogger,
  type Querystring,
  UserSettings,
} from "./index.js";

const YEAR = 2030;
const ACCOUNT_ID = "acct-1";
const STORAGE_KEY = `genesis.settings.user.${ACCOUNT_ID}`;

/** One record that the capture logger saw. */
interface LogRecord {
  source: string;
  action: string;
  actionModifier?: "warning" | "error";
  data?: unknown;
}

/** The telemetry lists of the test app. A product injects its own. */
const TELEMETRY = {
  traceableKeys: [
    "app.dock.design",
    "app.dock.explore",
    "app.survey.state",
    "app.querytimeout",
    "i18n.fiscalstart",
    "i18n.lang",
    "i18n.region",
    "logging.console",
    "logging.level",
    "app.experimental",
    "app.preview",
    "ui.theme",
    "app.excludedays",
  ],
  opaqueTailKeys: ["app.resume", "workspace"],
  valueSafeKeys: [
    "app.dock.design",
    "app.dock.explore",
    "i18n.lang",
    "i18n.region",
    "logging.console",
    "logging.level",
    "app.experimental",
    "app.preview",
    "ui.theme",
  ],
};

const captured: LogRecord[] = [];
/** Runs on every record, so a test can read state at the moment of the log call. */
let onRecord: ((record: LogRecord) => void) | undefined;

function capture(entry: LogRecord): void {
  captured.push(entry);
  onRecord?.(entry);
}

const captureLogger: ConfigLogger = {
  trace: (action, data) => capture({ source: "UserSettings", action, data }),
  warn: (action) =>
    capture({ source: "UserSettings", action, actionModifier: "warning" }),
  error: (action, error, data) =>
    capture({
      source: "UserSettings",
      action,
      actionModifier: "error",
      data: { ...data, error },
    }),
};

/** A UserSettings with no page, as on a server. */
function noPage(): UserSettings {
  return TestContext.create({
    year: YEAR,
    storage: localStorage,
    extensions: [
      new ConfigExtension({ userSettings: { logger: captureLogger } }),
    ],
  }).get(ConfigSlots.userSettings);
}

let settings: UserSettings;
let config: Config;
let query: Querystring;

// Each test builds a fresh Context, so no state leaks between tests.
beforeEach(() => {
  localStorage.clear();
  captured.length = 0;
  onRecord = undefined;
  const context = TestContext.create({
    year: YEAR,
    storage: localStorage,
    extensions: [
      new ConfigExtension({
        environment: new BrowserEnvironment(window),
        userSettings: {
          ...TELEMETRY,
          logger: captureLogger,
          persistError: (exception) => ({
            code: "UserSettingsPersistFailed",
            exception,
          }),
        },
      }),
    ],
  });
  settings = context.get(ConfigSlots.userSettings);
  config = context.get(ConfigSlots.config);
  query = context.get(ConfigSlots.querystring);
});

describe("UserSettings.load", () => {
  /**
   * @req FR:config-settings/user-load.@function
   * @req FR:config-settings/user-load.singleton
   */
  it("returns the same Dict instance on every call", () => {
    const a = settings.load();
    const b = settings.load();
    expect(a).toBe(b);
  });

  /**
   * @req FR:config-settings/user-load.store
   */
  it("returns empty dict when no hydrate has been called", () => {
    expect(settings.load()).toEqual({});
  });

  /**
   * @req FR:config-settings/user-load.store.unscoped
   */
  it("does NOT persist writes when no hydrate has been called (unscoped/in-memory only)", () => {
    settings.set("theme", "dark");
    expect(settings.load()["theme"]).toBe("dark");
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect(localStorage.getItem("genesis.settings.user")).toBeNull();
  });
});

describe("UserSettings.hydrate", () => {
  /**
   * @req FR:config-settings/user-load.hydrate
   * @req FR:config-settings/user-load.store
   */
  it("switches the live Dict to the user-scoped store and hydrates from it", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, settings: { theme: "dark", pagesize: 50 } }),
    );
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()["theme"]).toBe("dark");
    expect(settings.load()["pagesize"]).toBe(50);
  });

  /**
   * @req FR:config-settings/user-load.hydrate.no-seal
   */
  it("never hydrates a `$`-sealed key from storage, so this layer cannot create a seal", () => {
    // A seal outranks EVERY higher-priority provider and `lookup()` honors the
    // first one it finds walking low-to-high. localStorage is attacker-writable,
    // so hydrating a `$key` here would let planted state permanently pin any
    // value the static prod config doesn't already seal — and silently outrank
    // the querystring layer that legitimately overrides it.
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        v: 1,
        settings: {
          theme: "dark",
          "$app.locked": false,
          "$logging.level": "none",
        },
      }),
    );
    settings.hydrate(ACCOUNT_ID);

    const dict = settings.load();
    expect(dict["theme"]).toBe("dark");
    expect(dict["$app.locked"]).toBeUndefined();
    expect(dict["$logging.level"]).toBeUndefined();

    // And prove the seal never takes effect through the real layering.
    config.load([{ "app.locked": true }, dict, { "app.locked": false }]);
    expect(config.get("app.locked")).toBe("false");
  });

  /**
   * @req FR:config-settings/user-load.hydrate
   */
  it("emits the same singleton reference (mutates in place) so Config consumers see new values without reload", () => {
    const ref = settings.load();
    config.load([ref]);
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, settings: { theme: "dark" } }),
    );
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()).toBe(ref);
    expect(config.get("theme")).toBe("dark");
  });

  /**
   * @req FR:config-settings/user-load.hydrate
   * @req FR:config-settings/user-load.identity
   */
  it("clears stale keys from a previous account when rehydrating a new account", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, settings: { theme: "dark" } }),
    );
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()["theme"]).toBe("dark");

    const OTHER_ID = "acct-2";
    localStorage.setItem(
      `genesis.settings.user.${OTHER_ID}`,
      JSON.stringify({ v: 1, settings: { lang: "fr" } }),
    );
    settings.hydrate(OTHER_ID);
    expect(settings.load()["theme"]).toBeUndefined();
    expect(settings.load()["lang"]).toBe("fr");
  });

  /**
   * @req FR:config-settings/user-load.hydrate
   */
  it("hydrates to empty dict when no stored blob exists for the account", () => {
    settings.hydrate(ACCOUNT_ID);
    expect(settings.load()).toEqual({});
  });

  /**
   * @req FR:config-settings/user-load.hydrate
   */
  it("persists subsequent writes to the account-scoped key", () => {
    settings.hydrate(ACCOUNT_ID);
    settings.set("theme", "dark");
    const blob = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as {
      v: number;
      settings: Record<string, unknown>;
    };
    expect(blob["v"]).toBe(1);
    expect(blob["settings"]["theme"]).toBe("dark");
  });
});

describe("UserSettings.clear", () => {
  /**
   * @req FR:config-settings/user-load.signout
   */
  it("empties the live Dict in place and reverts to unscoped in-memory mode", () => {
    const ref = settings.load();
    settings.hydrate(ACCOUNT_ID);
    settings.set("theme", "dark");
    expect(settings.load()["theme"]).toBe("dark");

    settings.clear();
    expect(settings.load()).toBe(ref);
    expect(settings.load()["theme"]).toBeUndefined();

    // After clear, writes are in-memory only — must NOT touch localStorage.
    settings.set("newkey", "newvalue");
    expect(settings.load()["newkey"]).toBe("newvalue");
    expect(
      localStorage.getItem(`genesis.settings.user.${ACCOUNT_ID}`),
    ).not.toContain("newvalue");
  });

  /**
   * @req FR:config-settings/user-load.signout
   */
  it("preserves the localStorage blob (sign-out clears live state, not the persisted store)", () => {
    settings.hydrate(ACCOUNT_ID);
    settings.set("theme", "dark");
    settings.clear();
    expect(localStorage.getItem(STORAGE_KEY)).toContain("dark");
  });
});

describe("UserSettings.set", () => {
  beforeEach(() => {
    settings.hydrate(ACCOUNT_ID);
  });

  /**
   * @req FR:config-settings/user-write.@function
   * @req FR:config-settings/user-write.persist
   * @req FR:config-settings/user-load.store.format
   */
  it("writes to localStorage immediately", () => {
    settings.set("theme", "dark");
    const blob = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as {
      v: number;
      settings: Record<string, unknown>;
    };
    expect(blob["v"]).toBe(1);
    expect(blob["settings"]["theme"]).toBe("dark");
  });

  /**
   * @req FR:config-settings/user-write.live
   */
  it("updates the live dict so Config sees the value without reloading", () => {
    config.load([settings.load()]);
    settings.set("livetest-unique-key", "sentinel");
    expect(config.get("livetest-unique-key")).toBe("sentinel");
  });

  /**
   * @req FR:config-settings/user-write.normalize
   */
  it("normalizes key to lowercase", () => {
    settings.set("Theme", "dark");
    expect(settings.load()["theme"]).toBe("dark");
    expect(settings.load()["Theme"]).toBeUndefined();
  });

  /**
   * @req FR:config-settings/user-write.date-coerce
   */
  it("converts Date to ISO 8601 string", () => {
    const d = new Date(`${YEAR}-06-01T00:00:00.000Z`);
    settings.set("lastVisit", d);
    expect(settings.load()["lastvisit"]).toBe(`${YEAR}-06-01T00:00:00.000Z`);
  });

  /**
   * @req FR:config-settings/user-write.input
   */
  it("stores string value as-is", () => {
    settings.set("lang", "fr");
    expect(settings.load()["lang"]).toBe("fr");
  });

  /**
   * @req FR:config-settings/user-write.input
   */
  it("stores number value as-is", () => {
    settings.set("pageSize", 50);
    expect(settings.load()["pagesize"]).toBe(50);
  });

  /**
   * @req FR:config-settings/user-write.input
   */
  it("stores boolean value as-is", () => {
    settings.set("compactMode", true);
    expect(settings.load()["compactmode"]).toBe(true);
  });

  /**
   * @req FR:config-settings/user-write.error
   * @req FR:config-settings/user-write.error.silent
   */
  it("keeps in-memory value, and does not throw, when localStorage.setItem throws", () => {
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    try {
      // The storage failure MUST NOT surface to the caller...
      expect(() => settings.set("persistFail", "value")).not.toThrow();
      // ...and the value MUST still be live for this session.
      expect(settings.load()["persistfail"]).toBe("value");
    } finally {
      spy.mockRestore();
    }
  });

  /**
   * @req FR:config-settings/user-write.@event
   * @req FR:config-settings/user-write.error.notify
   */
  it("dispatches the persist-error event when localStorage.setItem throws", () => {
    const listener = vi.fn();
    window.addEventListener(UserSettings.persistErrorEvent, listener);
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    try {
      settings.set("persistFailNotify", "value");
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
      window.removeEventListener(UserSettings.persistErrorEvent, listener);
    }
  });

  /**
   * @req FR:config-settings/user-write.error.notify
   */
  it("does NOT dispatch the persist-error event on a successful write", () => {
    const listener = vi.fn();
    window.addEventListener(UserSettings.persistErrorEvent, listener);
    try {
      settings.set("persistOk", "value");
      expect(listener).not.toHaveBeenCalled();
    } finally {
      window.removeEventListener(UserSettings.persistErrorEvent, listener);
    }
  });

  // Mirrors the CHANGE_EVENT non-browser-env guard: a persist failure that
  // happens with no `window` (e.g. a non-DOM test/SSR context) must still
  // not throw, and emitPersistError()'s own guard must be the thing that
  // stops the dispatch attempt.
  /**
   * @req FR:config-settings/user-write.error.notify
   */
  it("skips dispatching the persist-error event when there is no page (non-browser env)", () => {
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    const server = noPage();
    server.hydrate(ACCOUNT_ID);
    try {
      expect(() => server.set("persistFailNonBrowser", "value")).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });
});

describe("UserSettings change events", () => {
  /**
   * Subscribes for the duration of `mutate()` and records, per dispatch, what a
   * listener resolving `Config` from the handler would actually see.
   *
   * Asserting `toHaveBeenCalled()` alone is too weak to enforce the contract: it
   * passes even if the event fires BEFORE the dict is mutated, which is the very
   * shape of the bug this feature exists to prevent (a consumer wakes up, re-reads
   * `Config`, and gets the stale value). Capturing the resolved value inside the
   * handler is what pins `FR:load.notify.ordering`; the returned array length is
   * what pins dispatch count.
   */
  function captureDispatches(key: string, mutate: () => void): unknown[] {
    const seen: unknown[] = [];
    const listener = (): void => {
      seen.push(config.get(key));
    };
    window.addEventListener(UserSettings.changeEvent, listener);
    try {
      mutate();
    } finally {
      window.removeEventListener(UserSettings.changeEvent, listener);
    }
    return seen;
  }

  // Hydrate lands AFTER first paint (the account resolves from inside the
  // UI tree), so a silent in-place mutation leaves every Config consumer
  // painted with the pre-sign-in default. The event is the only seam that tells
  // them to re-resolve — and it must carry the HYDRATED value, not the empty one.
  /**
   * @req FR:config-settings/user-load.@event
   * @req FR:config-settings/user-load.notify
   * @req FR:config-settings/user-load.notify.ordering
   * @req FR:config-settings/user-load.hydrate
   */
  it("hydrate dispatches exactly once, after the dict is filled", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, settings: { "ui.theme": "example-dark" } }),
    );
    config.load([{ "ui.theme": "auto" }, settings.load()]);

    const seen = captureDispatches("ui.theme", () =>
      settings.hydrate(ACCOUNT_ID),
    );

    // Exactly one dispatch, and the handler resolved the hydrated value — proving
    // the emit followed the mutation rather than preceding it.
    expect(seen).toEqual(["example-dark"]);
  });

  // Sign-out mirror: the dict is emptied, so a handler must already fall through
  // to the lower-priority provider (`auto`) rather than still see the old user's value.
  /**
   * @req FR:config-settings/user-load.@event
   * @req FR:config-settings/user-load.notify
   * @req FR:config-settings/user-load.notify.ordering
   * @req FR:config-settings/user-load.signout
   */
  it("clear dispatches exactly once, after the dict is emptied", () => {
    settings.hydrate(ACCOUNT_ID);
    settings.set("ui.theme", "example-dark");
    config.load([{ "ui.theme": "auto" }, settings.load()]);

    const seen = captureDispatches("ui.theme", () => settings.clear());

    expect(seen).toEqual(["auto"]);
  });

  // Boot with an empty persisted store: the Dict starts empty, nothing is
  // loaded, so hydrate() mutates nothing and must stay silent — otherwise every
  // subscriber re-renders on first paint for a change that never happened.
  /**
   * @req FR:config-settings/user-load.notify.silent
   * @req FR:config-settings/user-load.hydrate
   */
  it("hydrate of an empty store (nothing to load) dispatches nothing", () => {
    config.load([{ "ui.theme": "auto" }, settings.load()]);

    const seen = captureDispatches("ui.theme", () =>
      settings.hydrate(ACCOUNT_ID),
    );

    expect(seen).toEqual([]);
  });

  // clear() when the Dict is already empty/unscoped mutates nothing, so it must
  // stay silent — a redundant sign-out (or sign-out before any hydrate) must not
  // wake subscribers for a no-op.
  /**
   * @req FR:config-settings/user-load.notify.silent
   * @req FR:config-settings/user-load.signout
   */
  it("clear of an already-empty Dict dispatches nothing", () => {
    config.load([{ "ui.theme": "auto" }, settings.load()]);

    const seen = captureDispatches("ui.theme", () => settings.clear());

    expect(seen).toEqual([]);
  });

  /**
   * @req FR:config-settings/user-load.notify
   * @req FR:config-settings/user-load.notify.ordering
   */
  it("set dispatches exactly once, after the value is live in Config", () => {
    settings.hydrate(ACCOUNT_ID);
    config.load([{ "ui.theme": "auto" }, settings.load()]);

    const seen = captureDispatches("ui.theme", () =>
      settings.set("ui.theme", "example-dark"),
    );

    expect(seen).toEqual(["example-dark"]);
  });

  /**
   * @req FR:config-settings/user-load.notify
   * @req FR:config-settings/user-load.notify.ordering
   */
  it("delete dispatches exactly once, after the key falls through to the lower provider", () => {
    settings.hydrate(ACCOUNT_ID);
    settings.set("ui.theme", "example-dark");
    config.load([{ "ui.theme": "auto" }, settings.load()]);

    const seen = captureDispatches("ui.theme", () =>
      settings.delete("ui.theme"),
    );

    expect(seen).toEqual(["auto"]);
  });

  // The no-op guard: a delete that mutates nothing must stay silent, or every
  // subscriber re-renders for a change that never happened.
  /**
   * @req FR:config-settings/user-load.notify.silent
   * @req FR:config-settings/user-delete.unknown
   */
  it("delete of an unknown key dispatches nothing", () => {
    settings.hydrate(ACCOUNT_ID);
    config.load([{ "ui.theme": "auto" }, settings.load()]);

    const seen = captureDispatches("ui.theme", () =>
      settings.delete("never-set"),
    );

    expect(seen).toEqual([]);
  });

  /**
   * @req FR:config-settings/context.environment.none.user-settings
   */
  it("skips dispatching when there is no page (non-browser env)", () => {
    expect(() => noPage().set("nonBrowser", "x")).not.toThrow();
  });
});

describe("UserSettings.delete", () => {
  beforeEach(() => {
    // Scope to a user-specific store so `delete()` exercises the persisted
    // write path (mirrors the `UserSettings.set` block's setup).
    settings.hydrate(ACCOUNT_ID);
  });

  /**
   * @req FR:config-settings/user-delete.@function
   * @req FR:config-settings/user-delete.live
   * @req FR:config-settings/user-delete.input
   */
  it("removes the key from the live dict", () => {
    settings.set("theme", "dark");
    settings.delete("theme");
    expect(settings.load()["theme"]).toBeUndefined();
  });

  /**
   * @req FR:config-settings/user-delete.persist
   */
  it("removes the key from localStorage", () => {
    settings.set("theme", "dark");
    settings.delete("theme");
    const blob = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as {
      settings?: Record<string, unknown>;
    };
    expect(blob.settings?.["theme"]).toBeUndefined();
  });

  /**
   * @req FR:config-settings/user-delete.normalize
   */
  it("normalizes key to lowercase", () => {
    settings.set("theme", "dark");
    settings.delete("Theme");
    expect(settings.load()["theme"]).toBeUndefined();
  });

  /**
   * @req FR:config-settings/user-delete.unknown
   * @req FR:config-settings/user-load.notify.silent
   */
  it("is a true no-op for an unknown key — no throw, no localStorage write, no change event", () => {
    const before = localStorage.getItem(STORAGE_KEY);
    const setItemSpy = vi.spyOn(Storage.prototype, "setItem");
    const listener = vi.fn();
    window.addEventListener(UserSettings.changeEvent, listener);
    try {
      expect(() => settings.delete("never-set")).not.toThrow();
      expect(setItemSpy).not.toHaveBeenCalled();
      expect(listener).not.toHaveBeenCalled();
      expect(localStorage.getItem(STORAGE_KEY)).toBe(before);
    } finally {
      window.removeEventListener(UserSettings.changeEvent, listener);
      setItemSpy.mockRestore();
    }
  });

  /**
   * @req FR:config-settings/user-delete.live
   */
  it("lets lower-priority providers resume precedence after delete", () => {
    config.load([{ theme: "light" }, settings.load()]);
    settings.set("theme", "dark");
    expect(config.get("theme")).toBe("dark");
    settings.delete("theme");
    expect(config.get("theme")).toBe("light");
  });

  /**
   * @req FR:config-settings/user-delete.error
   * @req FR:config-settings/user-delete.error.silent
   */
  it("removes in-memory value, and does not throw, when localStorage write fails", () => {
    settings.set("persistFail", "value");
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    try {
      // The storage failure MUST NOT surface to the caller...
      expect(() => settings.delete("persistFail")).not.toThrow();
      // ...and the removal MUST still be live for this session.
      expect(settings.load()["persistfail"]).toBeUndefined();
    } finally {
      spy.mockRestore();
    }
  });

  /**
   * @req FR:config-settings/user-delete.error.notify
   */
  it("dispatches the persist-error event when the localStorage removal write fails", () => {
    settings.set("persistFailNotify", "value");
    const listener = vi.fn();
    window.addEventListener(UserSettings.persistErrorEvent, listener);
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    try {
      settings.delete("persistFailNotify");
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      spy.mockRestore();
      window.removeEventListener(UserSettings.persistErrorEvent, listener);
    }
  });
});

describe("UserSettings integration with Config pipeline", () => {
  /**
   * @req FR:config-settings/user-load.output
   * @req FR:config-settings/user-write.live
   */
  it("set value resolves through Config.get after pipeline load", () => {
    settings.hydrate(ACCOUNT_ID);
    config.load([{ theme: "light" }, settings.load()]);
    settings.set("theme", "dark");
    expect(config.get("theme")).toBe("dark");
  });

  /**
   * @req FR:config-settings/user-load.output
   */
  it("user setting does not override querystring provider above it", () => {
    settings.hydrate(ACCOUNT_ID);
    const qs: Record<string, string> = { theme: "forced" };
    config.load([{ theme: "light" }, settings.load(), qs]);
    settings.set("theme", "dark");
    expect(config.get("theme")).toBe("forced");
  });
});

describe("UserSettings observable traces", () => {
  /**
   * @req FR:config-settings/user-write.observable
   */
  it("set() emits its ChangeSetting trace before the in-memory dict changes", () => {
    const live = settings.load();
    const seenAtEmit: Array<unknown> = [];
    onRecord = (record) => {
      if (record.action === "ChangeSetting") seenAtEmit.push(live["i18n.lang"]);
    };

    settings.set("i18n.lang", "fr");

    expect(seenAtEmit).toEqual([undefined]);
    expect(live["i18n.lang"]).toBe("fr");
  });

  /**
   * @req FR:config-settings/user-write.observable.payload
   * @req FR:config-settings/user-write.observable.payload.shape
   */
  it("set() puts the reduced key and the value shape in the ChangeSetting trace", () => {
    settings.set("i18n.lang", "fr");
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record).toBeDefined();
    expect(record?.data).toMatchObject({
      key: "i18n.lang",
      shape: "string",
      value: "fr",
    });
  });

  // The dict and localStorage still get the full ISO string (`write.date-coerce`
  // governs storage, not telemetry) — only the trace payload is guarded. A
  // coerced Date lands under a key nobody allow-lists, so only its shape travels.
  /**
   * @req FR:config-settings/user-write.observable.payload
   * @req FR:config-settings/user-write.date-coerce
   */
  it("set() trace suppresses the coerced (ISO-string) value when input is a Date", () => {
    const d = new Date(`${YEAR}-06-15T12:34:56.000Z`);
    settings.set("i18n.lang", d);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record?.data).toEqual({
      key: "i18n.lang",
      shape: "string",
      length: 24,
    });
    expect(settings.load()["i18n.lang"]).toBe(`${YEAR}-06-15T12:34:56.000Z`);
  });

  // A boolean carries one bit — it cannot encode an identifier, so it needs no
  // key allow-list: it travels under a value-safe key...
  /**
   * @req FR:config-settings/user-write.observable.payload
   * @req FR:config-settings/user-write.observable.payload.value
   */
  it("set() trace carries a boolean value", () => {
    settings.set("logging.console", true);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record?.data).toEqual({
      key: "logging.console",
      shape: "boolean",
      value: true,
    });
  });

  // ...and under any other key too, since `telemetryValue` never gates a
  // boolean behind `VALUE_SAFE_KEYS`.
  /**
   * @req FR:config-settings/user-write.observable.payload
   */
  it("set() trace carries a boolean value under any key", () => {
    settings.set("observable-bool-key", true);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    // Not on TRACEABLE_KEYS/OPAQUE_TAIL_KEYS, so the key itself reduces to `*`
    // — but the boolean value still rides along.
    expect(record?.data).toEqual({ key: "*", shape: "boolean", value: true });
  });

  // A stored number may be a figure, an account number, or a resource
  // ordinal — no key earns an exception.
  /**
   * @req FR:config-settings/user-write.observable.payload
   */
  it("set() trace reports a number as shape only, never as a value", () => {
    settings.set("app.queryTimeout", 90);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record?.data).toEqual({ key: "app.querytimeout", shape: "number" });
  });

  /**
   * @req FR:config-settings/user-write.observable.payload
   */
  it.each([
    ["ui.theme", "example-dark"],
    ["i18n.lang", "fr"],
    ["i18n.region", "en-US"],
    ["logging.level", "Telemetry"],
  ])(
    "set() trace carries the enum value %s of allow-listed key %s",
    (key, value) => {
      settings.set(key, value);
      const record = captured.find(
        (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
      );
      expect(record?.data).toEqual({
        key,
        shape: "string",
        length: value.length,
        value,
      });
    },
  );

  /**
   * @req FR:config-settings/user-write.observable.payload
   */
  it.each([["dark"], ["fr"], ["en-US"], ["Telemetry"]])(
    "set() trace carries the enum-like value %s",
    (value) => {
      settings.set("ui.theme", value);
      const record = captured.find(
        (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
      );
      expect(record?.data).toEqual({
        key: "ui.theme",
        shape: "string",
        length: value.length,
        value,
      });
    },
  );

  /**
   * Every one of these is a legitimate enum-LOOKING
   * value — short, letter-bearing, no punctuation the shape test rejects — and
   * every one is a user-named resource identifier lifted from the user's own
   * data. A value-shape guard alone cannot tell them apart from `dark`;
   * only the KEY knows whether the vocabulary is ours or the user's. These
   * MUST be suppressed on a key nobody allow-listed.
   * @req FR:config-settings/user-write.observable.payload
   */
  it.each([
    ["team-alpha-prod"],
    ["host-alpha-01"],
    ["alpha-finance"],
    ["Alpha.Prod.Sub"],
    ["stalphateam"],
  ])(
    "set() trace suppresses identifier-shaped value %s on a non-allow-listed key",
    (value) => {
      settings.set("app.resume.state", value);
      const record = captured.find(
        (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
      );
      // `app.resume.state` falls under the OPAQUE_TAIL_KEYS family, so the
      // key itself reduces too — this must not leak the raw key OR the value.
      expect(record?.data).toEqual({
        key: "app.resume.*",
        shape: "string",
        length: value.length,
      });
      expect(JSON.stringify(record)).not.toContain(value);
    },
  );

  // Defense in depth: the allow-list says WHICH keys may speak, the shape test
  // still says WHAT they may say. An allow-listed key whose value arrives
  // off-vocabulary (hand-edited storage, a shared link, a future refactor that
  // widens the setting) is still suppressed.
  /**
   * @req FR:config-settings/user-write.observable.payload
   */
  it.each([
    ["https://alpha.data.example.net/Resource"],
    ["finance.lead@acme.example"],
    ["remind me why we changed this last quarter"],
    ["11112222-3333-4444-8555-666677778888"],
    // Dashless 32-char GUID: hex, letter-bearing, short enough to slip past a
    // naive length cap — the pure-hex guard must still suppress it.
    ["deadbeefdeadbeefdeadbeefdeadbeef"],
    // 16-char pure-hex value (below the 24-char length cap).
    ["feedface12345678"],
  ])(
    "set() trace suppresses off-shape value %s even on an allow-listed key",
    (value) => {
      settings.set("ui.theme", value);
      const record = captured.find(
        (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
      );
      expect(record?.data).toEqual({
        key: "ui.theme",
        shape: "string",
        length: value.length,
      });
      expect(JSON.stringify(record)).not.toContain(value);
    },
  );

  /**
   * The shape gate alone could never have covered this: a resource group or VM
   * name is a short punctuation-free value holding a letter, which is exactly
   * what an enum value looks like. Only membership tells them apart, so a
   * setting nobody listed sends neither its name nor its value.
   *
   * @req FR:config-settings/user-write.observable.key
   * @req FR:config-settings/user-write.observable.payload
   */
  it.each([["team-alpha-prod"], ["host-beta-01"]])(
    "set() sends neither the real key nor the value for an unlisted setting holding %s",
    (value) => {
      settings.set("resources.defaultScope", value);
      const record = captured.find(
        (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
      );
      expect(record?.data).toEqual({
        key: "*",
        shape: "string",
        length: value.length,
      });
      expect(JSON.stringify(record)).not.toContain(value);
    },
  );

  /**
   * Every setting whose value is allowed to travel, pinned one by one. A key
   * dropped from the value allow-list silently stops reporting; a key added to
   * it has to be added here too, which is where someone asks whether it should
   * be.
   *
   * @req FR:config-settings/user-write.observable.payload
   */
  it.each([
    ["app.dock.design", true],
    ["app.dock.explore", false],
    ["i18n.lang", "fr"],
    ["i18n.region", "CH"],
    ["logging.console", true],
    ["logging.level", "debug"],
    ["app.experimental", true],
    ["app.preview", false],
    ["ui.theme", "example-dark"],
  ])(
    "set() carries both key and value for the value-safe setting %s",
    (key, value) => {
      settings.set(key, value);
      const record = captured.find(
        (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
      );
      const expected: Record<string, unknown> = {
        key,
        shape: typeof value,
        value,
      };
      if (typeof value === "string") expected["length"] = value.length;
      expect(record?.data).toEqual(expected);
    },
  );

  // `Value` permits a number, so a value-safe setting can still be handed one.
  // Membership says the SETTING may report; the type check says this particular
  // value may not.
  /**
   * @req FR:config-settings/user-write.observable.payload
   * @req FR:config-settings/user-write.observable.payload.value
   */
  it("set() suppresses a numeric value even on a value-safe setting", () => {
    settings.set("logging.level", 3);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record?.data).toEqual({ key: "logging.level", shape: "number" });
  });

  /**
   * Listed by name so telemetry can group by them, but never with their value:
   * two hold a serialized blob, and the numeric ones hold figures no shape test
   * can clear (`telemetryValue` drops non-boolean, non-string values anyway).
   *
   * @req FR:config-settings/user-write.observable.payload
   */
  it.each([
    ["app.survey.state", '{"usageDays":3}'],
    ["app.queryTimeout", 300],
    ["i18n.fiscalStart", 4],
    ["app.excludeDays", 2],
  ])("set() carries the key but not the value for %s", (key, value) => {
    settings.set(key, value);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    const expected: Record<string, unknown> = {
      key: key.toLowerCase(),
      shape: typeof value,
    };
    if (typeof value === "string") expected["length"] = value.length;
    expect(record?.data).toEqual(expected);
  });

  /**
   * A saved state written under a key that embeds a resource host: a JSON
   * blob of filters and columns. Asserts the value never travels and the key's
   * host never reaches the logger, whatever shape the host takes.
   *
   * @req FR:config-settings/user-write.observable.payload
   */
  it.each([
    ["https://alpha.data.example.net", "alpha.data.example.net"],
    ["https://alpha.data.example.org", "alpha.data.example.org"],
    ["https://acme.internal", "acme.internal"],
  ])(
    "never leaks the saved state or its host-keyed setting name (%s)",
    (hostUri, host) => {
      const viewState = JSON.stringify({
        filters: [{ column: "ColumnA", values: ["team-alpha-prod"] }],
        columns: ["ColumnB"],
      });
      settings.set(`app.resume.${hostUri}`, viewState);
      const record = captured.find(
        (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
      );
      const emitted = JSON.stringify(record);
      expect(emitted).not.toContain("team-alpha-prod");
      expect(emitted).not.toContain("ColumnA");
      expect(emitted).not.toContain(host);
      expect(record?.data).toEqual({
        key: "app.resume.*",
        shape: "string",
        length: viewState.length,
      });
    },
  );

  // A plain `YYYY-MM-DD` calendar-date STRING (not a `Date` object routed
  // through the coercion above), written under a key nobody allow-listed —
  // exactly how a last-visit date setting is written. Neither key nor value
  // travels: this key reduces to `*` the same as any other unlisted setting.
  // As defense in depth, the date shape (no letters) would ALSO fail
  // `ENUM_LIKE_VALUE` were this key ever added to `VALUE_SAFE_KEYS` — but the
  // key allow-list is what actually protects it today, so this pins that.
  // Pinned here, at the shared gate every `set()` caller goes through, rather
  // than only in that one downstream consumer, so a regression is caught
  // regardless of which feature calls `set()` with a date-shaped value.
  /**
   * @req FR:config-settings/user-write.observable.payload
   */
  it("set() trace suppresses a YYYY-MM-DD calendar-date string", () => {
    settings.set("observable-visit-date-key", `${YEAR}-08-01`);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record?.data).toEqual({ key: "*", shape: "string", length: 10 });
  });

  /** The value that a ChangeSetting trace carries for `ui.theme`, a value-safe key. */
  function tracedThemeValue(value: string): unknown {
    captured.length = 0;
    settings.set("ui.theme", value);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    return (record?.data as { value?: string }).value;
  }

  /**
   * @req FR:config-settings/user-write.observable.payload.value
   * @req FR:config-settings/user-write.observable.payload.value.length
   */
  it("set() trace carries a 24-character enum-like value and drops a 25-character one", () => {
    expect(tracedThemeValue("x".repeat(24))).toBe("x".repeat(24));
    expect(tracedThemeValue("x".repeat(25))).toBeUndefined();
  });

  /** @req FR:config-settings/user-write.observable.payload.value.charset */
  it.each([["-dark"], [".dark"], ["_dark"]])(
    "set() trace drops the value %s that starts with a symbol",
    (value) => {
      expect(tracedThemeValue(value)).toBeUndefined();
    },
  );

  /** @req FR:config-settings/user-write.observable.payload.value.symbols */
  it.each([["dark mode"], ["a@b"], ["dark/blue"]])(
    "set() trace drops the value %s that holds a symbol",
    (value) => {
      expect(tracedThemeValue(value)).toBeUndefined();
    },
  );

  /** @req FR:config-settings/user-write.observable.payload.value.letter */
  it("set() trace drops a value with no letter", () => {
    expect(tracedThemeValue("12345")).toBeUndefined();
  });

  /** @req FR:config-settings/user-write.observable.payload.value.hex */
  it("set() trace drops a hex string of 16 characters and keeps one of 15", () => {
    expect(tracedThemeValue("feedface12345678")).toBeUndefined();
    expect(tracedThemeValue("feedface1234567")).toBe("feedface1234567");
  });

  /**
   * @req FR:config-settings/user-delete.observable
   * @req FR:config-settings/user-delete.observable.payload
   */
  // The regression this guard exists for: a view auto-saves per resource under
  // `app.resume.{host}`, so the raw key carried the user's resource host
  // to telemetry on every save — a resource-level identifier that must not leave.
  /**
   * @req FR:config-settings/user-write.observable.key
   */
  it("does not send the resource host embedded in a per-resource key", () => {
    const host = "https://alpha-prod.data.example.test";
    settings.set(`app.resume.${host}`, '{"state":"packed"}');
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record?.data).toEqual({
      key: "app.resume.*",
      shape: "string",
      length: '{"state":"packed"}'.length,
    });
    expect(JSON.stringify(record)).not.toContain("alpha-prod");
    expect(JSON.stringify(record)).not.toContain("data.example.net");
  });

  // A workspace saves per resource under `workspace.{host}` — the same shape, the same
  // leak if the family were not declared.
  /**
   * @req FR:config-settings/user-write.observable.key.family
   */
  it("reduces a per-resource workspace key to its family", () => {
    const host = "https://alpha-prod.data.example.test";
    settings.set(`workspace.${host}`, '{"s":[],"p":"P1M"}');
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record?.data).toEqual({
      key: "workspace.*",
      shape: "string",
      length: '{"s":[],"p":"P1M"}'.length,
    });
    expect(JSON.stringify(record)).not.toContain("alpha-prod");
  });

  /**
   * @req FR:config-settings/user-write.observable.key
   */
  it("keeps a listed key whole so settings stay groupable in telemetry", () => {
    settings.set("i18n.lang", "en-US");
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record?.data).toEqual({
      key: "i18n.lang",
      shape: "string",
      length: 5,
      value: "en-US",
    });
  });

  // Cutting the whole tail at the DECLARED prefix (rather than at the first
  // segment that looks wrong) is what makes the guard hold for tails whose
  // shape nothing recognizes — a bare host name is a run of ordinary short
  // words, and the downstream redactor misses it too.
  /**
   * @req FR:config-settings/user-write.observable.key
   * @req FR:config-settings/user-write.observable.key.family
   */
  it.each([
    ["app.resume.https://c.data.example.net", "app.resume.*"],
    ["app.resume.alpha.data.example.test", "app.resume.*"],
    ["app.resume", "app.resume.*"],
    ["pins.11111111-2222-3333-4444-555555555555.order", "*"],
    ["app.user@acme.example.alias", "*"],
    ["resources.team-alpha-prod", "*"],
    ["https://leading.example.com", "*"],
  ])("reduces %s to %s", (key, expected) => {
    settings.set(key, true);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect((record?.data as { key: string }).key).toBe(expected);
  });

  /**
   * @req FR:config-settings/user-delete.observable.payload
   * @req FR:config-settings/user-write.observable.key
   */
  it("reduces the key on the delete trace too", () => {
    const key = "app.resume.https://alpha-prod.data.example.test";
    settings.set(key, "x");
    captured.length = 0;
    settings.delete(key);
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record?.data).toEqual({ key: "app.resume.*", value: undefined });
    expect(JSON.stringify(record)).not.toContain("alpha-prod");
  });

  /**
   * @req FR:config-settings/user-delete.observable
   */
  it("delete() emits its ChangeSetting trace before the key leaves the in-memory dict", () => {
    const live = settings.load();
    settings.set("logging.level", "debug");
    const seenAtEmit: Array<unknown> = [];
    onRecord = (record) => {
      if (record.action === "ChangeSetting")
        seenAtEmit.push(live["logging.level"]);
    };

    settings.delete("logging.level");

    expect(seenAtEmit).toEqual(["debug"]);
    expect(live["logging.level"]).toBeUndefined();
  });

  /**
   * @req FR:config-settings/user-delete.observable.payload
   */
  it("delete() emits a ChangeSetting trace with value: undefined", () => {
    settings.set("logging.level", "debug");
    captured.length = 0; // discard the set() trace; only assert the delete one
    settings.delete("logging.level");
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record).toBeDefined();
    expect(record?.data).toMatchObject({ key: "logging.level" });
    expect((record?.data as { value?: unknown }).value).toBeUndefined();
  });

  /**
   * @req FR:config-settings/user-delete.observable.silent
   * @req FR:config-settings/user-delete.unknown
   */
  it("delete() on an unknown key emits NO trace (no-op path)", () => {
    settings.delete("observable-unknown-key");
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "ChangeSetting",
    );
    expect(record).toBeUndefined();
  });

  /**
   * A swallowed storage failure that logs nothing is indistinguishable from a
   * successful write — triage would never see the quota/ITP breakage. These
   * assert the error actually reaches the logging feature, which the
   * "value stays live / doesn't throw" tests above deliberately do not cover.
   */
  /**
   * @req FR:config-settings/user-write.error.log
   * @req FR:config-settings/user-write.error.mapped
   */
  it("set() logs an error when the localStorage write fails", () => {
    settings.hydrate(ACCOUNT_ID);
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    try {
      settings.set("log-on-persist-fail", "value");
    } finally {
      spy.mockRestore();
    }
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "PersistSetting",
    );
    expect(record).toBeDefined();
    expect(record?.actionModifier).toBe("error");
    expect((record?.data as { error?: { code?: string } })?.error?.code).toBe(
      "UserSettingsPersistFailed",
    );
  });

  /**
   * @req FR:config-settings/user-delete.error.log
   */
  it("delete() logs an error when the localStorage write fails", () => {
    settings.hydrate(ACCOUNT_ID);
    settings.set("log-on-delete-fail", "value");
    const spy = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation(() => {
        throw new Error("QuotaExceededError");
      });
    try {
      settings.delete("log-on-delete-fail");
    } finally {
      spy.mockRestore();
    }
    const record = captured.find(
      (r) => r.source === "UserSettings" && r.action === "DeleteSetting",
    );
    expect(record).toBeDefined();
    expect(record?.actionModifier).toBe("error");
    expect((record?.data as { error?: { code?: string } })?.error?.code).toBe(
      "UserSettingsPersistFailed",
    );
  });
});

describe("sealed logging.level", () => {
  const load = (
    search: string,
    defaults: Record<string, string> = {},
  ): void => {
    window.sessionStorage.clear();
    window.history.replaceState({}, "", search ? `/?${search}` : "/");
    config.load([
      defaults,
      settings.load({ "$logging.level": "Telemetry" }),
      query.load(),
    ]);
  };

  beforeEach(() => {
    settings.load({ "$logging.level": "Telemetry" });
  });

  afterEach(() => {
    window.sessionStorage.clear();
    window.history.replaceState({}, "", "/");
    config.load([]);
  });

  // Mutation check: drop the seal in set() and the link's Telemetry wins.
  /**
   * @req FR:config-settings/user-load.seal
   */
  it("keeps a saved opt-out when a link tries to raise it", () => {
    settings.set("logging.level", "None");
    load("logging.level=Telemetry");
    expect(config.get("logging.level")).toBe("None");
  });

  /**
   * @req FR:config-settings/user-load.seal
   */
  it("keeps a hydrated opt-out when a link tries to raise it", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, settings: { "logging.level": "None" } }),
    );
    settings.hydrate(ACCOUNT_ID);
    load("logging.level=Telemetry");
    expect(config.get("logging.level")).toBe("None");
  });

  /**
   * @req FR:config-settings/user-load.seal
   */
  it("lets the env default and a link work when nothing is saved", () => {
    load("", { "logging.level": "Logs" });
    expect(config.get("logging.level")).toBe("Logs");
    load("logging.level=None", { "logging.level": "Logs" });
    expect(config.get("logging.level")).toBe("None");
  });

  /**
   * @req FR:config-settings/user-load.seal
   */
  it("lifts the seal when the setting is cleared", () => {
    settings.set("logging.level", "None");
    settings.delete("logging.level");
    load("logging.level=Logs");
    expect(config.get("logging.level")).toBe("Logs");
  });

  // Mutation check: make load() replace sealedKeys unconditionally and both fail.
  /**
   * @req FR:config-settings/user-load.seal
   * @req FR:config-settings/user-load.input
   * @req FR:config-settings/user-load.seal.keep
   */
  it("keeps the seal when load() is called without arguments before set()", () => {
    settings.load();
    settings.set("logging.level", "None");
    load("logging.level=Telemetry");
    expect(config.get("logging.level")).toBe("None");
  });

  /**
   * @req FR:config-settings/user-load.seal
   * @req FR:config-settings/user-load.input
   * @req FR:config-settings/user-load.seal.keep
   */
  it("lets the user raise a hydrated opt-out after a no-argument load()", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ v: 1, settings: { "logging.level": "None" } }),
    );
    settings.hydrate(ACCOUNT_ID);
    settings.load();
    settings.set("logging.level", "Telemetry");
    load("");
    expect(config.get("logging.level")).toBe("Telemetry");
  });

  /**
   * @req FR:config-settings/user-load.seal
   * @req FR:config-settings/user-load.input
   */
  it("does not seal other keys", () => {
    settings.set("ui.theme", "dark");
    load("ui.theme=light");
    expect(config.get("ui.theme")).toBe("light");
  });

  // Regression: the `$`-mirror is derived (rebuilt from `sealedKeys` on every
  // hydrate), never read back from storage — persisting it too is just noise.
  // Mutation check: write `dict` instead of `persistableDict()` in `set()` and
  // this fails.
  /**
   * @req FR:config-settings/user-write.persist
   * @req FR:config-settings/user-load.seal.mirror
   */
  it("does not persist the `$`-sealed mirror key to localStorage", () => {
    settings.hydrate(ACCOUNT_ID);
    settings.set("logging.level", "None");
    const blob = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}") as {
      settings: Record<string, unknown>;
    };
    expect(blob.settings["logging.level"]).toBe("None");
    expect(blob.settings["$logging.level"]).toBeUndefined();
  });
});

describe("sealed keys are supplied by the caller", () => {
  afterEach(() => {
    window.sessionStorage.clear();
    window.history.replaceState({}, "", "/");
    config.load([]);
  });

  /**
   * @req FR:config-settings/user-load.seal
   * @req FR:config-settings/user-load.input
   */
  it("seals any key passed to load and no other", () => {
    settings.load({ "$Ui.Theme": "light", "logging.level": "Telemetry" });
    settings.set("ui.theme", "dark");
    settings.set("logging.level", "None");
    window.history.replaceState(
      {},
      "",
      "/?ui.theme=light&logging.level=Telemetry",
    );
    config.load([
      settings.load({ "$Ui.Theme": "light", "logging.level": "Telemetry" }),
      query.load(),
    ]);
    expect(config.get("ui.theme")).toBe("dark");
    expect(config.get("logging.level")).toBe("Telemetry");
  });
});
