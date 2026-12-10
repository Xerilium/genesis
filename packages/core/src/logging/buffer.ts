import type { LogProvider, LogRecord } from './types.js';

/**
 * Holds records in memory until `drain` hands them over.
 *
 * @req FR:logging/providers.buffer
 */
export class BufferProvider implements LogProvider {
  #records: LogRecord[] = [];

  constructor(readonly capacity: number) {}

  /** @req FR:logging/providers.buffer.fifo */
  emit(record: LogRecord): void {
    this.#records.push(record);
    if (this.#records.length > this.capacity) this.#records.shift();
  }

  /** @req FR:logging/providers.buffer.flush */
  drain(): LogRecord[] {
    const out = this.#records;
    this.#records = [];
    return out;
  }
}
