import { describe, expect, it } from "vitest";
import { isTelemetryEnabled, parseLoggingLevel } from "./level.js";

describe("parseLoggingLevel", () => {
  /**
   * @req FR:logging/level.parse
   * @req FR:logging/level.@type
   */
  it.each([
    ["Telemetry", "Telemetry"],
    ["telemetry", "Telemetry"],
    ["Logs", "Logs"],
    ["LOGS", "Logs"],
    ["None", "None"],
    ["none", "None"],
  ] as const)("parses %s (case-insensitive) to %s", (raw, expected) => {
    expect(parseLoggingLevel(raw)).toBe(expected);
  });

  /**
   * @req FR:logging/level.parse.default
   */
  it.each([undefined, "", "nonsense"])(
    "defaults unset/empty/unrecognized (%s) to Telemetry (fail-open)",
    (raw) => {
      expect(parseLoggingLevel(raw)).toBe("Telemetry");
    },
  );
});

describe("isTelemetryEnabled", () => {
  /** @req FR:logging/level.opt-out */
  it("is false only for None (the sole opt-out sentinel)", () => {
    expect(isTelemetryEnabled("None")).toBe(false);
    expect(isTelemetryEnabled("Telemetry")).toBe(true);
    expect(isTelemetryEnabled("Logs")).toBe(true);
  });
});
