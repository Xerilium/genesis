import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { consoleProvider } from "./console.js";
import type { LogRecord } from "../types.js";

const baseRecord: Omit<LogRecord, "actionModifier"> = {
  source: "test",
  action: "something",
  data: { foo: 1 },
  sessionId: "session-1",
  userId: "user-1",
  timestamp: "2026-05-12T00:00:00.000Z",
  duration: 0,
};

describe("consoleProvider", () => {
  let debugSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let logSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    debugSpy = vi.spyOn(console, "debug").mockImplementation(() => undefined);
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** @req FR:logging/console.write */
  it("routes debug records to console.debug", () => {
    consoleProvider().emit({ ...baseRecord, actionModifier: "debug" });
    expect(debugSpy).toHaveBeenCalledOnce();
  });

  /** @req FR:logging/console.write */
  it("routes warning records to console.warn", () => {
    consoleProvider().emit({ ...baseRecord, actionModifier: "warning" });
    expect(warnSpy).toHaveBeenCalledOnce();
  });

  /** @req FR:logging/console.write */
  it("routes error records to console.error", () => {
    consoleProvider().emit({ ...baseRecord, actionModifier: "error" });
    expect(errorSpy).toHaveBeenCalledOnce();
  });

  /** @req FR:logging/console.write */
  it("routes telemetry records (mark/start/cancel/fail/complete) to console.log", () => {
    for (const mod of [
      "mark",
      "start",
      "cancel",
      "fail",
      "complete",
    ] as const) {
      consoleProvider().emit({ ...baseRecord, actionModifier: mod });
    }
    expect(logSpy).toHaveBeenCalledTimes(5);
  });
});
