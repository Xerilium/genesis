/**
 * Key and string value store. The browser `Storage` objects fit it.
 *
 * @req FR:runtime-conventions/builtin.storage
 * @req FR:runtime-conventions/$key-value-store
 */
export interface KeyValueStore {
  /** Return null for a key that is not set. */
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
