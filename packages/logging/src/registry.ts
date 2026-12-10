import { bufferProvider, type BufferProvider } from "./buffer.js";
import { redact } from "./redact.js";
import type { LogProvider } from "./types.js";

/** @req FR:logging/providers.buffer.fifo */
export const BUFFER_CAPACITY = 1000;

interface RegistryState {
  providers: LogProvider[];
  buffer: BufferProvider | null;
}

function freshBuffer(): BufferProvider {
  return bufferProvider(BUFFER_CAPACITY);
}

const state: RegistryState = {
  providers: [],
  buffer: null,
};

function installBufferDefault(): void {
  const buf = freshBuffer();
  state.buffer = buf;
  state.providers = [buf];
}

// @req FR:logging/providers.buffer
installBufferDefault();

/**
 * @req FR:logging/providers.@function
 * @req FR:logging/providers.input
 * @req FR:logging/providers.registry
 * @req FR:logging/providers.buffer.flush
 * @req FR:logging/providers.buffer.flush.redact
 */
export function init(options: { providers: LogProvider[] }): void {
  const next = [...options.providers];
  if (state.buffer) {
    const records = state.buffer.drain();
    for (const record of records) {
      // Mirrors logger.ts `dispatch` — keep the two in step, or the pre-init
      // window the buffer exists for would skip redaction.
      // @req FR:logging/logger.redact
      // @req FR:logging/logger.redact.bypass
      let redacted: typeof record | null = null;
      for (const provider of next) {
        const toEmit = provider.unredacted
          ? record
          : (redacted ??= redact(record));
        try {
          provider.emit(toEmit);
        } catch {
          // A misbehaving provider must not block other providers from
          // receiving the replayed record.
        }
      }
    }
    state.buffer = null;
  }
  state.providers = next;
}

/** @req FR:logging/providers.registry */
export function getProviders(): LogProvider[] {
  return state.providers;
}

/** Test-only: reset registry to its module-load state (default buffer reinstalled as the sole provider). */
export function _resetLoggingForTests(): void {
  installBufferDefault();
}
