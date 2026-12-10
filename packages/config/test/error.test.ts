import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createConfig, objectProvider, GenConfigError } from "../src/index.js";

function fail(fn: () => unknown): GenConfigError {
  try {
    fn();
  } catch (error) {
    return error as GenConfigError;
  }
  throw new Error("expected a throw");
}

const config = createConfig([
  objectProvider("fixture", { secret: "hunter2-value", num: "not-a-number" }),
]);

describe("error", () => {
  // @req FR:config-settings/error.@function
  it("is an Error subclass with code, key, and provider fields", () => {
    const error = fail(() => config.getNumber("secret"));
    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(GenConfigError);
    expect(error.name).toBe("GenConfigError");
    expect(error.code).toBe("invalid-type");
    expect(error.key).toBe("secret");
  });

  // @req FR:config-settings/error.codes
  // @req FR:config-settings/error.codes.key
  it("uses invalid-key for a key that is not valid", () => {
    expect(fail(() => config.get("Bad")).code).toBe("invalid-key");
  });

  // @req FR:config-settings/error.codes.value
  it("uses invalid-value for a provider value of the wrong kind", () => {
    const error = fail(() =>
      createConfig([
        { name: "p", read: () => ({ a: null as unknown as string }) },
      ]),
    );
    expect(error.code).toBe("invalid-value");
  });

  // @req FR:config-settings/error.codes.type
  it("uses invalid-type for a value that does not convert", () => {
    expect(fail(() => config.getNumber("num")).code).toBe("invalid-type");
    expect(fail(() => config.getBoolean("num")).code).toBe("invalid-type");
  });

  // @req FR:config-settings/error.codes.missing
  it("uses missing for a typed read of an undefined key", () => {
    expect(fail(() => config.getString("nope")).code).toBe("missing");
  });

  // @req FR:config-settings/error.message
  // @req FR:config-settings/error.message.what
  // @req FR:config-settings/error.message.next
  it("writes a what-happened sentence, then an imperative next step", () => {
    const messages = [
      fail(() => config.get("Bad")).message,
      fail(() => config.getString("nope")).message,
      fail(() => config.getNumber("num")).message,
      fail(() =>
        createConfig([
          { name: "p", read: () => ({ a: {} as unknown as string }) },
        ]),
      ).message,
    ];
    for (const message of messages) {
      const sentences = message.split(/(?<=\.)\s+/);
      expect(sentences, message).toHaveLength(2);
      for (const sentence of sentences) {
        expect(sentence.split(/\s+/).length, sentence).toBeLessThanOrEqual(20);
        expect(sentence.endsWith("."), sentence).toBe(true);
      }
    }
  });

  // @req FR:config-settings/error.safe
  it("never puts a value in an error message", () => {
    const messages = [
      fail(() => config.getNumber("secret")).message,
      fail(() => config.getBoolean("secret")).message,
      fail(() => config.getNumber("num")).message,
    ];
    for (const message of messages) {
      expect(message).not.toContain("hunter2-value");
      expect(message).not.toContain("not-a-number");
    }
  });
});

describe("package", () => {
  const root = join(import.meta.dirname, "..");
  const sources = readdirSync(join(root, "src")).map((file) =>
    readFileSync(join(root, "src", file), "utf8"),
  );

  // @req NFR:config-settings/config.deps
  it("has no runtime dependencies", () => {
    const manifest = JSON.parse(
      readFileSync(join(root, "package.json"), "utf8"),
    ) as Record<string, unknown>;
    expect(manifest["dependencies"]).toBeUndefined();
  });

  // @req NFR:config-settings/config.neutral
  it("reads no runtime global", () => {
    for (const source of sources) {
      expect(source).not.toMatch(
        /\b(process|window|location|document|globalThis)\b/,
      );
      expect(source).not.toMatch(/from\s+["']node:/);
    }
  });

  // @req NFR:config-settings/config.pure
  it("returns the same result for the same providers", () => {
    const build = () =>
      createConfig([
        objectProvider("a", { x: 1, y: "two" }),
        objectProvider("b", { y: "three" }),
      ]);
    const one = build();
    const two = build();
    expect(one.get("x")).toBe(two.get("x"));
    expect(one.get("y")).toBe(two.get("y"));
    expect(one.reload().get("y")).toBe("three");
  });

  it("does not use clock or randomness", () => {
    for (const source of sources) {
      expect(source).not.toMatch(/Date\.now|new Date|Math\.random/);
    }
  });
});
