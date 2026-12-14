// @vitest-environment jsdom
/// <reference lib="dom" />
import { beforeEach, describe, expect, it } from "vitest";
import { Genesis } from "../context/genesis.js";
import { MemoryStore } from "../context/memory-store.js";
import { TestContext } from "../test/test-context.js";
import {
  BrowserEnvironment,
  Config,
  ConfigExtension,
  ConfigSlots,
  DomainConfig,
  Querystring,
  UserSettings,
  type ConfigLogger,
} from "./index.js";

const YEAR = 2030;

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  window.sessionStorage.clear();
});

describe("ConfigExtension", () => {
  /**
   * @req FR:config-settings/context.slots
   * @req FR:config-settings/context.config
   * @req FR:config-settings/context.@function
   * @req FR:config-settings/context.@api
   * @req FR:config-settings/context.querystring
   * @req FR:config-settings/context.domain
   * @req FR:config-settings/context.user-settings
   */
  it("registers every config slot and builds each once on first read", () => {
    const context = TestContext.create({
      year: YEAR,
      extensions: [new ConfigExtension()],
    });
    expect(context.get(ConfigSlots.config)).toBeInstanceOf(Config);
    expect(context.get(ConfigSlots.querystring)).toBeInstanceOf(Querystring);
    expect(context.get(ConfigSlots.domainConfig)).toBeInstanceOf(DomainConfig);
    expect(context.get(ConfigSlots.userSettings)).toBeInstanceOf(UserSettings);
    expect(context.get(ConfigSlots.config)).toBe(
      context.get(ConfigSlots.config),
    );
  });

  /**
   * @req FR:config-settings/context.config
   */
  it("gives each Context its own state", () => {
    const first = TestContext.create({
      year: YEAR,
      extensions: [new ConfigExtension()],
    });
    const second = TestContext.create({
      year: YEAR,
      extensions: [new ConfigExtension()],
    });
    first.get(ConfigSlots.config).load([{ a: 1 }]);
    expect(second.get(ConfigSlots.config).get("a")).toBe("");
  });

  /**
   * @req FR:config-settings/context.user-settings
   * @req FR:config-settings/$config-options
   */
  it("lets UserSettings persist into the Context storage", () => {
    const storage = new MemoryStore();
    const context = Genesis.create({
      storage,
      extensions: [new ConfigExtension()],
    });
    const settings = context.get(ConfigSlots.userSettings);
    settings.hydrate("acct");
    settings.set("theme", "dark");
    expect(storage.getItem("genesis.settings.user.acct")).toContain("dark");
  });

  /**
   * @req FR:config-settings/context.options
   * @req FR:config-settings/context.input
   * @req FR:config-settings/$config-options
   * @req FR:config-settings/context.@function
   */
  it("takes the storage prefixes from options", () => {
    const storage = new MemoryStore();
    const context = Genesis.create({
      storage,
      extensions: [
        new ConfigExtension({
          environment: new BrowserEnvironment(window),
          querystring: { storagePrefix: "q." },
          userSettings: { storagePrefix: "u." },
        }),
      ],
    });
    window.history.replaceState({}, "", "/?a.b=1");
    context.get(ConfigSlots.querystring).load();
    expect(window.sessionStorage.getItem("q.a.b")).toBe("1");
    const settings = context.get(ConfigSlots.userSettings);
    settings.hydrate("acct");
    settings.set("x", 1);
    expect(storage.getItem("u.acct")).toContain('"x":1');
  });

  /**
   * @req FR:config-settings/context.environment
   * @req FR:config-settings/context.browser
   * @req FR:config-settings/context.browser.dispatch
   * @req FR:config-settings/$config-environment
   * @req FR:runtime-conventions/pattern.global
   */
  it("reads the page through the BrowserEnvironment", () => {
    window.history.replaceState({}, "", "/?a.b=1");
    const environment = new BrowserEnvironment(window);
    expect(environment.search).toBe("?a.b=1");
    expect(environment.hostname).toBe(window.location.hostname);
    expect(environment.session).toBe(window.sessionStorage);
    const seen: string[] = [];
    window.addEventListener("probe", () => seen.push("probe"));
    environment.dispatch("probe");
    expect(seen).toEqual(["probe"]);
  });

  /**
   * @req FR:config-settings/context.environment
   * @req FR:config-settings/context.environment.none
   * @req FR:config-settings/context.environment.none.querystring
   */
  it("does nothing with the page when no environment is registered", () => {
    window.history.replaceState({}, "", "/?a.b=1");
    const context = TestContext.create({
      year: YEAR,
      extensions: [new ConfigExtension()],
    });
    expect(context.get(ConfigSlots.querystring).load()).toEqual({});
  });

  /**
   * @req FR:config-settings/context.logger
   * @req FR:config-settings/$config-logger
   */
  it("accepts any object that has the three logger methods", () => {
    const calls: string[] = [];
    const logger: ConfigLogger = {
      trace: (action) => void calls.push(action),
      warn: (action) => void calls.push(action),
      error: (action) => void calls.push(action),
    };
    const context = TestContext.create({
      year: YEAR,
      extensions: [new ConfigExtension({ userSettings: { logger } })],
    });
    context.get(ConfigSlots.userSettings).set("k", "v");
    expect(calls).toEqual(["ChangeSetting"]);
  });

  /** @req FR:config-settings/domain.@function */
  it("exposes DomainConfig.load", () => {
    const context = TestContext.create({
      year: YEAR,
      extensions: [new ConfigExtension()],
    });
    expect(
      context
        .get(ConfigSlots.domainConfig)
        .load({ a: { k: 1 } }, "a.example.com"),
    ).toEqual({
      k: 1,
    });
  });

  /** @req FR:config-settings/context.environment */
  it("registers the environment from its options", () => {
    const environment = new BrowserEnvironment(window);
    const context = TestContext.create({
      year: YEAR,
      extensions: [new ConfigExtension({ environment })],
    });
    expect(context.get(ConfigSlots.environment)).toBe(environment);
  });

  /**
   * @req FR:config-settings/context.environment.none
   * @req FR:config-settings/context.environment.none.user-settings
   */
  it("leaves the environment slot empty and dispatches no event without a page", () => {
    const context = TestContext.create({
      year: YEAR,
      extensions: [new ConfigExtension()],
    });
    expect(context.has(ConfigSlots.environment)).toBe(false);
    const seen: string[] = [];
    window.addEventListener(
      UserSettings.changeEvent,
      () => seen.push("change"),
      { once: true },
    );
    context.get(ConfigSlots.userSettings).set("k", "v");
    expect(seen).toEqual([]);
  });
});
