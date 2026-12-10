export const MITIGATION_KEY_SUFFIX = '_mitigation';
export const DESCRIPTION_KEY_SUFFIX = '_description';

/** Names the keys that a code owns in a locale catalog. */
export class CatalogKeys {
  /**
   * A sibling underscore-suffixed key, not a nested one, because the code's OWN
   * key already holds `message` as a flat string value; i18next's default
   * `.`-key-nesting would require that key to become an object instead,
   * colliding with its existing string value in the same catalog.
   *
   * @req FR:error-registry/$mitigation-key
   */
  static mitigation(code: string): string {
    return `${code}${MITIGATION_KEY_SUFFIX}`;
  }

  /**
   * Build-time only: the locale generator writes this key for translators and
   * tooling; nothing resolves it at runtime.
   *
   * @req FR:error-registry/$description-key
   */
  static description(code: string): string {
    return `${code}${DESCRIPTION_KEY_SUFFIX}`;
  }
}
