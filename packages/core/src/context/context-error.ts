import type { Slot } from './slot.js';

/** Error from a Context or its builder. Names the slot or the extension involved. */
export class ContextError extends Error {
  /** @param slot Name of the slot that caused the error, when one did. */
  constructor(
    message: string,
    readonly slot?: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = 'ContextError';
  }

  /** A read found no value for the slot. */
  static missing(slot: Slot<unknown>): ContextError {
    return new ContextError(
      `Slot '${slot.name}' has no value. Add the extension that provides it to Genesis.create.`,
      slot.name,
    );
  }

  /** A factory read its own slot while it ran. */
  static circular(slot: Slot<unknown>): ContextError {
    return new ContextError(
      `Slot '${slot.name}' reads itself while it is built. Read the other slot later, not in the constructor.`,
      slot.name,
    );
  }

  /** A second registration targeted a slot that already has a value. */
  static duplicate(slot: Slot<unknown>): ContextError {
    return new ContextError(
      `Slot '${slot.name}' already has a value. Register each slot once.`,
      slot.name,
    );
  }
}
