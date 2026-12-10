// @req NFR:logging/no-dependencies
export type {
  ActionModifier,
  Logger as LoggerInstance,
  LogError,
  LogOptions,
  LogProvider,
  LogRecord,
  Operation,
  Severity,
} from "./types.js";
export { Logger } from "./logger.js";
export { getSession } from "./session.js";
export type { Session } from "./session.js";
export { redact, registerRedactionRule } from "./redact.js";
export type { RedactionRule } from "./redact.js";
export type { LoggingLevel } from "./level.js";
export {
  parseLoggingLevel,
  isTelemetryEnabled,
  readLoggingLevel,
} from "./level.js";
export { consoleProvider } from "./providers/console.js";
