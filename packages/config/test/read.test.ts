import { describe, expect, it } from "vitest";
import {
  createConfig,
  objectProvider,
  GenConfig,
  GenConfigError,
} from "../src/index.js";
import type { GenConfigProvider, GenConfigValue } from "../src/index.js";

const config = createConfig([
  objectProvider("fixture", {
    "s.text": "hello",
    "s.num": 42,
    "s.bool": true,
    "n.str": "3.5",
    "n.empty": "",
    "n.blank": "  ",
    "n.word": "abc",
    "n.inf": "Infinity",
    "n.nan": Number.NaN,
    "n.num": 7,
    "n.bool": true,
    "b.upper": "TRUE",
    "b.mixed": "False",
    "b.yes": "yes",
    "b.one": 1,
    "b.true": true,
    "b.false": false,
  }),
]);

function codeOf(fn: () => unknown): string | undefined {
  try {
    fn();
  } catch (error) {
    return (error as GenConfigError).code;
  }
  return undefined;
}

describe("data model", () => {
  // @req FR:config-settings/$value
  it("holds a string, number, or boolean", () => {
    const value: GenConfigValue[] = ["a", 1, true];
    expect(value.map((v) => typeof v)).toEqual(["string", "number", "boolean"]);
  });

  // @req FR:config-settings/$provider
  it("is a name and a read function", () => {
    const provider: GenConfigProvider = { name: "p", read: () => ({ a: 1 }) };
    expect(createConfig([provider]).get("a")).toBe(1);
  });

  // @req FR:config-settings/$config
  it("is a GenConfig that createConfig returns", () => {
    expect(createConfig([])).toBeInstanceOf(GenConfig);
  });
});

describe("read", () => {
  // @req FR:config-settings/read.@function
  // @req FR:config-settings/read.input
  it("exposes the read methods", () => {
    expect(typeof config.get).toBe("function");
    expect(typeof config.has).toBe("function");
    expect(typeof config.getString).toBe("function");
    expect(typeof config.getNumber).toBe("function");
    expect(typeof config.getBoolean).toBe("function");
  });

  // @req FR:config-settings/read.get
  it("returns the raw value, or undefined when no provider defines it", () => {
    expect(config.get("s.num")).toBe(42);
    expect(config.get("s.bool")).toBe(true);
    expect(config.get("nope")).toBeUndefined();
  });

  // @req FR:config-settings/read.has
  it("reports whether any provider defines a key", () => {
    expect(config.has("s.text")).toBe(true);
    expect(config.has("nope")).toBe(false);
  });

  // @req FR:config-settings/read.key
  it("rejects a read of an invalid key", () => {
    expect(codeOf(() => config.get("Bad Key"))).toBe("invalid-key");
    expect(codeOf(() => config.has("a..b"))).toBe("invalid-key");
    expect(codeOf(() => config.getString("A"))).toBe("invalid-key");
    expect(codeOf(() => config.getNumber("A"))).toBe("invalid-key");
    expect(codeOf(() => config.getBoolean("A"))).toBe("invalid-key");
  });

  // @req FR:config-settings/read.string
  it("returns a number or boolean as its text form", () => {
    expect(config.getString("s.text")).toBe("hello");
    expect(config.getString("s.num")).toBe("42");
    expect(config.getString("s.bool")).toBe("true");
  });

  // @req FR:config-settings/read.number
  it("returns a number, or a numeric string, as a number", () => {
    expect(config.getNumber("n.num")).toBe(7);
    expect(config.getNumber("n.str")).toBe(3.5);
  });

  // @req FR:config-settings/read.number.invalid
  it("rejects a value that is empty, not numeric, or not finite", () => {
    for (const key of [
      "n.empty",
      "n.blank",
      "n.word",
      "n.inf",
      "n.nan",
      "n.bool",
    ]) {
      expect(
        codeOf(() => config.getNumber(key)),
        key,
      ).toBe("invalid-type");
    }
  });

  // @req FR:config-settings/read.boolean
  it("returns a boolean, or true/false in any case, as a boolean", () => {
    expect(config.getBoolean("b.true")).toBe(true);
    expect(config.getBoolean("b.false")).toBe(false);
    expect(config.getBoolean("b.upper")).toBe(true);
    expect(config.getBoolean("b.mixed")).toBe(false);
  });

  // @req FR:config-settings/read.boolean.invalid
  it("rejects any other string and any number as a boolean", () => {
    expect(codeOf(() => config.getBoolean("b.yes"))).toBe("invalid-type");
    expect(codeOf(() => config.getBoolean("b.one"))).toBe("invalid-type");
  });

  // @req FR:config-settings/read.default
  it("returns the default when no provider defines the key", () => {
    expect(config.getString("nope", "d")).toBe("d");
    expect(config.getNumber("nope", 5)).toBe(5);
    expect(config.getBoolean("nope", false)).toBe(false);
  });

  // @req FR:config-settings/read.default.present
  it("ignores the default when a provider defines the key", () => {
    expect(config.getString("s.text", "d")).toBe("hello");
    expect(config.getNumber("n.num", 5)).toBe(7);
    expect(config.getBoolean("b.true", false)).toBe(true);
  });

  // @req FR:config-settings/read.missing
  it("rejects a typed read of an undefined key with no default", () => {
    expect(codeOf(() => config.getString("nope"))).toBe("missing");
    expect(codeOf(() => config.getNumber("nope"))).toBe("missing");
    expect(codeOf(() => config.getBoolean("nope"))).toBe("missing");
  });

  // @req FR:config-settings/read.output
  it("returns the typed value", () => {
    expect(typeof config.getString("s.num")).toBe("string");
    expect(typeof config.getNumber("n.str")).toBe("number");
    expect(typeof config.getBoolean("b.upper")).toBe("boolean");
  });
});
