import { describe, expect, it } from "vitest";
import { createConfig, objectProvider, GenConfigError } from "../src/index.js";
import type { GenConfigProvider } from "../src/index.js";

function raw(name: string, values: Record<string, unknown>): GenConfigProvider {
  return { name, read: () => values as Record<string, string> };
}

describe("create", () => {
  // @req FR:config-settings/create.@function
  it("builds a config from an array of providers", () => {
    const config = createConfig([objectProvider("defaults", { "a.b": "x" })]);
    expect(config.get("a.b")).toBe("x");
  });

  // @req FR:config-settings/create.input
  it("accepts an empty provider array", () => {
    expect(createConfig([]).has("a")).toBe(false);
  });

  // @req FR:config-settings/create.order
  it("returns the value from the last provider that defines the key", () => {
    const config = createConfig([
      objectProvider("low", { a: "1", b: "low" }),
      objectProvider("high", { a: "2" }),
    ]);
    expect(config.get("a")).toBe("2");
    expect(config.get("b")).toBe("low");
  });

  // @req FR:config-settings/create.snapshot
  it("reads each provider once at creation", () => {
    let calls = 0;
    const provider: GenConfigProvider = {
      name: "counter",
      read: () => ({ n: ++calls }),
    };
    const config = createConfig([provider]);
    config.get("n");
    config.get("n");
    expect(calls).toBe(1);
    expect(config.get("n")).toBe(1);
  });

  // @req FR:config-settings/create.keys
  // @req FR:config-settings/create.keys.format
  it("rejects a provider key that is not valid", () => {
    for (const key of [
      "",
      "A",
      "a..b",
      "a.",
      ".a",
      "1a",
      "a_b",
      "a b",
      "a.B",
    ]) {
      expect(() => createConfig([raw("bad", { [key]: "x" })]), key).toThrow(
        GenConfigError,
      );
    }
  });

  // @req FR:config-settings/create.keys.format
  it("accepts dotted kebab-case keys", () => {
    const config = createConfig([
      raw("ok", { "error-handling.strict-mode": true, a1: 1 }),
    ]);
    expect(config.get("error-handling.strict-mode")).toBe(true);
    expect(config.get("a1")).toBe(1);
  });

  // @req FR:config-settings/create.keys.error
  it("names the provider and the key in a key error", () => {
    try {
      createConfig([raw("my-provider", { "Bad Key": "x" })]);
      expect.unreachable();
    } catch (error) {
      const e = error as GenConfigError;
      expect(e.provider).toBe("my-provider");
      expect(e.key).toBe("Bad Key");
      expect(e.message).toContain("my-provider");
      expect(e.message).toContain("Bad Key");
    }
  });

  // @req FR:config-settings/create.values
  it("rejects a provider value that is not a string, number, or boolean", () => {
    for (const value of [null, undefined, {}, [], 1n, () => 1]) {
      expect(() => createConfig([raw("bad", { a: value })])).toThrow(
        GenConfigError,
      );
    }
  });

  // @req FR:config-settings/create.values.error
  it("names the provider and the key in a value error", () => {
    try {
      createConfig([raw("my-provider", { a: { nested: 1 } })]);
      expect.unreachable();
    } catch (error) {
      const e = error as GenConfigError;
      expect(e.provider).toBe("my-provider");
      expect(e.key).toBe("a");
      expect(e.message).toContain("my-provider");
      expect(e.message).toContain("a");
    }
  });

  // @req FR:config-settings/create.reload
  it("returns a new config that reads every provider again", () => {
    let value = "first";
    const config = createConfig([{ name: "live", read: () => ({ a: value }) }]);
    value = "second";
    const reloaded = config.reload();
    expect(reloaded).not.toBe(config);
    expect(reloaded.get("a")).toBe("second");
  });

  // @req FR:config-settings/create.reload.same
  it("leaves the original config unchanged after reload", () => {
    let value = "first";
    const config = createConfig([{ name: "live", read: () => ({ a: value }) }]);
    value = "second";
    config.reload();
    expect(config.get("a")).toBe("first");
  });

  // @req FR:config-settings/create.output
  it("exposes no way to set a value", () => {
    const config = createConfig([objectProvider("d", { a: "1" })]);
    expect(Object.keys(config).sort()).toEqual([]);
    const members = Object.getOwnPropertyNames(
      Object.getPrototypeOf(config),
    ).sort();
    expect(members).toEqual(
      [
        "constructor",
        "get",
        "getBoolean",
        "getNumber",
        "getString",
        "has",
        "isEnabled",
        "reload",
      ].sort(),
    );
    expect(Object.isFrozen(config)).toBe(true);
  });
});
