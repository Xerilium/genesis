import { BufferProvider } from "./buffer.js";
import { Redact } from "./redact.js";
import type { LogError, LogProvider } from "./types.js";

/** @req FR:logging/providers.buffer.fifo */
export const BUFFER_CAPACITY = 1000;

/**
 * The providers of one Context, and the errors that its Loggers already logged.
 *
 * @req FR:logging/providers.registry
 */
export class LogRegistry {
  #providers: LogProvider[];
  #buffer: BufferProvider | null;
  // @req FR:logging/log.error.logged
  readonly #logged = new WeakSet<LogError>();

  // @req FR:logging/providers.buffer
  constructor() {
    this.#buffer = new BufferProvider(BUFFER_CAPACITY);
    this.#providers = [this.#buffer];
  }

  /**
   * @req FR:logging/providers.@api
   * @req FR:logging/providers.input
   * @req FR:logging/providers.buffer.flush
   */
  init(options: { providers: LogProvider[] }): void {
    const next = [...options.providers];
    if (this.#buffer) {
      for (const record of this.#buffer.drain()) {
        // Mirrors the Logger dispatch. Keep the two in step, or the pre-init
        // window the buffer exists for would skip redaction.
        // @req FR:logging/providers.buffer.flush.redact
        // @req FR:logging/redact.bypass
        let redacted: typeof record | null = null;
        for (const provider of next) {
          // @req FR:logging/providers.buffer.flush.accepts
          if (provider.accepts && !provider.accepts(record)) continue;
          const toEmit = provider.unredacted
            ? record
            : (redacted ??= Redact.record(record));
          // @req FR:logging/providers.isolate
          try {
            provider.emit(toEmit);
          } catch {
            // A misbehaving provider must not block other providers from
            // receiving the replayed record.
          }
        }
      }
      this.#buffer = null;
    }
    this.#providers = next;
  }

  /** @req FR:logging/providers.registry */
  getProviders(): LogProvider[] {
    return this.#providers;
  }

  /** @req FR:logging/log.error.logged */
  markLogged(error: LogError): void {
    this.#logged.add(error);
  }

  /** @req FR:logging/logger.was-logged */
  wasLogged(error: LogError): boolean {
    return this.#logged.has(error);
  }
}
