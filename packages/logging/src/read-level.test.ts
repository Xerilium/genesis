import { describe, expect, it } from "vitest";
import { readLoggingLevel } from "./level.js";

describe("readLoggingLevel", () => {
  // @req FR:logging/level.@function
  // @req FR:logging/level.input
  it("reads the logging.level key from the config reader", () => {
    const keys: string[] = [];
    const config = {
      get: (key: string) => {
        keys.push(key);
        return "logs";
      },
    };
    expect(readLoggingLevel(config)).toBe("Logs");
    expect(keys).toEqual(["logging.level"]);
  });

  // @req FR:logging/level.parse.default
  it("returns Telemetry when the config reader has no value", () => {
    expect(readLoggingLevel({ get: () => "" })).toBe("Telemetry");
  });
});
