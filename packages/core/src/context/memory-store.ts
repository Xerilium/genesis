import type { KeyValueStore } from "./key-value-store.js";

/**
 * Store that keeps its values in the instance.
 *
 * @req FR:runtime-conventions/builtin.storage.instance
 * @req FR:runtime-conventions/pattern.state.owner
 */
export class MemoryStore implements KeyValueStore {
  readonly #values = new Map<string, string>();

  /** @req FR:runtime-conventions/builtin.storage.missing */
  getItem(key: string): string | null {
    return this.#values.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.#values.set(key, value);
  }

  removeItem(key: string): void {
    this.#values.delete(key);
  }
}
