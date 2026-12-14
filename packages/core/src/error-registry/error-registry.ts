import type { Context } from "../context/context.js";
import { AppError, type CreateRest } from "../errors/app-error.js";
import { CatalogKeys } from "./catalog-keys.js";
import type { ErrorCode } from "./registered-error-codes.js";

/**
 * The logger view that errors write to. Any logger with these two methods fits.
 *
 * @req FR:error-registry/$error-logger
 */
export interface ErrorLogger {
  warn(
    action: string,
    error: AppError | undefined,
    data?: Record<string, unknown>,
  ): void;
  error(action: string, error: AppError): void;
}

/**
 * The active-locale view that errors read. An i18next instance fits.
 *
 * @req FR:error-registry/$error-translator
 */
export interface ErrorTranslator {
  readonly language: string;
  t(key: string, options?: Record<string, unknown>): unknown;
  exists(key: string): boolean;
}

/**
 * Collaborators that the registry reads from the Context. Each is optional.
 * The registry calls them on use, never at install, so the logging and locale
 * areas can read the registry back from the Context without a cycle.
 *
 * @req FR:error-registry/compose.input
 */
export interface ErrorRegistryOptions {
  /** Returns the logger for a source. Default: no logging. */
  logger?: (context: Context, source: string) => ErrorLogger;
  /** Returns the active locale, or `undefined` when none is active. Default: none. */
  translator?: (context: Context) => ErrorTranslator | undefined;
}

/**
 * The registered error codes of one Context.
 *
 * @req FR:error-registry/compose.@api
 * @req FR:error-registry/compose.isolated
 */
export class ErrorRegistry {
  readonly #messages = new Map<string, string>();
  // Keyed by raw code, not the catalog's suffixed key — that suffix only matters
  // where a catalog is read by string key.
  readonly #mitigations = new Map<string, string>();
  readonly #loggers = new Map<string, ErrorLogger>();

  constructor(
    private readonly context: Context,
    private readonly options: ErrorRegistryOptions = {},
  ) {}

  /**
   * @req FR:error-registry/compose.@function
   * @req FR:error-registry/compose.input
   * @req FR:error-registry/compose.merge
   * @req FR:error-registry/compose.duplicates
   */
  registerCodes(messages: Record<string, string>): void {
    ErrorRegistry.#merge(this.#messages, messages, "registerCodes");
  }

  /**
   * @req FR:error-registry/compose.@function.mitigations
   * @req FR:error-registry/compose.input
   * @req FR:error-registry/compose.merge
   * @req FR:error-registry/compose.duplicates
   * @req FR:error-registry/compose.duplicates.mitigations
   */
  registerMitigations(mitigations: Record<string, string>): void {
    ErrorRegistry.#merge(this.#mitigations, mitigations, "registerMitigations");
  }

  /**
   * @req FR:error-registry/compose.@function.lookup
   * @req FR:error-registry/compose.lookup
   */
  lookupMessage(code: string): string | undefined {
    return this.#messages.get(code);
  }

  /**
   * @req FR:error-registry/compose.@function.lookup
   * @req FR:error-registry/compose.lookup.mitigation
   */
  lookupMitigation(code: string): string | undefined {
    return this.#mitigations.get(code);
  }

  /**
   * Keys must match what the locale generator writes to each package's
   * `locales/en/errors.json`, which other locales still load on demand.
   *
   * @req FR:error-registry/compose.@function.catalog
   */
  buildCatalog(): Record<string, string> {
    const catalog: Record<string, string> = {};
    for (const [code, message] of this.#messages) {
      catalog[code] = message;
    }
    for (const [code, mitigation] of this.#mitigations) {
      catalog[CatalogKeys.mitigation(code)] = mitigation;
    }
    return catalog;
  }

  /**
   * Build an error from a registered code. Same as `AppError.create`, with this
   * registry as the source of the code.
   *
   * @req FR:error-handling/error.@factory
   */
  create<C extends ErrorCode>(code: C, ...rest: CreateRest<C>): AppError {
    return AppError.create(this, code, ...rest);
  }

  /**
   * The active locale, or `undefined` when none is configured.
   *
   * @req FR:error-registry/compose.@function.collaborators
   * @req FR:error-registry/compose.lazy
   */
  translator(): ErrorTranslator | undefined {
    return this.options.translator?.(this.context);
  }

  /**
   * The logger for a source. Quiet when no logger is configured.
   *
   * @req FR:error-registry/compose.@function.collaborators
   * @req FR:error-registry/compose.lazy
   */
  logger(source: string): ErrorLogger {
    let logger = this.#loggers.get(source);
    if (!logger) {
      logger = this.options.logger?.(this.context, source) ?? QUIET;
      this.#loggers.set(source, logger);
    }
    return logger;
  }

  static #merge(
    target: Map<string, string>,
    incoming: Record<string, string>,
    fnName: string,
  ): void {
    for (const [code, value] of Object.entries(incoming)) {
      const existing = target.get(code);
      // @req FR:error-registry/compose.duplicates
      if (existing !== undefined && existing !== value) {
        throw new Error(
          `${fnName}: duplicate code "${code}" — already registered as "${existing}", refused new value "${value}"`,
        );
      }
      // @req FR:error-registry/compose.duplicates.idempotent
      if (existing === undefined) {
        target.set(code, value);
      }
    }
  }
}

const QUIET: ErrorLogger = {
  warn: () => undefined,
  error: () => undefined,
};
