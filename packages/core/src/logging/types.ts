export type Severity = "debug" | "warning" | "error";

export type ActionModifier =
  | Severity
  | "mark"
  | "start"
  | "cancel"
  | "fail"
  | "complete";

/**
 * The error shape that a Logger serializes. Any error with these fields qualifies.
 *
 * @req FR:logging/$log-error
 */
export interface LogError {
  code: string;
  message: string;
  source?: string;
  correlationId?: string;
  innerError?: LogError;
  exception?: unknown;
}

/** @req FR:logging/log.error */
export interface SerializedError {
  code: string;
  message: string;
  /** @req FR:logging/log.error.source */
  source?: string;
  correlationId?: string;
  innerError?: SerializedError;
  /**
   * Support correlates a generic wrapper code against telemetry using this
   * even when there is no `innerError` chain.
   * @req FR:logging/log.error.exception-name
   */
  exceptionName?: string;
}

/** @req FR:logging/$log-record */
export interface LogRecord {
  source: string;
  action: string;
  actionModifier: ActionModifier;
  data?: Record<string, unknown>;
  sessionId: string;
  userId: string;
  timestamp: string;
  duration: number;
}

/** @req FR:logging/$log-provider */
export interface LogProvider {
  emit(record: LogRecord): void;
  /** @req FR:logging/redact.bypass */
  unredacted?: boolean;
  /** @req FR:logging/logger.emit.accepts */
  accepts?(record: LogRecord): boolean;
}

/** @req FR:logging/$log-options */
export interface LogOptions {
  actionModifier?: ActionModifier;
  duration?: number;
}

export interface Operation {
  trace(data?: Record<string, unknown>): void;
  cancel(data?: Record<string, unknown>): void;
  fail(error: LogError, data?: Record<string, unknown>): void;
  complete(data?: Record<string, unknown>): void;
}

export interface Logger {
  debug(
    action: string,
    data?: Record<string, unknown>,
    options?: LogOptions,
  ): void;
  warn(
    action: string,
    error?: LogError,
    data?: Record<string, unknown>,
    options?: LogOptions,
  ): void;
  error(
    action: string,
    error: LogError,
    data?: Record<string, unknown>,
    options?: LogOptions,
  ): void;
  trace(
    action: string,
    data?: Record<string, unknown>,
    options?: LogOptions,
  ): void;
  start(action: string, data?: Record<string, unknown>): Operation;
}
