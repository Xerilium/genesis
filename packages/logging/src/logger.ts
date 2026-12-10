import { getSession } from "./session.js";

import { redact } from "./redact.js";
import { getProviders, init } from "./registry.js";
import type {
  ActionModifier,
  LogOptions,
  LogRecord,
  Logger as LoggerInstance,
  Operation,
  SerializedError,
  LogError,
} from "./types.js";

/**
 * @req FR:logging/logger.emit
 * @req FR:logging/logger.redact
 * @req FR:logging/logger.redact.bypass
 */
function dispatch(record: LogRecord): void {
  let redacted: LogRecord | null = null;
  for (const provider of getProviders()) {
    const toEmit = provider.unredacted ? record : (redacted ??= redact(record));
    // @req FR:logging/providers.isolate
    try {
      provider.emit(toEmit);
    } catch {
      // Intentionally swallow — keeping a misbehaving provider from poisoning the rest.
    }
  }
}

// @req FR:logging/log.error
function serializeError(err: LogError): SerializedError {
  // @req FR:logging/log.error.no-detail
  const out: SerializedError = {
    code: err.code,
    message: err.message,
  };
  if (err.source !== undefined) out.source = err.source;
  if (err.correlationId !== undefined) out.correlationId = err.correlationId;
  // @req FR:logging/log.error.inner
  if (err.innerError !== undefined)
    out.innerError = serializeError(err.innerError);
  // The exception's own MESSAGE never ships to telemetry (may embed user/customer
  // data); its constructor name is a safe, always-a-class-name correlation signal —
  // the only cause signal at all when there's no innerError chain.
  // @req FR:logging/log.error.exception-name
  if (err.exception instanceof Error)
    out.exceptionName = err.exception.constructor.name;
  return out;
}

/**
 * A supplied LogError's serialized shape overrides any caller-supplied `error`
 * key. Only the handed error is stamped with `source`; a nested `innerError`
 * keeps whatever source it carried.
 * @req FR:logging/log.error
 */
function mergeErrorData(
  data: Record<string, unknown> | undefined,
  error: LogError | undefined,
  source: string,
): Record<string, unknown> | undefined {
  if (error === undefined) return data;
  // @req FR:logging/log.error.source
  // @req FR:logging/log.error.source.keep-origin
  if (error.source === undefined) error.source = source;
  return { ...(data ?? {}), error: serializeError(error) };
}

// @req FR:logging/logger.timestamp
function now(): string {
  const instant = performance.timeOrigin + performance.now();
  const ms = Math.floor(instant);
  const micros = Math.floor((instant - ms) * 1000);
  return new Date(ms)
    .toISOString()
    .replace("Z", `${String(micros).padStart(3, "0")}Z`);
}

/**
 * Providers self-filter on the records they accept, so this emits to every
 * provider unchanged.
 *
 * @req FR:logging/logger.defaults
 * @req FR:logging/log.output
 * @req FR:logging/trace.output
 * @req FR:logging/start.output
 */
function emit(
  source: string,
  action: string,
  actionModifier: ActionModifier,
  data: Record<string, unknown> | undefined,
  duration: number,
  options: LogOptions | undefined,
): void {
  // @req NFR:logging/no-customer-data.opaque-ids
  const { sessionId, userId } = getSession();
  const record: LogRecord = {
    source,
    action,
    actionModifier: options?.actionModifier ?? actionModifier,
    sessionId,
    userId,
    timestamp: now(),
    duration: options?.duration ?? duration,
    ...(data !== undefined ? { data } : {}),
  };
  dispatch(record);
}

/**
 * @req FR:logging/start.operation.source-action
 * @req FR:logging/start.operation.data
 * @req FR:logging/start.operation.duration
 * @req FR:logging/start.operation.trace
 * @req FR:logging/start.operation.cancel
 * @req FR:logging/start.operation.fail
 * @req FR:logging/start.operation.complete
 */
function makeOperation(
  source: string,
  action: string,
  initial: Record<string, unknown> | undefined,
): Operation {
  const accumulated: Record<string, unknown> = initial ? { ...initial } : {};
  const startMark = performance.now();
  // Initial 'start' record carries duration 0.
  emit(source, action, "start", { ...accumulated }, 0, undefined);

  const emitWith = (
    modifier: ActionModifier,
    data: Record<string, unknown> | undefined,
    error?: LogError,
  ): void => {
    // Caller-supplied raw data accumulates across the operation; the LogError
    // envelope on `.fail` only attaches to the failing record so the error
    // does not leak into later `.trace`/`.complete` emits if the handle is
    // misused after fail.
    if (data) Object.assign(accumulated, data);
    emit(
      source,
      action,
      modifier,
      mergeErrorData({ ...accumulated }, error, source),
      performance.now() - startMark,
      undefined,
    );
  };

  return {
    trace: (data) => emitWith("mark", data),
    cancel: (data) => emitWith("cancel", data),
    fail: (error, data) => emitWith("fail", data, error),
    complete: (data) => emitWith("complete", data),
  };
}

/**
 * @req FR:logging/logger.@function
 * @req FR:logging/logger.input
 * @req FR:logging/logger.defaults
 * @req FR:logging/log.@function.debug
 * @req FR:logging/log.@function.warn
 * @req FR:logging/log.@function.error
 * @req FR:logging/log.input
 * @req FR:logging/log.severity
 * @req FR:logging/trace.@function
 * @req FR:logging/trace.input
 * @req FR:logging/trace.modifier
 * @req FR:logging/start.@function
 * @req FR:logging/start.input
 * @req FR:logging/start.modifier
 */
function create(source: string): LoggerInstance {
  const logger: LoggerInstance = {
    debug: (action, data, options) =>
      emit(source, action, "debug", data, 0, options),
    warn: (action, error, data, options) =>
      emit(
        source,
        action,
        "warning",
        mergeErrorData(data, error, source),
        0,
        options,
      ),
    error: (action, error, data, options) =>
      emit(
        source,
        action,
        "error",
        mergeErrorData(data, error, source),
        0,
        options,
      ),
    trace: (action, data, options) =>
      emit(source, action, "mark", data, 0, options),
    start: (action, data) => makeOperation(source, action, data),
  };
  return Object.freeze(logger);
}

/** @req FR:logging/logger.@function */
export const Logger = {
  create,
  init,
};
