import { beforeEach, describe, expect, it } from "vitest";
import type { LogError } from "./types.js";

const AppError = {
  create: (code: string, fields: Partial<LogError> = {}): LogError => ({
    code,
    message: "Something went wrong.",
    ...fields,
  }),
};
import { Logger } from "./logger.js";
import { init, _resetLoggingForTests } from "./registry.js";
import { _resetSessionForTests } from "./session.js";
import type { LogProvider, LogRecord } from "./types.js";

const captureProvider = (): LogProvider & { records: LogRecord[] } => {
  const records: LogRecord[] = [];
  return { records, emit: (r) => records.push(r) };
};

describe("Logger", () => {
  beforeEach(() => {
    _resetLoggingForTests();
    _resetSessionForTests();
    sessionStorage.clear();
    localStorage.clear();
  });

  /**
   * @req FR:logging/logger.@function
   * @req FR:logging/logger.input
   */
  it("Logger.create(source) returns a Logger exposing debug/warn/error/trace/start", () => {
    const logger = Logger.create("Test");
    expect(typeof logger.debug).toBe("function");
    expect(typeof logger.warn).toBe("function");
    expect(typeof logger.error).toBe("function");
    expect(typeof logger.trace).toBe("function");
    expect(typeof logger.start).toBe("function");
  });

  it("Logger interface has no .info or .derive", () => {
    const logger = Logger.create("Test") as unknown as Record<string, unknown>;
    expect(logger.info).toBeUndefined();
    expect(logger.derive).toBeUndefined();
  });

  /** @req FR:logging/logger.defaults */
  it("attaches the source supplied at Logger.create to every record", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("MySource").debug("Act");
    expect(cap.records[0]!.source).toBe("MySource");
  });

  /**
   * @req FR:logging/logger.emit
   * @req FR:logging/$log-provider
   */
  it("emits every record to every registered provider", () => {
    const a = captureProvider();
    const b = captureProvider();
    init({ providers: [a, b] });
    Logger.create("S").debug("Act");
    expect(a.records).toHaveLength(1);
    expect(b.records).toHaveLength(1);
  });

  /** @req FR:logging/providers.isolate */
  it("continues delivering to remaining providers when one provider throws", () => {
    const bad: LogProvider = {
      emit: () => {
        throw new Error("boom");
      },
    };
    const good = captureProvider();
    init({ providers: [bad, good] });
    expect(() => Logger.create("S").debug("Act")).not.toThrow();
    expect(good.records).toHaveLength(1);
  });

  /**
   * @req FR:logging/logger.timestamp
   * @req FR:logging/$log-record
   * @req FR:logging/log.output
   */
  it("timestamp is ISO-8601 with sub-millisecond precision", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").debug("Act");
    expect(cap.records[0]!.timestamp).toMatch(
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{6}Z$/,
    );
  });

  /** @req FR:logging/logger.timestamp */
  it("timestamp is derived from performance.now() + performance.timeOrigin", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const origin = performance.timeOrigin;
    const before = origin + performance.now();
    Logger.create("S").debug("Act");
    const after = origin + performance.now();
    const ts = new Date(cap.records[0]!.timestamp).getTime();
    expect(ts).toBeGreaterThanOrEqual(Math.floor(before));
    expect(ts).toBeLessThanOrEqual(Math.ceil(after));
  });

  /**
   * @req FR:logging/log.@function.debug
   * @req FR:logging/log.input
   */
  it("debug accepts (action, data?, options?) and emits", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const logger = Logger.create("S");
    logger.debug("A");
    logger.debug("B", { x: 1 });
    expect(cap.records).toHaveLength(2);
    expect(cap.records[0]!.action).toBe("A");
    expect(cap.records[1]!.data).toEqual({ x: 1 });
  });

  /**
   * @req FR:logging/log.@function.warn
   * @req FR:logging/log.input
   */
  it("warn accepts (action, error?, data?, options?) and emits", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const logger = Logger.create("S");
    logger.warn("C");
    logger.warn("D", AppError.create("ErrorUnhandled"));
    logger.warn("E", AppError.create("ErrorUnhandled"), { y: 2 });
    expect(cap.records).toHaveLength(3);
    expect(cap.records[2]!.data).toMatchObject({ y: 2 });
  });

  /**
   * @req FR:logging/log.@function.error
   * @req FR:logging/log.input
   */
  it("error accepts (action, error, data?, options?) and emits", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").error("D", AppError.create("ErrorUnhandled"), { y: 2 });
    expect(cap.records[0]!.data).toMatchObject({ y: 2 });
  });

  /** @req FR:logging/log.severity */
  it.each([
    ["debug", "debug"],
    ["warn", "warning"],
    ["error", "error"],
  ] as const)("method %s emits actionModifier %s", (method, mod) => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const logger = Logger.create("S");
    if (method === "error")
      logger.error("A", AppError.create("ErrorUnhandled"));
    else if (method === "warn") logger.warn("A");
    else logger.debug("A");
    expect(cap.records[0]!.actionModifier).toBe(mod);
  });

  /** @req FR:logging/log.error */
  it("error: data.error carries code, message, source, correlationId from the AppError", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const err = AppError.create("ErrorUnhandled", {
      source: "Example",
      correlationId: "abc-123",
    });
    Logger.create("S").error("Act", err);
    expect(cap.records[0]!.data!.error).toEqual({
      code: "ErrorUnhandled",
      message: "Something went wrong.",
      source: "Example",
      correlationId: "abc-123",
    });
  });

  /**
   * @req FR:logging/log.error.no-detail
   * @req FR:error-handling/error.detail.no-telemetry
   * @req FR:error-handling/error.detail.no-telemetry.raw-external
   */
  it("error: the display-only detail is NEVER emitted (top-level or inner chain)", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const inner = AppError.create("ErrorUnhandled", {
      source: "ARM",
      detail: "inner secret col",
    });
    const outer = AppError.create("SampleOperationFailed", {
      detail: "top secret col",
      innerError: inner,
    });
    Logger.create("S").error("Act", outer);
    const e = cap.records[0]!.data!.error as Record<string, unknown>;
    expect(e).not.toHaveProperty("detail");
    expect(e.innerError as Record<string, unknown>).not.toHaveProperty(
      "detail",
    );
    // Nothing anywhere in the serialized error carries the customer-data detail text.
    expect(JSON.stringify(e)).not.toContain("secret col");
  });

  /** @req FR:logging/log.error.exception-name */
  it("error: data.error.exceptionName carries the wrapped exception’s class name, never its message", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const exception = new Error("cell value 42 exceeded a limit");
    const err = AppError.create("ErrorUnhandled", { exception });
    Logger.create("S").error("Act", err);
    const e = cap.records[0]!.data!.error as Record<string, unknown>;
    expect(e.exceptionName).toBe("Error");
    expect(JSON.stringify(e)).not.toContain("cell value 42");
  });

  /** @req FR:logging/log.error.exception-name */
  it("error: exceptionName is the class name even when the instance name was rewritten with data", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const exception = new TypeError("x");
    exception.name = "Failed for tenant acme";
    Logger.create("S").error(
      "Act",
      AppError.create("ErrorUnhandled", { exception }),
    );
    const e = cap.records[0]!.data!.error as Record<string, unknown>;
    expect(e.exceptionName).toBe("TypeError");
  });

  /** @req FR:logging/log.error.exception-name */
  it("error: data.error.exceptionName is absent when there is no exception, or it is not an Error", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").error(
      "Act",
      AppError.create("ErrorUnhandled", { exception: "a string" }),
    );
    expect(
      (cap.records[0]!.data!.error as Record<string, unknown>).exceptionName,
    ).toBeUndefined();
  });

  /** @req FR:logging/log.error.inner */
  it("error: data.error.innerError is serialized recursively", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const inner = AppError.create("ErrorUnhandled", { source: "ARM" });
    const outer = AppError.create("SampleOperationFailed", {
      innerError: inner,
    });
    Logger.create("S").error("Act", outer);
    const e = cap.records[0]!.data!.error as Record<string, unknown>;
    expect(e.code).toBe("SampleOperationFailed");
    expect(e.innerError).toEqual({
      code: "ErrorUnhandled",
      message: "Something went wrong.",
      source: "ARM",
    });
  });

  /** @req FR:logging/log.error.source */
  it("error: stamps the logger source onto an error that names none, on the record and the object", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const err = AppError.create("ErrorUnhandled");
    expect(err.source).toBeUndefined();
    Logger.create("ApiClient").error("Query", err);
    const e = cap.records[0]!.data!.error as Record<string, unknown>;
    expect(e.source).toBe("ApiClient");
    // The same object surfaces to error displays, which read `error.source`.
    expect(err.source).toBe("ApiClient");
  });

  /** @req FR:logging/log.error.source */
  it("warn: stamps the logger source onto an error that names none", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const err = AppError.create("ErrorUnhandled");
    Logger.create("FilterBar").warn("Parse", err);
    expect(
      (cap.records[0]!.data!.error as Record<string, unknown>).source,
    ).toBe("FilterBar");
  });

  /** @req FR:logging/log.error.source.keep-origin */
  it("does not overwrite an error that already names its origin (ExternalError)", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const err = AppError.create("ErrorUnhandled", { source: "Example" });
    Logger.create("Auth").error("Token", err);
    expect(
      (cap.records[0]!.data!.error as Record<string, unknown>).source,
    ).toBe("Example");
    expect(err.source).toBe("Example");
  });

  /** @req FR:logging/log.error.source */
  it("stamps only the handed error, never a nested inner error that names none", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const inner = AppError.create("ErrorUnhandled");
    const outer = AppError.create("SampleOperationFailed", {
      innerError: inner,
    });
    Logger.create("Shell").error("Boot", outer);
    const e = cap.records[0]!.data!.error as Record<string, unknown>;
    expect(e.source).toBe("Shell");
    expect((e.innerError as Record<string, unknown>).source).toBeUndefined();
  });

  /** @req FR:logging/log.error.source */
  it("op.fail stamps the operation source onto an error that names none", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const err = AppError.create("ErrorUnhandled");
    Logger.create("ApiClient").start("Query").fail(err);
    const failRec = cap.records.find((r) => r.actionModifier === "fail")!;
    expect((failRec.data!.error as Record<string, unknown>).source).toBe(
      "ApiClient",
    );
    expect(err.source).toBe("ApiClient");
  });

  /** @req FR:logging/log.error */
  it("warn: data.error is absent when no error is supplied", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").warn("Act", undefined, { foo: "bar" });
    const data = cap.records[0]!.data;
    expect(data).toEqual({ foo: "bar" });
    expect(data && "error" in data).toBe(false);
  });

  /** @req FR:logging/log.error */
  it("warn: data.error overrides any caller-supplied error key in data", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").warn("Act", AppError.create("ErrorUnhandled"), {
      error: "spoof",
    } as Record<string, unknown>);
    expect(cap.records[0]!.data!.error).toMatchObject({
      code: "ErrorUnhandled",
    });
  });

  // FR:$log-record duration: 0 on single-action records
  /** @req FR:logging/$log-record */
  it("duration is 0 on single-action records", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").debug("A");
    expect(cap.records[0]!.duration).toBe(0);
  });

  /**
   * @req FR:logging/trace.@function
   * @req FR:logging/trace.input
   * @req FR:logging/trace.output
   */
  it("logger.trace(action, data?, options?) emits a record", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").trace("ActY", { z: 9 });
    expect(cap.records[0]!.action).toBe("ActY");
    expect(cap.records[0]!.data).toEqual({ z: 9 });
  });

  /** @req FR:logging/trace.modifier */
  it('logger.trace emits actionModifier "mark"', () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").trace("A");
    expect(cap.records[0]!.actionModifier).toBe("mark");
  });

  // Options override coverage
  /** @req FR:logging/$log-options */
  it("options.actionModifier overrides the API-derived modifier on debug/warn/error/trace", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const logger = Logger.create("S");
    logger.debug("A", undefined, { actionModifier: "mark" });
    logger.warn("B", undefined, undefined, { actionModifier: "cancel" });
    logger.error("C", AppError.create("ErrorUnhandled"), undefined, {
      actionModifier: "fail",
    });
    logger.trace("D", undefined, { actionModifier: "complete" });
    expect(cap.records.map((r) => r.actionModifier)).toEqual([
      "mark",
      "cancel",
      "fail",
      "complete",
    ]);
  });

  /** @req FR:logging/$log-options */
  it("options.duration overrides the system-set duration on every emit method", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const logger = Logger.create("S");
    logger.debug("A", undefined, { duration: 1234.5 });
    logger.warn("B", undefined, undefined, { duration: 6.78 });
    logger.error("C", AppError.create("ErrorUnhandled"), undefined, {
      duration: 9,
    });
    logger.trace("D", undefined, { duration: 0.001 });
    expect(cap.records.map((r) => r.duration)).toEqual([
      1234.5, 6.78, 9, 0.001,
    ]);
  });

  /**
   * @req FR:logging/start.@function
   * @req FR:logging/start.input
   * @req FR:logging/start.output
   */
  it("logger.start(action, data?) returns a handle with trace/cancel/fail/complete", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const op = Logger.create("S").start("Op");
    expect(typeof op.trace).toBe("function");
    expect(typeof op.cancel).toBe("function");
    expect(typeof op.fail).toBe("function");
    expect(typeof op.complete).toBe("function");
  });

  /** @req FR:logging/start.modifier */
  it('logger.start emits a record with actionModifier "start" immediately', () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").start("Op", { kickoff: true });
    expect(cap.records[0]!.actionModifier).toBe("start");
    expect(cap.records[0]!.action).toBe("Op");
    expect(cap.records[0]!.data).toEqual({ kickoff: true });
  });

  /** @req FR:logging/start.operation.source-action */
  it("handle methods emit with the same source and action as start()", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const op = Logger.create("MySrc").start("Op");
    op.trace();
    op.complete();
    for (const r of cap.records) {
      expect(r.source).toBe("MySrc");
      expect(r.action).toBe("Op");
    }
  });

  /** @req FR:logging/start.operation.data */
  it("handle accumulates data across calls", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const op = Logger.create("S").start("Op", { step: 0 });
    op.trace({ checkpoint: "a" });
    op.complete({ result: "ok" });
    expect(cap.records[0]!.data).toEqual({ step: 0 });
    expect(cap.records[1]!.data).toEqual({ step: 0, checkpoint: "a" });
    expect(cap.records[2]!.data).toEqual({
      step: 0,
      checkpoint: "a",
      result: "ok",
    });
  });

  /** @req FR:logging/start.operation.duration */
  it("handle sets duration > 0 on every record after the start record", async () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const op = Logger.create("S").start("Op");
    await new Promise((r) => setTimeout(r, 5));
    op.trace();
    op.complete();
    expect(cap.records[0]!.duration).toBe(0);
    expect(cap.records[1]!.duration).toBeGreaterThan(0);
    expect(cap.records[2]!.duration).toBeGreaterThanOrEqual(
      cap.records[1]!.duration,
    );
  });

  /** @req FR:logging/start.operation.trace */
  it('handle.trace emits actionModifier "mark"', () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").start("Op").trace();
    expect(cap.records[1]!.actionModifier).toBe("mark");
  });

  /** @req FR:logging/start.operation.cancel */
  it('handle.cancel emits actionModifier "cancel"', () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").start("Op").cancel();
    expect(cap.records[1]!.actionModifier).toBe("cancel");
  });

  /** @req FR:logging/start.operation.fail */
  it('handle.fail emits actionModifier "fail" with AppError shape in data.error', () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const op = Logger.create("S").start("Op", { step: 1 });
    op.fail(AppError.create("ErrorUnhandled"), { reason: "nope" });
    expect(cap.records[1]!.actionModifier).toBe("fail");
    expect(cap.records[1]!.data).toMatchObject({
      step: 1,
      reason: "nope",
      error: { code: "ErrorUnhandled" },
    });
  });

  /** @req FR:logging/start.operation.fail */
  it("handle.fail does not leak data.error into subsequent emits on the same handle", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    const op = Logger.create("S").start("Op", { step: 1 });
    op.fail(AppError.create("ErrorUnhandled"), { reason: "nope" });
    op.complete({ result: "ok" });
    expect(cap.records[1]!.data).toHaveProperty("error");
    const completeData = cap.records[2]!.data as Record<string, unknown>;
    expect(completeData).toMatchObject({
      step: 1,
      reason: "nope",
      result: "ok",
    });
    expect("error" in completeData).toBe(false);
  });

  /** @req FR:logging/start.operation.complete */
  it('handle.complete emits actionModifier "complete"', () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").start("Op").complete();
    expect(cap.records[1]!.actionModifier).toBe("complete");
  });

  /** @req FR:logging/logger.redact */
  it("default providers receive a redacted record", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").debug("Act", { endpoint: "ops@example.com" });
    expect(cap.records[0]!.data!.endpoint).toBe("{email}");
  });

  /** @req FR:logging/logger.redact.bypass */
  it("providers with unredacted: true receive the original record", () => {
    const records: LogRecord[] = [];
    const raw: LogProvider = { unredacted: true, emit: (r) => records.push(r) };
    init({ providers: [raw] });
    Logger.create("S").debug("Act", { endpoint: "ops@example.com" });
    expect(records[0]!.data!.endpoint).toBe("ops@example.com");
  });

  /** @req FR:logging/logger.redact */
  it("redacted provider and unredacted provider receive different copies in one dispatch", () => {
    const redacted = captureProvider();
    const rawRecords: LogRecord[] = [];
    const raw: LogProvider = {
      unredacted: true,
      emit: (r) => rawRecords.push(r),
    };
    init({ providers: [redacted, raw] });
    Logger.create("S").debug("Act", { endpoint: "ops@example.com" });
    expect(redacted.records[0]!.data!.endpoint).toBe("{email}");
    expect(rawRecords[0]!.data!.endpoint).toBe("ops@example.com");
  });

  /** @req FR:logging/logger.redact */
  it("error: data.error.message is redacted before reaching default providers", () => {
    const cap = captureProvider();
    init({ providers: [cap] });
    Logger.create("S").debug("Act", {
      error: { code: "X", source: "Y", message: "failed at ops@example.com" },
    });
    const errData = cap.records[0]!.data!.error as Record<string, unknown>;
    expect(errData.message as string).toContain("{email}");
    expect(errData.message as string).not.toContain("ops@example.com");
    expect(errData.code).toBe("X");
    expect(errData.source).toBe("Y");
  });
});
