import { builtInCatalog } from "./catalog.js";
import { consoleLogger } from "./console-logger.js";
import type { ErrorCatalog, ErrorLocalizer, ErrorLogger } from "./types.js";

export interface ErrorsConfig {
  catalog?: ErrorCatalog;
  localizer?: ErrorLocalizer;
  logger?: ErrorLogger;
}

let current: ErrorsConfig = {};

/**
 * Connects the registry, the active locale, and the logger. Calling it with no
 * argument restores every default.
 *
 * @req FR:error-handling/error.@configure
 * @req FR:error-handling/error.reset
 */
export function configureErrors(config: ErrorsConfig = {}): void {
  current = { ...config };
}

/** @req FR:error-handling/error.catalog.builtin-fallback */
export function lookupMessage(code: string): string | undefined {
  return current.catalog?.message(code) ?? builtInCatalog.message(code);
}

/** @req FR:error-handling/error.catalog.builtin-fallback */
export function lookupMitigation(code: string): string | undefined {
  return current.catalog?.mitigation(code) ?? builtInCatalog.mitigation(code);
}

export function getLocalizer(): ErrorLocalizer | undefined {
  return current.localizer;
}

/** @req FR:error-handling/error.logger.default */
export function getLogger(): ErrorLogger {
  return current.logger ?? consoleLogger;
}
