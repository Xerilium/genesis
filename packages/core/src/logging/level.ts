/** @req FR:logging/level.@type */
export type LoggingLevel = "Telemetry" | "Logs" | "None";

/**
 * Reads and tests the logging level. Holds no state.
 *
 * @req FR:logging/level.@api
 */
export class Level {
  /** @req FR:logging/level.parse */
  static parse(raw: string | undefined): LoggingLevel {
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
   * True when telemetry is enabled for the given level, that is, the user has
   * not opted out. `None` is the sole opt-out value. Consumers gate the
   * durable telemetry identifier and any telemetry provider on this, and never
   * compare a level to `'None'` themselves (see `.xe/standards/logging.md`).
   *
   * @req FR:logging/level.opt-out
   */
  static isTelemetryEnabled(level: LoggingLevel): boolean {
    return level !== "None";
  }
}
