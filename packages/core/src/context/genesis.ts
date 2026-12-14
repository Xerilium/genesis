import { SystemClock, type Clock } from "./clock.js";
import type { Context } from "./context.js";
import { ContextBuilder } from "./context-builder.js";
import { ContextError } from "./context-error.js";
import type { ContextExtension } from "./context-extension.js";
import type { KeyValueStore } from "./key-value-store.js";
import { MemoryStore } from "./memory-store.js";
import { Slots } from "./slots.js";

/**
 * Options for {@link Genesis.create}.
 *
 * @req FR:runtime-conventions/context.input
 */
export interface GenesisOptions {
  /** Installed in order. Default none. */
  extensions?: readonly ContextExtension[];
  /** Default the system clock. */
  clock?: Clock;
  /** Default an in-memory store. */
  storage?: KeyValueStore;
}

/**
 * The composition root. Build one Context here and pass it on.
 *
 * @req FR:runtime-conventions/pattern.unit.helper
 */
export class Genesis {
  /**
   * @req FR:runtime-conventions/context.@api
   * @req FR:runtime-conventions/context.create
   * @req FR:runtime-conventions/context.builtin
   * @req FR:runtime-conventions/context.install
   * @req FR:runtime-conventions/context.create.isolated
   * @req FR:runtime-conventions/builtin.clock.default
   * @req FR:runtime-conventions/builtin.storage.default
   * @req FR:runtime-conventions/context.install.failure
   * @req FR:runtime-conventions/context.install.failure.cause
   */
  static create(options: GenesisOptions = {}): Context {
    const builder = new ContextBuilder()
      .provide(Slots.clock, options.clock ?? new SystemClock())
      .provide(Slots.storage, options.storage ?? new MemoryStore());
    for (const extension of options.extensions ?? []) {
      try {
        extension.install(builder);
      } catch (cause) {
        const reason = cause instanceof Error ? cause.message : String(cause);
        throw new ContextError(
          `Extension '${extension.name}' failed to install. ${reason}`,
          undefined,
          {
            cause,
          },
        );
      }
    }
    return builder.build();
  }
}
