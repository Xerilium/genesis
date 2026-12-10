/**
 * One setting value.
 * @req FR:config-settings/$value
 */
export type GenConfigValue = string | number | boolean;

/**
 * One layer source: a name and a function that returns flat key/value pairs.
 * @req FR:config-settings/$provider
 */
export interface GenConfigProvider {
  /** Non-empty name that errors use. */
  readonly name: string;
  /** Returns the pairs. Config calls it once for each `GenConfig`. */
  read(): Readonly<Record<string, GenConfigValue>>;
}
