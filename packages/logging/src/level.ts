// @req FR:logging/level.@type
export type LoggingLevel = "Telemetry" | "Logs" | "None";

// @req FR:logging/level.parse
export function parseLoggingLevel(raw: string | undefined): LoggingLevel {
  switch (raw?.toLowerCase()) {
    case "logs":
      return "Logs";
    case "none":
      return "None";
    // @req FR:logging/level.parse.default
    default:
      return "Telemetry";
  }
}

/**
 * True when the user has not opted out. `None` is the only opt-out value.
 * Consumers call this, never their own `'None'` test.
 *
 * @req FR:logging/level.opt-out
 * @req FR:logging/level.opt-out.single-check
 */
export function isTelemetryEnabled(level: LoggingLevel): boolean {
  return level !== "None";
}

/**
 * Reads the `logging.level` setting from a config reader, such as `Config`.
 *
 * @req FR:logging/level.@function
 * @req FR:logging/level.input
 */
export function readLoggingLevel(config: {
  get(key: string): string;
}): LoggingLevel {
  return parseLoggingLevel(config.get("logging.level"));
}
