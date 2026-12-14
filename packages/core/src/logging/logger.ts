import type { Context } from "../context/context.js";
import { Redact } from "./redact.js";
import type { LogRegistry } from "./registry.js";
import { LoggingSlots } from "./slots.js";
import type {
  ActionModifier,
  LogError,
  LogOptions,
  LogProvider,
  LogRecord,
  Logger as LoggerInstance,
  Operation,
  SerializedError,
} from "./types.js";

/**
 * @req FR:logging/logger.emit
 * @req FR:logging/redact.record
 * @req FR:logging/redact.bypass
 */
function dispatch(providers: LogProvider[], record: LogRecord): void {
  let redacted: LogRecord | null = null;
  for (const provider of providers) {
    // @req FR:logging/logger.emit.accepts
    if (provider.accepts && !provider.accepts(record)) continue;
    const toEmit = provider.unredacted
      ? record
      : (redacted ??= Redact.record(record));
    // @req FR:logging/providers.isolate
    try {
      provider.emit(toEmit);
    } catch {
      // Intentionally swallow, so a misbehaving provider cannot poison the rest.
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
  // data); its constructor name is a safe, always-a-class-name correlation signal,
  // the only cause signal at all when there is no innerError chain.
  // @req FR:logging/log.error.exception-name
  if (err.exception instanceof Error)
    out.exceptionName = err.exception.constructor.name;
  return out;
}

/**
 * A supplied error's serialized shape overrides any caller-supplied `error`
 * key. Only the handed error is stamped with `source`; a nested `innerError`
 * keeps whatever source it carried.
 * @req FR:logging/log.error
 */
function mergeErrorData(
  registry: LogRegistry,
  data: Record<string, unknown> | undefined,
  error: LogError | undefined,
  source: string,
): Record<string, unknown> | undefined {
  if (error === undefined) return data;
  // @req FR:logging/log.error.logged
  registry.markLogged(error);
  // @req FR:logging/log.error.source
  // @req FR:logging/log.error.source.keep-origin
  if (error.source === undefined) error.source = source;
  return { ...(data ?? {}), error: serializeError(error) };
}

// @req FR:logging/logger.timestamp
function now(): string {
  return new Date(performance.timeOrigin + performance.now()).toISOString();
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
  context: Context,
  source: string,
  action: string,
  actionModifier: ActionModifier,
  data: Record<string, unknown> | undefined,
  duration: number,
  options: LogOptions | undefined,
): void {
  // @req FR:logging/session.opaque
  const { sessionId, userId } = context.get(LoggingSlots.session).get();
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
  dispatch(context.get(LoggingSlots.registry).getProviders(), record);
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
  context: Context,
  source: string,
  action: string,
  initial: Record<string, unknown> | undefined,
): Operation {
  const registry = context.get(LoggingSlots.registry);
  const accumulated: Record<string, unknown> = initial ? { ...initial } : {};
  const startMark = performance.now();
  // Initial 'start' record carries duration 0.
  emit(context, source, action, "start", { ...accumulated }, 0, undefined);

  const emitWith = (
    modifier: ActionModifier,
    data: Record<string, unknown> | undefined,
    error?: LogError,
  ): void => {
    // Caller-supplied raw data accumulates across the operation; the error
    // envelope on `.fail` only attaches to the failing record so the error
    // does not leak into later `.trace`/`.complete` emits if the handle is
    // misused after fail.
    if (data) Object.assign(accumulated, data);
    emit(
      context,
      source,
      action,
      modifier,
      mergeErrorData(registry, { ...accumulated }, error, source),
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
 * @req FR:logging/logger.@api
 * @req FR:logging/logger.input
 * @req FR:logging/logger.defaults
 * @req FR:logging/log.@api.debug
 * @req FR:logging/log.@api.warn
 * @req FR:logging/log.@api.error
 * @req FR:logging/log.input
 * @req FR:logging/log.severity-modifier
 * @req FR:logging/trace.@api
 * @req FR:logging/trace.input
 * @req FR:logging/trace.modifier
 * @req FR:logging/start.@api
 * @req FR:logging/start.input
 * @req FR:logging/start.modifier
 */
function create(context: Context, source: string): LoggerInstance {
  const registry = context.get(LoggingSlots.registry);
  const logger: LoggerInstance = {
    debug: (action, data, options) =>
      emit(context, source, action, "debug", data, 0, options),
    warn: (action, error, data, options) =>
      emit(
        context,
        source,
        action,
        "warning",
        mergeErrorData(registry, data, error, source),
        0,
        options,
      ),
    error: (action, error, data, options) =>
      emit(
        context,
        source,
        action,
        "error",
        mergeErrorData(registry, data, error, source),
        0,
        options,
      ),
    trace: (action, data, options) =>
      emit(context, source, action, "mark", data, 0, options),
    start: (action, data) => makeOperation(context, source, action, data),
  };
  return Object.freeze(logger);
}

/**
 * Creates Loggers and installs providers. Holds no state; the Context holds it.
 * A Context built without the logging extension has no logging, and these
 * functions throw the Context's missing-slot error.
 */
export class Logger {
  static create(context: Context, source: string): LoggerInstance {
    return create(context, source);
  }

  /** @req FR:logging/providers.@api */
  static init(context: Context, options: { providers: LogProvider[] }): void {
    context.get(LoggingSlots.registry).init(options);
  }

  /** @req FR:logging/logger.was-logged */
  static wasLogged(context: Context, error: LogError): boolean {
    return context.get(LoggingSlots.registry).wasLogged(error);
  }
}
