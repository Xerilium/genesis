import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Context } from "../../context/context.js";
import { Logger } from "../logger.js";
import { LoggingTest } from "../test/logging-test.js";
import type { LogRecord } from "../types.js";
import { ConsoleProvider } from "./console.js";

const baseRecord: Omit<LogRecord, "actionModifier"> = {
  source: "test",
  action: "something",
  data: { foo: 1 },
  sessionId: "session-1",
  userId: "user-1",
  timestamp: "2000-05-12T00:00:00.000Z",
  duration: 0,
};

describe("ConsoleProvider", () => {
  let debugSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let logSpy: ReturnType<typeof vi.spyOn>;

  let context: Context;

  beforeEach(() => {
    context = LoggingTest.context();
    debugSpy = vi.spyOn(console, "debug").mockImplementation(() => undefined);
    warnSpy = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    logSpy = vi.spyOn(console, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  /** @req FR:logging/providers.console */
  it("routes debug records to console.debug", () => {
    new ConsoleProvider().emit({ ...baseRecord, actionModifier: "debug" });
    expect(debugSpy).toHaveBeenCalledOnce();
  });

  /** @req FR:logging/providers.console */
  it("routes warning records to console.warn", () => {
    new ConsoleProvider().emit({ ...baseRecord, actionModifier: "warning" });
    expect(warnSpy).toHaveBeenCalledOnce();
  });

  /** @req FR:logging/providers.console */
  it("routes error records to console.error", () => {
    new ConsoleProvider().emit({ ...baseRecord, actionModifier: "error" });
    expect(errorSpy).toHaveBeenCalledOnce();
  });

  /** @req FR:logging/providers.console */
  it("routes telemetry records (mark/start/cancel/complete) to console.log", () => {
    for (const mod of ["mark", "start", "cancel", "complete"] as const) {
      new ConsoleProvider().emit({ ...baseRecord, actionModifier: mod });
    }
    expect(logSpy).toHaveBeenCalledTimes(4);
  });

  // @req FR:logging/providers.console.fail
  it("routes a failed operation record to console.error", () => {
    new ConsoleProvider().emit({ ...baseRecord, actionModifier: "fail" });
    expect(errorSpy).toHaveBeenCalledOnce();
    expect(logSpy).not.toHaveBeenCalled();
  });

  // @req FR:logging/providers.console.unredacted
  it("receives records unredacted when registered with the logger, unlike a default provider", () => {
    const redacted: LogRecord[] = [];
    Logger.init(context, {
      providers: [new ConsoleProvider(), { emit: (r) => redacted.push(r) }],
    });
    Logger.create(context, "Test").debug("Act", {
      endpoint: "ops@example.com",
    });

    const sent = debugSpy.mock.calls[0]![0] as LogRecord;
    expect(sent.data!.endpoint).toBe("ops@example.com");
    expect(redacted[0]!.data!.endpoint).toBe("{email}");
  });

  // @req FR:logging/providers.console.errors-only
  it("writes only warning, error, and fail records when errors-only", () => {
    const provider = new ConsoleProvider({ errorsOnly: true });
    for (const actionModifier of [
      "debug",
      "mark",
      "warning",
      "error",
      "fail",
    ] as const) {
      provider.emit({ ...baseRecord, actionModifier });
    }
    expect(debugSpy).not.toHaveBeenCalled();
    expect(logSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledOnce();
    expect(errorSpy).toHaveBeenCalledTimes(2);
  });

  // @req FR:logging/providers.console.errors-only.redacted
  it("keeps redaction on when errors-only", () => {
    expect(new ConsoleProvider({ errorsOnly: true }).unredacted).toBe(false);
  });

  // @req FR:logging/providers.console.errors-only.accepts
  it("declines every record it would drop when errors-only", () => {
    const errorsOnly = new ConsoleProvider({ errorsOnly: true });
    const accepted = (
      [
        "debug",
        "mark",
        "start",
        "complete",
        "warning",
        "error",
        "fail",
      ] as const
    ).filter((actionModifier) =>
      errorsOnly.accepts!({ ...baseRecord, actionModifier }),
    );
    expect(accepted).toEqual(["warning", "error", "fail"]);
    expect(new ConsoleProvider().accepts).toBeUndefined();
  });

  // @req FR:logging/providers.console.unredacted
  it("prints the full record through Logger, unredacted (email and GUID stay verbatim)", () => {
    Logger.init(context, { providers: [new ConsoleProvider()] });
    Logger.create(context, "ConsoleUnredacted").trace("Probe", {
      who: "zed.quartz@example.com",
      account: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    });

    expect(logSpy).toHaveBeenCalledOnce();
    const printed = logSpy.mock.calls[0]![0] as LogRecord;
    expect(printed.data).toEqual({
      who: "zed.quartz@example.com",
      account: "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee",
    });
  });
});
