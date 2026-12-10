/**
 * Content packages extend this interface with one key per code. The value is the
 * params object for a formatted code, or `never` for a code with no placeholders.
 *
 * @req FR:error-handling/error.typed
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type
export interface RegisteredErrorCodes {}

/** @req FR:error-handling/error.typed.open */
export type ErrorCode = [keyof RegisteredErrorCodes] extends [never]
  ? string
  : (keyof RegisteredErrorCodes & string) | "ErrorUnhandled";

export type FormattedErrorCode = [keyof RegisteredErrorCodes] extends [never]
  ? string
  : {
      [K in keyof RegisteredErrorCodes & string]: [
        RegisteredErrorCodes[K],
      ] extends [never]
        ? never
        : K;
    }[keyof RegisteredErrorCodes & string];

export type SimpleErrorCode = [keyof RegisteredErrorCodes] extends [never]
  ? string
  : Exclude<ErrorCode, FormattedErrorCode>;

export type ErrorParams<C extends string = string> = [
  keyof RegisteredErrorCodes,
] extends [never]
  ? Record<string, unknown>
  : C extends keyof RegisteredErrorCodes
    ? RegisteredErrorCodes[C]
    : never;

/**
 * The registry view that `AppError` reads.
 * @req FR:error-handling/$catalog
 */
export interface ErrorCatalog {
  /** English template for a code; undefined when unregistered. */
  message(code: string): string | undefined;
  /** English next steps for a code; undefined when none. */
  mitigation(code: string): string | undefined;
}

/**
 * The active locale view that `AppError` reads. `get` MUST return the raw
 * catalog value, with no placeholder filling or nesting.
 * @req FR:error-handling/$localizer
 */
export interface ErrorLocalizer {
  readonly language: string;
  has(key: string): boolean;
  get(key: string): unknown;
}

/**
 * The logger view that `AppError` and `ErrorBoundary` write to.
 * @req FR:error-handling/$logger
 */
export interface ErrorLogger {
  warn(action: string, data?: Record<string, unknown>): void;
  error(
    action: string,
    error: import("./app-error.js").AppError,
    data?: Record<string, unknown>,
  ): void;
}

/** Options accepted by every `AppError` factory call. */
export interface AppErrorOptions {
  source?: string;
  correlationId?: string;
  exception?: unknown;
  innerError?: import("./app-error.js").AppError;
  detail?: string;
}
