// @vitest-environment jsdom
/// <reference lib="dom" />
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Context } from "../context/context.js";
import { TestContext } from "../test/test-context.js";
import {
  BrowserEnvironment,
  ConfigExtension,
  ConfigSlots,
  type Config,
  type Dict,
  type DomainConfig,
  type Querystring,
} from "./index.js";

const YEAR = 2030;

let config: Config;
let query: Querystring;
let domain: DomainConfig;

// Each test builds a fresh Context, so no state leaks between tests.
beforeEach(() => {
  const context = TestContext.create({
    year: YEAR,
    extensions: [
      new ConfigExtension({
        environment: new BrowserEnvironment(window),
        querystring: { persistKeys: ["debug"] },
      }),
    ],
  });
  config = context.get(ConfigSlots.config);
  query = context.get(ConfigSlots.querystring);
  domain = context.get(ConfigSlots.domainConfig);
});

/** A Context with no page, as on a server. */
function noPage(): Context {
  return TestContext.create({
    year: YEAR,
    extensions: [new ConfigExtension()],
  });
}

function setSearch(search: string): void {
  window.history.replaceState({}, "", search ? `/?${search}` : "/");
}

describe("Config", () => {
  beforeEach(() => {
    setSearch("");
    config.load([{}]);
  });

  /**
   * @req FR:config-settings/load.@function
   * @req FR:config-settings/load.stack
   * @req FR:config-settings/load.input
   */
  it("replaces the provider stack on each load call", () => {
    config.load([{ appName: "First" }]);
    config.load([{ appName: "Second" }]);
    expect(config.get("appName")).toBe("Second");
  });

  /**
   * @req FR:config-settings/load.normalize
   */
  it("normalizes keys to lowercase on load", () => {
    config.load([{ AppName: "Genesis" }]);
    expect(config.get("appname")).toBe("Genesis");
    // Normalized, not duplicated: the original-case key does not linger beside the lowercase one.
    expect(config.export()).toEqual([{ key: "appname", value: "Genesis" }]);
  });

  /**
   * @req FR:config-settings/load.input
   */
  it("preserves provider dict references so post-load mutations are visible", () => {
    const live: Record<string, string | number | boolean> = {};
    config.load([live]);
    live["fresh-key-never-set-elsewhere"] = "alive";
    expect(config.get("fresh-key-never-set-elsewhere")).toBe("alive");
  });

  /**
   * @req FR:config-settings/read.unknown
   */
  it("does not match inherited Object.prototype keys", () => {
    config.load([{}]);
    expect(config.get("toString")).toBe("");
    expect(config.get("constructor")).toBe("");
    expect(config.get("hasOwnProperty")).toBe("");
  });

  /**
   * @req FR:config-settings/read.layering
   * @req FR:config-settings/read.@function.get
   * @req FR:config-settings/read.input
   * @req FR:config-settings/read.output
   */
  it("returns the value from the single provider", () => {
    config.load([{ appName: "Genesis" }]);
    expect(config.get("appName")).toBe("Genesis");
  });

  /**
   * @req FR:config-settings/read.layering
   * @req FR:config-settings/$dict
   */
  it("higher-priority provider overrides lower-priority provider", () => {
    config.load([{ refreshSec: 60 }, { refreshSec: 5 }]);
    expect(config.getNumber("refreshSec")).toBe(5);
  });

  /**
   * @req FR:config-settings/read.layering
   */
  it("querystring provider overrides env provider", () => {
    setSearch("refreshSec=10");
    config.load([{ refreshSec: 60 }, { refreshSec: 5 }, query.load()]);
    expect(config.getNumber("refreshSec")).toBe(10);
  });

  /**
   * @req FR:config-settings/read.layering
   */
  it("uses the env dict passed in directly without selecting one internally", () => {
    config.load([{ brand: "Default" }, { brand: "EnvBrand" }]);
    expect(config.get("brand")).toBe("EnvBrand");
  });

  /**
   * @req FR:config-settings/read.sealed
   * @req FR:config-settings/read.sealed.prefix
   */
  it("sealed key in lower provider blocks higher provider from overriding", () => {
    config.load([{ $apiKey: "baked" }, { apiKey: "higher" }]);
    expect(config.get("apiKey")).toBe("baked");
  });

  /**
   * @req FR:config-settings/read.sealed
   * @req FR:config-settings/read.sealed.prefix
   */
  it("sealed key in higher provider also seals the value", () => {
    config.load([{ apiKey: "lower" }, { $apiKey: "sealed-higher" }]);
    expect(config.get("apiKey")).toBe("sealed-higher");
  });

  /**
   * @req FR:config-settings/read.sealed
   */
  it("unsealed key in higher provider overrides lower when no seal exists", () => {
    config.load([{ appName: "Low" }, { appName: "High" }]);
    expect(config.get("appName")).toBe("High");
  });

  /**
   * @req FR:config-settings/read.native-storage
   */
  it("preserves native boolean true without coercion at storage", () => {
    config.load([{ debugPanel: true }]);
    expect(config.isEnabled("debugPanel")).toBe(true);
  });

  /**
   * @req FR:config-settings/read.native-storage
   */
  it("preserves native boolean false without coercion at storage", () => {
    config.load([{ debugPanel: false }]);
    expect(config.isEnabled("debugPanel")).toBe(false);
  });

  /**
   * @req FR:config-settings/read.native-storage
   * @req FR:config-settings/$value
   */
  it("preserves native number without coercion at storage", () => {
    config.load([{ refreshSec: 60 }]);
    expect(config.getNumber("refreshSec")).toBe(60);
  });

  /**
   * @req FR:config-settings/read.normalize
   */
  it("resolves keys case-insensitively", () => {
    config.load([{ appName: "Genesis" }]);
    expect(config.get("AppName")).toBe("Genesis");
    expect(config.get("APPNAME")).toBe("Genesis");
  });

  /**
   * @req FR:config-settings/read.normalize
   * @req FR:config-settings/querystring.parse.normalize
   */
  it("normalizes querystring keys to lowercase", () => {
    setSearch("AppName=Overridden");
    config.load([{ appName: "Genesis" }, query.load()]);
    expect(config.get("appName")).toBe("Overridden");
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get
   */
  it("get coerces number to string", () => {
    config.load([{ timeout: 30 }]);
    expect(config.get("timeout")).toBe("30");
  });

  /**
   * @req FR:config-settings/read.@function.get-number
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-number
   */
  it("getNumber passes native number through", () => {
    config.load([{ timeout: 30 }]);
    expect(config.getNumber("timeout")).toBe(30);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-number
   * @req FR:config-settings/read.coerce.get-number.string
   */
  it("getNumber coerces numeric string", () => {
    config.load([{ timeout: "42" }]);
    expect(config.getNumber("timeout")).toBe(42);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-number
   * @req FR:config-settings/read.coerce.get-number.boolean
   */
  it("getNumber coerces boolean true to 1", () => {
    config.load([{ flag: true }]);
    expect(config.getNumber("flag")).toBe(1);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-number
   * @req FR:config-settings/read.coerce.get-number.boolean
   */
  it("getNumber coerces boolean false to 0", () => {
    config.load([{ flag: false }]);
    expect(config.getNumber("flag")).toBe(0);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-number
   * @req FR:config-settings/read.coerce.get-number.non-finite
   */
  it("getNumber returns 0 for non-finite coercion", () => {
    config.load([{ bad: "notanumber" }]);
    expect(config.getNumber("bad")).toBe(0);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-number
   * @req FR:config-settings/read.coerce.get-number.non-finite
   */
  it("getNumber returns 0 for non-finite native number (Infinity)", () => {
    config.load([{ bad: Number.POSITIVE_INFINITY }]);
    expect(config.getNumber("bad")).toBe(0);
  });

  /**
   * @req FR:config-settings/read.@function.get-date
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-date
   */
  it("getDate parses a valid ISO date string", () => {
    config.load([{ launchDate: `${YEAR}-06-01` }]);
    const d = config.getDate("launchDate");
    expect(d).toBeInstanceOf(Date);
    expect(d?.getUTCFullYear()).toBe(YEAR);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-date
   */
  it("getDate returns undefined for an invalid date string", () => {
    config.load([{ launchDate: "not-a-date" }]);
    expect(config.getDate("launchDate")).toBeUndefined();
  });

  /**
   * @req FR:config-settings/read.@function.is-enabled
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.is-enabled
   */
  it("isEnabled returns true for native boolean true", () => {
    config.load([{ flag: true }]);
    expect(config.isEnabled("flag")).toBe(true);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.is-enabled
   */
  it("isEnabled returns false for native boolean false", () => {
    config.load([{ flag: false }]);
    expect(config.isEnabled("flag")).toBe(false);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.is-enabled
   */
  it('isEnabled returns true for string "true"', () => {
    config.load([{ flag: "true" }]);
    expect(config.isEnabled("flag")).toBe(true);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.is-enabled
   */
  it('isEnabled is case-insensitive on string "true"', () => {
    config.load([{ flag: "TRUE" }]);
    expect(config.isEnabled("flag")).toBe(true);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.is-enabled
   */
  it("isEnabled returns false for non-zero number", () => {
    config.load([{ count: 1 }]);
    expect(config.isEnabled("count")).toBe(false);
  });

  /**
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.is-enabled
   */
  it('isEnabled returns false for non-empty string other than "true"', () => {
    config.load([{ brand: "Acme" }]);
    expect(config.isEnabled("brand")).toBe(false);
  });

  /**
   * @req FR:config-settings/read.unknown
   */
  it('get returns "" for unknown key without throwing', () => {
    expect(() => config.get("missing")).not.toThrow();
    expect(config.get("missing")).toBe("");
  });

  /**
   * @req FR:config-settings/read.unknown
   */
  it("getNumber returns 0 for unknown key", () => {
    expect(config.getNumber("missing")).toBe(0);
  });

  /**
   * @req FR:config-settings/read.unknown
   */
  it("isEnabled returns false for unknown key", () => {
    expect(config.isEnabled("missing")).toBe(false);
  });

  /**
   * @req FR:config-settings/read.unknown
   */
  it("getDate returns undefined for unknown key", () => {
    expect(config.getDate("missing")).toBeUndefined();
  });

  it("querystring entries for unknown keys are readable via get", () => {
    setSearch("newKey=hello");
    config.load([{}, query.load()]);
    expect(config.get("newKey")).toBe("hello");
  });

  /**
   * @req FR:config-settings/read.@function.export
   * @req FR:config-settings/read.export
   */
  it("export returns every effective key/value pair sorted by key", () => {
    // Keys arrive out of order, so only a real sort can produce alpha, beta, gamma.
    config.load([
      { gamma: true, beta: 1 },
      { alpha: "a" },
      { alpha: "override" },
    ]);
    const out = config.export();
    expect(out).toEqual([
      { key: "alpha", value: "override" },
      { key: "beta", value: 1 },
      { key: "gamma", value: true },
    ]);
  });

  /**
   * @req FR:config-settings/read.@function.export
   * @req FR:config-settings/read.export
   * @req FR:config-settings/read.export.sealed
   */
  it("export surfaces sealed keys under their unprefixed name", () => {
    config.load([{ $sealed: "lower-wins" }, { sealed: "ignored" }]);
    const out = config.export();
    expect(out).toEqual([{ key: "sealed", value: "lower-wins" }]);
  });

  /**
   * @req FR:config-settings/read.@function.export
   */
  it("export returns empty array when no providers are loaded", () => {
    config.load([]);
    expect(config.export()).toEqual([]);
  });

  /**
   * @req FR:config-settings/read.@function.export
   */
  it("export omits a key whose effective value resolves to undefined", () => {
    // A provider can carry a key with an explicit `undefined` value; `Object.keys`
    // still lists it, but `lookup` resolves to undefined, so the snapshot skips it
    // rather than emitting a `{ key, value: undefined }` pair.
    config.load([{ ghost: undefined, real: "kept" } as unknown as Dict]);
    expect(config.export()).toEqual([{ key: "real", value: "kept" }]);
  });

  /**
   * @req FR:config-settings/read.@function.is-sealed
   * @req FR:config-settings/read.sealed-check
   */
  it("isSealed returns true when a loaded provider declares the key sealed", () => {
    config.load([{ $apiKey: "baked" }]);
    expect(config.isSealed("apiKey")).toBe(true);
  });

  /**
   * @req FR:config-settings/read.@function.is-sealed
   * @req FR:config-settings/read.sealed-check
   */
  it("isSealed returns false for an unsealed key, even when a value is set", () => {
    config.load([{ appName: "Genesis" }]);
    expect(config.isSealed("appName")).toBe(false);
  });

  /**
   * @req FR:config-settings/read.@function.is-sealed
   * @req FR:config-settings/read.sealed-check
   */
  it("isSealed returns false for a key that is not present in any provider", () => {
    expect(config.isSealed("neverDeclared")).toBe(false);
  });

  /**
   * @req FR:config-settings/read.@function.is-sealed
   * @req FR:config-settings/read.sealed-check
   */
  it("isSealed is case-insensitive, matching lookup()", () => {
    config.load([{ $ApiKey: "baked" }]);
    expect(config.isSealed("apikey")).toBe(true);
  });

  /**
   * @req FR:config-settings/read.@function.is-sealed
   * @req FR:config-settings/read.sealed-check
   */
  it("isSealed finds a seal declared at a higher-priority provider too", () => {
    config.load([{ apiKey: "lower" }, { $apiKey: "sealed-higher" }]);
    expect(config.isSealed("apiKey")).toBe(true);
  });
});

describe("querystring", () => {
  beforeEach(() => {
    setSearch("");
    window.sessionStorage.clear();
  });

  /**
   * @req FR:config-settings/querystring.@function
   * @req FR:config-settings/querystring.parse
   * @req FR:config-settings/querystring.input
   */
  it("parses ?key=value into a flat dict", () => {
    setSearch("brand=Acme");
    expect(query.load()).toEqual({ brand: "Acme" });
  });

  /**
   * @req FR:config-settings/querystring.parse
   */
  it("parses bare flag without =value as boolean true", () => {
    setSearch("debugPanel");
    expect(query.load()).toEqual({ debugpanel: true });
  });

  /**
   * @req FR:config-settings/querystring.parse
   */
  it('parses ?key=true as string "true"', () => {
    setSearch("debugPanel=true");
    const qs = query.load();
    expect(qs["debugpanel"]).toBe("true");
  });

  /**
   * @req FR:config-settings/querystring.output
   */
  it("returns Record<string, string | boolean>", () => {
    setSearch("flag&name=Gen");
    const qs = query.load();
    expect(typeof qs["flag"]).toBe("boolean");
    expect(typeof qs["name"]).toBe("string");
  });

  /**
   * @req FR:config-settings/querystring.parse
   * @req FR:config-settings/querystring.parse.malformed
   */
  it("skips a key whose percent-decoding throws URIError instead of wedging boot", () => {
    setSearch("%E0%A4=value&good=ok");
    expect(query.load()).toEqual({ good: "ok" });
  });

  /**
   * @req FR:config-settings/querystring.parse
   * @req FR:config-settings/querystring.parse.malformed
   */
  it("skips a value whose percent-decoding throws URIError instead of wedging boot", () => {
    setSearch("bad=%E0%A4&good=ok");
    expect(query.load()).toEqual({ good: "ok" });
  });

  /**
   * @req FR:config-settings/querystring.@function
   * @req FR:config-settings/context.environment.none.querystring
   */
  it("returns empty dict when there is no page (non-browser env)", () => {
    expect(noPage().get(ConfigSlots.querystring).load()).toEqual({});
  });

  /**
   * @req FR:config-settings/querystring.persist
   * @req FR:config-settings/querystring.persist.namespaced
   * @req FR:config-settings/querystring.persist.set
   * @req FR:config-settings/querystring.persist.prefix
   */
  it("mirrors every NAMESPACED URL param into per-tab sessionStorage", () => {
    setSearch("app.topbar=hero&app.shell=true&random.thing=42");
    const qs = query.load();
    expect(qs["app.topbar"]).toBe("hero");
    expect(qs["app.shell"]).toBe("true");
    expect(qs["random.thing"]).toBe("42");
    // Storage round-trip happened, so a subsequent call with no URL
    // params returns the same values.
    setSearch("");
    expect(query.load()).toEqual({
      "app.topbar": "hero",
      "app.shell": "true",
      "random.thing": "42",
    });
  });

  /**
   * @req FR:config-settings/querystring.persist.namespaced.current-load
   */
  it("returns a NON-namespaced param for this load but never persists it", () => {
    setSearch("v=packed-share-payload");
    // Present for the load that carried it — a caller reading it from the URL
    // still sees it through the provider.
    expect(query.load()["v"]).toBe("packed-share-payload");
    // ...but it did NOT reach storage, so the next in-tab navigation is clean.
    setSearch("");
    expect(query.load()["v"]).toBeUndefined();
  });

  /**
   * @req FR:config-settings/querystring.persist.namespaced
   */
  it("persists namespaced keys while dropping non-namespaced ones in the same URL", () => {
    setSearch("i18n.region=en-GB&v=payload");
    query.load();
    setSearch("");
    expect(query.load()).toEqual({ "i18n.region": "en-GB" });
  });

  /**
   * @req FR:config-settings/querystring.persist.opt-in
   */
  it("persists `debug` even though it is not namespaced (declared opt-in)", () => {
    setSearch("debug=hide");
    expect(query.load()["debug"]).toBe("hide");
    setSearch("");
    expect(query.load()["debug"]).toBe("hide");
  });

  // A non-namespaced param is never mirrored, so it cannot outlive its own load
  // — the property a one-time share payload depends on.
  /**
   * @req FR:config-settings/querystring.persist.transient
   */
  it("does not let a non-namespaced param outlive the load that carried it", () => {
    setSearch("v=first");
    query.load();
    setSearch("v=second");
    expect(query.load()["v"]).toBe("second");
    setSearch("");
    expect(query.load()["v"]).toBeUndefined();
  });

  // The CLEAR sentinel still has to work for an opt-in key, since that is the
  // only non-namespaced key that can be in storage to begin with.
  /**
   * @req FR:config-settings/querystring.persist.clear
   * @req FR:config-settings/querystring.persist.opt-in
   */
  it("clears a persisted opt-in key via the ?key= sentinel", () => {
    setSearch("debug=hide");
    query.load();
    setSearch("debug=");
    expect(query.load()["debug"]).toBeUndefined();
    setSearch("");
    expect(query.load()["debug"]).toBeUndefined();
  });

  /**
   * @req FR:config-settings/querystring.persist
   * @req FR:config-settings/querystring.persist.set
   * @req FR:config-settings/querystring.overlay
   */
  it("URL value overrides previously-stored value", () => {
    setSearch("app.topbar=hero");
    query.load(); // primes storage with hero
    setSearch("app.topbar=chrome");
    expect(query.load()["app.topbar"]).toBe("chrome");
  });

  /**
   * @req FR:config-settings/querystring.persist.clear
   */
  it("empty querystring value (?key=) deletes the stored entry", () => {
    setSearch("app.topbar=hero");
    query.load(); // primes storage
    setSearch("app.topbar=");
    expect(query.load()["app.topbar"]).toBeUndefined();
    setSearch("");
    expect(query.load()["app.topbar"]).toBeUndefined();
  });

  // The shape `ErrorRegistryPreview` uses to reset `i18n.lang`/
  // `i18n.enablePseudoLoc` together: set one key, clear another in the SAME
  // navigation. Proves the two ops don't interfere and that the cleared key
  // stays gone on the next hop (when `search` is empty).
  /**
   * @req FR:config-settings/querystring.persist.clear
   * @req FR:config-settings/querystring.persist.set
   */
  it("one URL can set one key and clear another", () => {
    setSearch("app.topbar=hero");
    expect(query.load()["app.topbar"]).toBe("hero");
    // A later navigation turns on one key, clears another.
    setSearch("i18n.lang=fr&app.topbar=");
    const entered = query.load();
    expect(entered["i18n.lang"]).toBe("fr");
    expect(entered["app.topbar"]).toBeUndefined();
    // Next in-tab hop drops `search`; the cleared key must not come back.
    setSearch("");
    const afterHop = query.load();
    expect(afterHop["i18n.lang"]).toBe("fr");
    expect(afterHop["app.topbar"]).toBeUndefined();
  });

  /**
   * @req FR:config-settings/querystring.persist.flag
   * @req FR:config-settings/querystring.persist.flag.not-stored
   */
  it("URL bare-flag still becomes boolean true (not the stored string)", () => {
    setSearch("debugPanel");
    const qs = query.load();
    expect(qs["debugpanel"]).toBe(true);
  });

  /**
   * @req FR:config-settings/querystring.sealed
   */
  it("lets a lower provider seal a key against the URL", () => {
    setSearch("app.mode=hacked");
    config.load([{ "$app.mode": "locked" }, query.load()]);
    expect(config.get("app.mode")).toBe("locked");
  });

  /**
   * @req FR:config-settings/querystring.sealed.no-filter
   */
  it("does NOT filter sealed keys — lookup() is responsible for honoring the seal", () => {
    // A lower-priority provider seals app.shell. The querystring
    // provider still mirrors and emits the URL value (it does no filtering
    // of its own); only Config.lookup honors the seal at read time.
    setSearch("app.shell=true");
    const qs = query.load();
    expect(qs["app.shell"]).toBe("true");
    // Under Config.load with a sealed lower provider, the SEAL wins:
    config.load([{ "$app.shell": false }, query.load()]);
    expect(config.isEnabled("app.shell")).toBe(false);
  });

  /**
   * @req FR:config-settings/querystring.persist.prefix
   */
  it("ignores sessionStorage entries without the storage prefix", () => {
    window.sessionStorage.setItem("unrelated.key", "value");
    window.sessionStorage.setItem(
      "genesis.config.querystring.app.topbar",
      "hero",
    );
    expect(query.load()).toEqual({ "app.topbar": "hero" });
  });

  /**
   * @req FR:config-settings/querystring.parse
   */
  it("ignores empty segments in the search string (e.g. ?a=1&&b=2)", () => {
    setSearch("a=1&&b=2");
    expect(query.load()).toEqual({ a: "1", b: "2" });
  });

  // A privacy-mode browser (ITP, Firefox strict, embedded webview, enterprise
  // policy) throws on the FIRST write regardless of usage, and `query.load()`
  // runs at module scope during boot — above every error boundary — so an
  // escaping throw blanks the app on any config-carrying deep link.
  /**
   * @req FR:config-settings/querystring.persist.error
   */
  it("still returns the URL values when sessionStorage writes throw (privacy-mode browsers)", () => {
    const setItem = vi
      .spyOn(Storage.prototype, "setItem")
      .mockImplementation((): never => {
        throw new DOMException("blocked", "SecurityError");
      });
    const removeItem = vi
      .spyOn(Storage.prototype, "removeItem")
      .mockImplementation((): never => {
        throw new DOMException("blocked", "SecurityError");
      });
    try {
      setSearch("app.mode=disabled&logging.level=debug&stale=");
      expect(query.load()).toEqual({
        "app.mode": "disabled",
        "logging.level": "debug",
      });
      expect(setItem).toHaveBeenCalled();
    } finally {
      setItem.mockRestore();
      removeItem.mockRestore();
    }
  });

  // The test above leads with a `set`, so `setItem` throws before the loop ever
  // reaches a `removeItem`. Leading with the CLEAR sentinel routes the throw
  // through the delete branch instead, so a regression that guards only the
  // write still fails here.
  /**
   * @req FR:config-settings/querystring.persist.error
   * @req FR:config-settings/querystring.persist.clear
   */
  it("still returns the URL values when a CLEAR sentinel throws from removeItem", () => {
    const removeItem = vi
      .spyOn(Storage.prototype, "removeItem")
      .mockImplementation((): never => {
        throw new DOMException("blocked", "SecurityError");
      });
    try {
      setSearch("stale=&logging.level=debug");
      expect(query.load()).toEqual({ "logging.level": "debug" });
      expect(removeItem).toHaveBeenCalledWith(
        "genesis.config.querystring.stale",
      );
    } finally {
      removeItem.mockRestore();
    }
  });

  // Browsers that block storage entirely (Chrome/Firefox "block all cookies",
  // hardened webviews) throw `SecurityError` on the `sessionStorage` GETTER
  // itself, not just on writes — this still throws even with NO query params
  // at all, so the mirror-write guard above alone does not cover it.
  /**
   * @req FR:config-settings/querystring.persist.error
   */
  it("still returns the URL values when sessionStorage access itself throws (blocked-storage browsers)", () => {
    const realDescriptor = Object.getOwnPropertyDescriptor(
      window,
      "sessionStorage",
    );
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      get(): Storage {
        throw new DOMException("blocked", "SecurityError");
      },
    });
    try {
      setSearch("app.mode=disabled");
      expect(query.load()).toEqual({ "app.mode": "disabled" });
    } finally {
      if (realDescriptor) {
        Object.defineProperty(window, "sessionStorage", realDescriptor);
      }
    }
  });

  /**
   * @req FR:config-settings/querystring.persist.error
   */
  it("skips sessionStorage iterator slots that return null (defensive guard)", () => {
    const realSession = window.sessionStorage;
    const store: Record<string, string> = {
      "genesis.config.querystring.foo": "bar",
    };
    const keys = Object.keys(store);
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      value: {
        get length() {
          return keys.length + 2;
        },
        key(i: number): string | null {
          if (i < keys.length) return keys[i] ?? null;
          if (i === keys.length) return null;
          if (i === keys.length + 1) return "genesis.config.querystring.ghost";
          return null;
        },
        getItem(k: string): string | null {
          if (k === "genesis.config.querystring.ghost") return null;
          return store[k] ?? null;
        },
        setItem() {},
        removeItem() {},
        clear() {},
      },
    });
    try {
      expect(query.load()).toEqual({ foo: "bar" });
    } finally {
      Object.defineProperty(window, "sessionStorage", {
        configurable: true,
        value: realSession,
      });
    }
  });

  /**
   * @req FR:config-settings/querystring.overrides
   */
  it("querystringOverrides lists the per-tab override keys (normalized), ignoring unrelated storage", () => {
    setSearch("i18n.lang=qps-ploc&app.topbar=hero");
    query.load(); // primes the per-tab store
    window.sessionStorage.setItem("unrelated.key", "value");
    expect(query.overrides().sort()).toEqual(["app.topbar", "i18n.lang"]);
  });

  // Callers run this during render (a settings page badges overridden keys with
  // it), so the blocked-storage `SecurityError` on the GETTER — the same one
  // `query.load()` guards — would take the page to an error boundary.
  // Mutation check: drop the try/catch and this test throws instead of returning [].
  /**
   * @req FR:config-settings/querystring.overrides.error
   */
  it("querystringOverrides returns [] instead of throwing when sessionStorage is blocked", () => {
    const realDescriptor = Object.getOwnPropertyDescriptor(
      window,
      "sessionStorage",
    );
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      get(): Storage {
        throw new DOMException("blocked", "SecurityError");
      },
    });
    try {
      expect(query.overrides()).toEqual([]);
    } finally {
      if (realDescriptor)
        Object.defineProperty(window, "sessionStorage", realDescriptor);
    }
  });

  /**
   * @req FR:config-settings/querystring.overrides
   */
  it("querystringOverrides returns [] when there is no page (non-browser env)", () => {
    expect(noPage().get(ConfigSlots.querystring).overrides()).toEqual([]);
  });

  /**
   * @req FR:config-settings/querystring.clear-override
   */
  it("clearQuerystringOverride deletes the persisted override so it stops resolving", () => {
    setSearch("i18n.lang=qps-ploc");
    query.load(); // primes the per-tab store
    query.clearOverride("i18n.lang");
    setSearch("");
    expect(query.load()["i18n.lang"]).toBeUndefined();
    expect(query.overrides()).toEqual([]);
  });

  // The loaded override layer is a SNAPSHOT of the dict `query.load()` returned,
  // so clearing storage alone left the value shadowing every provider below it
  // until the next reload — which broke instant-apply settings that are also
  // overridable: they wrote the user's choice, re-read the still-shadowed value,
  // and snapped back.
  // Mutation check: drop the live-layer delete and the second read is `qps-ploc`.
  /**
   * @req FR:config-settings/querystring.clear-override.live
   */
  it("clearQuerystringOverride stops the override resolving without a reload", () => {
    setSearch("i18n.lang=qps-ploc");
    config.load([{ "i18n.lang": "en" }, query.load()]);
    expect(config.get("i18n.lang")).toBe("qps-ploc");

    query.clearOverride("i18n.lang");

    // Same loaded stack, no `Config.load` in between — the lower-priority layer
    // is what resolves now.
    expect(config.get("i18n.lang")).toBe("en");
  });

  /**
   * @req FR:config-settings/querystring.clear-override.normalize
   */
  it("clearQuerystringOverride lower-cases the key to match the stored (lower-cased) key", () => {
    setSearch("I18n.Lang=qps-ploc"); // provider lower-cases on write
    query.load();
    query.clearOverride("I18n.Lang"); // caller passes mixed case
    expect(query.overrides()).toEqual([]);
  });

  // This is the write path every instant-apply setting depends on, called straight
  // out of a click handler — an escaping `SecurityError` would take the
  // Settings page to an error boundary AFTER the preference was already written.
  // The live-layer delete is outside the guard, so the clear still takes effect for
  // this session even with no reachable store.
  // Mutation check: drop the try/catch and the click throws; move the `delete`
  // inside it and the second assertion reads `qps-ploc`.
  /**
   * @req FR:config-settings/querystring.clear-override.error
   */
  it("clearQuerystringOverride survives blocked storage and still clears the live layer", () => {
    setSearch("i18n.lang=qps-ploc");
    config.load([{ "i18n.lang": "en" }, query.load()]);
    expect(config.get("i18n.lang")).toBe("qps-ploc");

    const realDescriptor = Object.getOwnPropertyDescriptor(
      window,
      "sessionStorage",
    );
    Object.defineProperty(window, "sessionStorage", {
      configurable: true,
      get(): Storage {
        throw new DOMException("blocked", "SecurityError");
      },
    });
    try {
      expect(() => query.clearOverride("i18n.lang")).not.toThrow();
    } finally {
      if (realDescriptor)
        Object.defineProperty(window, "sessionStorage", realDescriptor);
    }
    expect(config.get("i18n.lang")).toBe("en");
  });

  // With no `?key=…` on the tab, `liveOverrides` never gets the key, so the
  // provider-stack walk must not run at all — otherwise it deletes the key from
  // whichever loaded provider happens to hold it topmost, even though that
  // provider's value is a real lower-priority default, not an override to clear.
  // Mutation check: drop the `hasOwn.call(liveOverrides, k)` guard around the
  // walk and this assertion reads `''`, with the key gone from the dict too.
  /**
   * @req FR:config-settings/querystring.clear-override
   * @req FR:config-settings/querystring.clear-override.live.no-override
   */
  it("clearQuerystringOverride leaves a lower layer value alone when there is no override to clear", () => {
    const staticDefaults: Record<string, string> = { "view.excludedays": "1" };
    config.load([staticDefaults, {}, {}, query.load()]);
    expect(config.get("view.excludedays")).toBe("1");

    query.clearOverride("view.excludeDays");

    expect(config.get("view.excludedays")).toBe("1");
    expect(staticDefaults["view.excludedays"]).toBe("1");
  });

  // `Config.load` can swap the stack for dicts that carry no memory of where a value
  // came from. The clear removes the TOPMOST provider that still holds the key,
  // skips providers above it that do not, and keeps the lower layer's own value.
  /**
   * @req FR:config-settings/querystring.clear-override.live
   */
  it("clearQuerystringOverride removes the key from the topmost holder after the stack is swapped", () => {
    setSearch("i18n.lang=qps-ploc");
    query.load();
    const lower: Record<string, string> = { "i18n.lang": "en" };
    const baked: Record<string, string> = { "i18n.lang": "qps-ploc" };
    config.load([lower, baked, {}]);

    query.clearOverride("i18n.lang");

    expect(baked["i18n.lang"]).toBeUndefined();
    expect(config.get("i18n.lang")).toBe("en");
  });

  /**
   * @req FR:config-settings/querystring.clear-override
   */
  it("clearQuerystringOverride is a no-op when there is no page (non-browser env)", () => {
    const server = noPage().get(ConfigSlots.querystring);
    expect(() => server.clearOverride("i18n.lang")).not.toThrow();
  });
});

describe("domainConfig", () => {
  const DOMAINS = {
    "example.com": { "$app.branding": "Default" },
    Partner: { "$app.branding": "Partnered", "app.name": "Partner" },
    "rc.example.com": { "app.locked": false },
  };

  beforeEach(() => {
    setSearch("");
    window.sessionStorage.clear();
  });

  /**
   * @req FR:config-settings/domain.match.exact
   * @req FR:config-settings/domain.output
   */
  it("returns the entry whose key equals the host, as-is (sealed keys pass through)", () => {
    expect(domain.load(DOMAINS, "example.com")).toBe(DOMAINS["example.com"]);
  });

  /**
   * @req FR:config-settings/domain.match.exact
   * @req FR:config-settings/domain.match.label
   */
  it("prefers the exact host over a first-label match", () => {
    expect(domain.load({ rc: { a: 1 }, ...DOMAINS }, "rc.example.com")).toBe(
      DOMAINS["rc.example.com"],
    );
  });

  /**
   * @req FR:config-settings/domain.match.label
   */
  it("falls back to the entry whose key equals the first host label", () => {
    expect(domain.load(DOMAINS, "partner.example.com")).toBe(DOMAINS.Partner);
  });

  /**
   * @req FR:config-settings/domain.match
   */
  it("matches case-insensitively", () => {
    expect(domain.load(DOMAINS, "PARTNER.Example.com")).toBe(DOMAINS.Partner);
  });

  /**
   * @req FR:config-settings/domain.match.none
   */
  it("returns an empty dict when nothing matches", () => {
    expect(domain.load(DOMAINS, "fabrikam.example.com")).toEqual({});
  });

  /**
   * @req FR:config-settings/domain.input
   */
  it("defaults the host to window.location.hostname", () => {
    expect(domain.load({ [window.location.hostname]: { a: 1 } })).toEqual({
      a: 1,
    });
  });

  /**
   * @req FR:config-settings/domain.override
   */
  it("uses the config.domain querystring value in place of the host", () => {
    setSearch("config.domain=partner");
    expect(domain.load(DOMAINS, "example.com", true)).toBe(DOMAINS.Partner);
  });

  /**
   * @req FR:config-settings/domain.override
   * @req FR:config-settings/domain.override.string-only
   */
  it("ignores a bare ?config.domain flag", () => {
    setSearch("config.domain");
    expect(domain.load(DOMAINS, "example.com", true)).toBe(
      DOMAINS["example.com"],
    );
  });

  /**
   * @req FR:config-settings/domain.override.dev-only
   */
  it("ignores config.domain unless allowOverride is true, so a caller that omits it fails closed", () => {
    setSearch("config.domain=partner");
    expect(domain.load(DOMAINS, "example.com", false)).toBe(
      DOMAINS["example.com"],
    );
    expect(domain.load(DOMAINS, "example.com")).toBe(DOMAINS["example.com"]);
  });

  /**
   * @req FR:config-settings/domain.override.dev-only
   */
  it("honors config.domain when allowOverride is true", () => {
    setSearch("config.domain=partner");
    expect(domain.load(DOMAINS, "example.com", true)).toBe(DOMAINS.Partner);
  });

  /**
   * @req FR:config-settings/domain.match.none
   * @req FR:config-settings/context.environment.none.domain
   */
  it("returns an empty dict when there is no page (non-browser env)", () => {
    expect(noPage().get(ConfigSlots.domainConfig).load(DOMAINS)).toEqual({});
  });
});
