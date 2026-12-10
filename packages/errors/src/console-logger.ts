import type { AppError } from "./app-error.js";
import type { ErrorLogger } from "./types.js";

// An allowlist, so `detail` and `exception` never reach the console.
function serialize(error: AppError): Record<string, unknown> {
  return {
    code: error.code,
    message: error.message,
    source: error.source,
    correlationId: error.correlationId,
    innerCode: error.innerError?.code,
  };
}

/**
 * @req FR:error-handling/error.logger.default
 * @req FR:error-handling/error.detail.no-log
 */
export const consoleLogger: ErrorLogger = {
  warn: (action, data) => console.warn(action, data ?? {}),
  error: (action, error, data) =>
    console.error(action, { ...serialize(error), ...data }),
};
