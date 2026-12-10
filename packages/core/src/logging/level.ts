/** @req FR:logging/level.@type */
export type LoggingLevel = 'Telemetry' | 'Logs' | 'None';

/** Reads and tests the logging level. Holds no state. */
export const Level = {
  /** @req FR:logging/level.parse */
  parse(raw: string | undefined): LoggingLevel {
    switch (raw?.toLowerCase()) {
      case 'logs':
        return 'Logs';
      case 'none':
        return 'None';
      // @req FR:logging/level.parse.default
      default:
        return 'Telemetry';
    }
  },

  /**
   * True when telemetry is enabled for the given level, that is, the user has
   * not opted out. `None` is the sole opt-out sentinel. Consumers gate the
   * durable telemetry identifier and any telemetry provider on this.
   *
   * Every consumer that gates telemetry MUST call this instead of comparing a
   * level to `'None'` itself. A second, independent `=== 'None'` check would
   * silently stop tracking the opt-out sentinel if it ever changes.
   *
   * @req FR:logging/level.opt-out
   * @req FR:logging/level.opt-out.single-check
   */
  isTelemetryEnabled(level: LoggingLevel): boolean {
    return level !== 'None';
  },
};
