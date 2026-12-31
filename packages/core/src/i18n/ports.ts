/**
 * Reads the settings that i18n needs. An app adapts its config reader to this shape.
 *
 * @req FR:i18n/context.@ports
 */
export interface ConfigReader {
  /**
   * Returns the value for a key, or `undefined` when the key is not set.
   */
  get(key: string): string | undefined;
  isEnabled(key: string): boolean;
}

/**
 * Receives the warnings that i18n raises. An app adapts its logger to this shape.
 */
export interface I18nLogger {
  warn(
    source: string,
    action: string,
    code: string,
    properties?: Record<string, unknown>,
  ): void;
}
