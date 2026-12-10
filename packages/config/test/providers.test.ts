import { describe, expect, it } from "vitest";
import {
  createConfig,
  envProvider,
  objectProvider,
  queryProvider,
  GenConfigError,
} from "../src/index.js";

describe("object provider", () => {
  // @req FR:config-settings/object.@function
  // @req FR:config-settings/object.input
  it("returns a provider with a name and the values", () => {
    const provider = objectProvider("defaults", { a: 1 });
    expect(provider.name).toBe("defaults");
    expect(provider.read()).toEqual({ a: 1 });
  });

  // @req FR:config-settings/object.copy
  it("copies the values at creation", () => {
    const source: Record<string, string> = { a: "1" };
    const provider = objectProvider("defaults", source);
    source["a"] = "2";
    source["b"] = "3";
    expect(provider.read()).toEqual({ a: "1" });
  });

  // @req FR:config-settings/object.flat
  it("rejects a nested object or array with an invalid-value error", () => {
    for (const value of [{ x: 1 }, [1]]) {
      try {
        createConfig([
          objectProvider("nest", { a: value } as unknown as Record<
            string,
            string
          >),
        ]);
        expect.unreachable();
      } catch (error) {
        expect((error as GenConfigError).code).toBe("invalid-value");
      }
    }
  });
});

describe("env provider", () => {
  const env = {
    GEN_LOGGING__LEVEL: "debug",
    GEN_ERROR_HANDLING__STRICT: "true",
    GEN_UNSET: undefined,
    OTHER_THING: "x",
    HOME: "/home",
  };

  // @req FR:config-settings/env.@function
  // @req FR:config-settings/env.input
  it("returns a provider that reads the passed variables", () => {
    const provider = envProvider(env);
    expect(typeof provider.name).toBe("string");
    expect(provider.name.length).toBeGreaterThan(0);
    expect(typeof provider.read).toBe("function");
  });

  // @req FR:config-settings/env.select
  it("reads only variables that start with the prefix", () => {
    const values = envProvider(env).read();
    expect(Object.keys(values).sort()).toEqual([
      "error-handling.strict",
      "logging.level",
    ]);
    expect(envProvider({ APP_A: "1", GEN_B: "2" }, "APP_").read()).toEqual({
      a: "1",
    });
  });

  // @req FR:config-settings/env.key
  // @req FR:config-settings/env.key.prefix
  // @req FR:config-settings/env.key.case
  it("drops the prefix and lowercases the name", () => {
    expect(envProvider({ GEN_ABC: "1" }).read()).toEqual({ abc: "1" });
    expect(envProvider({ X_ABC: "1" }, "X_").read()).toEqual({ abc: "1" });
  });

  // @req FR:config-settings/env.key.dot
  // @req FR:config-settings/env.key.dash
  // @req FR:config-settings/env.key.example
  it("turns a double underscore into a dot and a single one into a dash", () => {
    const values = envProvider(env).read();
    expect(values["logging.level"]).toBe("debug");
    expect(values["error-handling.strict"]).toBe("true");
  });

  // @req FR:config-settings/env.value
  it("returns every value as a string", () => {
    const values = envProvider({ GEN_N: "42", GEN_B: "true" }).read();
    expect(values).toEqual({ n: "42", b: "true" });
  });

  // @req FR:config-settings/env.unset
  it("skips a variable whose value is undefined", () => {
    expect(envProvider({ GEN_A: undefined }).read()).toEqual({});
  });
});

describe("query provider", () => {
  const allow = ["logging.level", "flags.new-nav"];

  // @req FR:config-settings/query.@function
  // @req FR:config-settings/query.input
  it("accepts a search string with or without the leading question mark", () => {
    const withMark = queryProvider("?gen.logging.level=debug", allow).read();
    const without = queryProvider("gen.logging.level=debug", allow).read();
    expect(withMark).toEqual({ "logging.level": "debug" });
    expect(without).toEqual({ "logging.level": "debug" });
    expect(queryProvider("", allow).read()).toEqual({});
  });

  // @req FR:config-settings/query.allow
  // @req FR:config-settings/query.allow.ignore
  it("returns only allowed keys and ignores the rest", () => {
    const values = queryProvider(
      "?gen.logging.level=debug&gen.secret.key=x&utm_source=a&gen.flags.new-nav=true",
      allow,
    ).read();
    expect(values).toEqual({
      "logging.level": "debug",
      "flags.new-nav": "true",
    });
  });

  // @req FR:config-settings/query.allow.keys
  it("rejects an allow-list entry that is not a valid key", () => {
    expect(() => queryProvider("", ["Bad Key"])).toThrow(GenConfigError);
    expect(() => queryProvider("", ["a..b"])).toThrow(GenConfigError);
  });

  // @req FR:config-settings/query.key
  // @req FR:config-settings/query.key.example
  it("drops the prefix, and supports a custom prefix", () => {
    expect(queryProvider("?gen.logging.level=info", allow).read()).toEqual({
      "logging.level": "info",
    });
    expect(queryProvider("?x.logging.level=info", allow, "x.").read()).toEqual({
      "logging.level": "info",
    });
    expect(
      queryProvider("?gen.logging.level=info", allow, "x.").read(),
    ).toEqual({});
  });

  // @req FR:config-settings/query.value
  it("returns every value as a string", () => {
    expect(queryProvider("?gen.logging.level=5", allow).read()).toEqual({
      "logging.level": "5",
    });
  });

  // @req FR:config-settings/query.last
  it("uses the last value of a repeated parameter", () => {
    expect(
      queryProvider("?gen.logging.level=a&gen.logging.level=b", allow).read(),
    ).toEqual({ "logging.level": "b" });
  });

  it("overrides lower providers when listed last", () => {
    const config = createConfig([
      objectProvider("defaults", { "logging.level": "info" }),
      queryProvider("?gen.logging.level=debug", allow),
    ]);
    expect(config.getString("logging.level")).toBe("debug");
  });
});
