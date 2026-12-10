import { describe, expect, it } from "vitest";
import { createConfig, objectProvider, GenConfigError } from "../src/index.js";

const config = createConfig([
  objectProvider("flags", {
    "flags.new-nav": true,
    "flags.text-on": "TRUE",
    "flags.off": false,
    "flags.bad": "maybe",
  }),
]);

describe("flags", () => {
  // @req FR:config-settings/flags.@function
  // @req FR:config-settings/flags.input
  it("exposes isEnabled for one flag name", () => {
    expect(config.isEnabled("new-nav")).toBe(true);
  });

  // @req FR:config-settings/flags.key
  it("reads the flag from flags.{flag} with the getBoolean rules", () => {
    expect(config.isEnabled("text-on")).toBe(true);
    expect(config.isEnabled("off")).toBe(false);
    expect(() => config.isEnabled("bad")).toThrow(GenConfigError);
  });

  // @req FR:config-settings/flags.default
  it("treats an undefined flag as off", () => {
    expect(config.isEnabled("unknown")).toBe(false);
  });

  // @req FR:config-settings/flags.invalid
  it("rejects a flag name that is not one valid segment", () => {
    for (const name of ["", "a.b", "A", "1a", "a b"]) {
      expect(() => config.isEnabled(name), name).toThrow(GenConfigError);
    }
  });

  // @req FR:config-settings/flags.output
  it("returns a boolean", () => {
    expect(typeof config.isEnabled("new-nav")).toBe("boolean");
  });
});
