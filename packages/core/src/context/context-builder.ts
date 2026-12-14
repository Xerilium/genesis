import { Context, type SlotEntry } from "./context.js";
import { ContextError } from "./context-error.js";
import type { Slot } from "./slot.js";

/**
 * Collects slot values while `Genesis.create` runs, then builds the Context.
 *
 * @req FR:runtime-conventions/context.provide
 * @req FR:runtime-conventions/$context-builder
 */
export class ContextBuilder {
  readonly #entries = new Map<Slot<unknown>, SlotEntry>();

  /** @req FR:runtime-conventions/context.provide.duplicate */
  provide<T>(slot: Slot<T>, value: T): this {
    return this.#add(slot, { kind: "value", value });
  }

  /**
   * Register a factory. The Context runs it on the first read of the slot, and
   * passes itself in, so a class gets its Context without a global or a lazy lookup.
   *
   * @req FR:runtime-conventions/context.provide.factory
   * @req FR:runtime-conventions/pattern.unit.class
   * @req FR:runtime-conventions/pattern.cycles
   */
  provideFactory<T>(slot: Slot<T>, factory: (context: Context) => T): this {
    return this.#add(slot, { kind: "factory", factory });
  }

  has(slot: Slot<unknown>): boolean {
    return this.#entries.has(slot);
  }

  /**
   * Build a read-only Context. Later registrations do not reach it.
   *
   * @req FR:runtime-conventions/context.sealed
   */
  build(): Context {
    return new Context(this.#entries);
  }

  #add<T>(slot: Slot<T>, entry: SlotEntry): this {
    if (this.#entries.has(slot)) throw ContextError.duplicate(slot);
    this.#entries.set(slot, entry);
    return this;
  }
}
