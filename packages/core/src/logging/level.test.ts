import { describe, expect, it } from "vitest";
import { Level } from "./level.js";

describe("Level.parse", () => {
  /**
   * @req FR:logging/level.parse
   * @req FR:logging/level.@type
   * @req FR:logging/level.@api
   */
  it.each([
    ["Telemetry", "Telemetry"],
    ["telemetry", "Telemetry"],
    ["Logs", "Logs"],
    ["LOGS", "Logs"],
    ["None", "None"],
    ["none", "None"],
  ] as const)("parses %s (case-insensitive) to %s", (raw, expected) => {
    expect(Level.parse(raw)).toBe(expected);
  });

  /** @req FR:logging/level.parse.default */
  it.each([undefined, "", "nonsense"])(
    "defaults unset/empty/unrecognized (%s) to Telemetry (fail-open)",
    (raw) => {
      expect(Level.parse(raw)).toBe("Telemetry");
    },
  );
});

describe("Level.isTelemetryEnabled", () => {
  /** @req FR:logging/level.opt-out */
  it("is false only for None (the sole opt-out sentinel)", () => {
    expect(Level.isTelemetryEnabled("None")).toBe(false);
    expect(Level.isTelemetryEnabled("Telemetry")).toBe(true);
    expect(Level.isTelemetryEnabled("Logs")).toBe(true);
  });
});
