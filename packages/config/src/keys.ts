const KEY = /^[a-z][a-z0-9-]*(\.[a-z][a-z0-9-]*)*$/;
const SEGMENT = /^[a-z][a-z0-9-]*$/;

/**
 * Tests a key: dot-separated lowercase kebab-case segments that start with a letter.
 * @req FR:config-settings/create.keys.format
 */
export function isKey(key: string): boolean {
  return KEY.test(key);
}

/** Tests one key segment, such as a flag name. */
export function isSegment(segment: string): boolean {
  return SEGMENT.test(segment);
}
