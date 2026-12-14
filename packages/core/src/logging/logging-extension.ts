import type { ContextBuilder } from "../context/context-builder.js";
import type { ContextExtension } from "../context/context-extension.js";
import { Slots } from "../context/slots.js";
import { Dangerously, type DangerousSettings } from "./dangerously.js";
import { LogRegistry } from "./registry.js";
import { LogSession, type SessionStores } from "./session.js";
import { LoggingSlots } from "./slots.js";

/** Options for {@link LoggingExtension}. */
export interface LoggingOptions {
  /** Where the session ID and user ID live. Default the Context storage for both. */
  stores?: SessionStores;
  /** What `Dangerously` reads. Default: level unset, console off, not development, no transport. */
  sensitive?: DangerousSettings;
}

const QUIET: DangerousSettings = {
  level: () => undefined,
  consoleEnabled: () => false,
  development: () => false,
};

/**
 * Registers the logging slots on a Context.
 *
 * @req FR:logging/context.extension
 * @req FR:logging/context.no-area-imports
 */
export class LoggingExtension implements ContextExtension {
  readonly name = "logging";

  constructor(private readonly options: LoggingOptions = {}) {}

  /**
   * @req FR:logging/context.isolated
   * @req FR:logging/session.context-storage
   */
  install(builder: ContextBuilder): void {
    const { stores, sensitive } = this.options;
    builder
      .provideFactory(LoggingSlots.registry, () => new LogRegistry())
      .provideFactory(
        LoggingSlots.session,
        (context) =>
          new LogSession(
            context,
            stores ?? {
              session: context.get(Slots.storage),
              user: context.get(Slots.storage),
            },
          ),
      )
      .provideFactory(
        LoggingSlots.dangerously,
        (context) => new Dangerously(context, sensitive ?? QUIET),
      );
  }
}
