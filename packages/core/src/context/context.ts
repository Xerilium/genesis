import { ContextError } from "./context-error.js";
import type { Slot } from "./slot.js";

/** What a Context holds for one slot. A factory becomes a value on the first read. */
export type SlotEntry =
  | { readonly kind: "value"; readonly value: unknown }
  | {
      readonly kind: "factory";
      readonly factory: (context: Context) => unknown;
    }
  | { readonly kind: "running" };

/**
 * The services of one application, built once at the composition root.
 *
 * A Context is read-only. Build one with `Genesis.create`.
 *
 * @req FR:runtime-conventions/context.output
 * @req FR:runtime-conventions/pattern.state.shared
 */
export class Context {
  readonly #entries: Map<Slot<unknown>, SlotEntry>;

  /** Use `Genesis.create`. The builder hands over its entries here. */
  constructor(entries: ReadonlyMap<Slot<unknown>, SlotEntry>) {
    this.#entries = new Map(entries);
  }

  /**
   * @req FR:runtime-conventions/context.read
   * @req FR:runtime-conventions/context.read.missing
   * @req FR:runtime-conventions/context.provide.factory.lazy
   * @req FR:runtime-conventions/context.provide.factory.once
   * @req FR:runtime-conventions/context.provide.factory.circular
   * @req FR:runtime-conventions/context.provide.factory.retry
   * @req FR:runtime-conventions/pattern.global
   */
  get<T>(slot: Slot<T>): T {
    const entry = this.#entries.get(slot);
    if (!entry) throw ContextError.missing(slot);
    if (entry.kind === "value") return entry.value as T;
    if (entry.kind === "running") throw ContextError.circular(slot);
    this.#entries.set(slot, { kind: "running" });
    try {
      const value = entry.factory(this) as T;
      this.#entries.set(slot, { kind: "value", value });
      return value;
    } catch (error) {
      this.#entries.set(slot, entry);
      throw error;
    }
  }

  /** @req FR:runtime-conventions/context.read.has */
  has(slot: Slot<unknown>): boolean {
    return this.#entries.has(slot);
  }
}
