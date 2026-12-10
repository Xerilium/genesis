import type { LogProvider, LogRecord } from "./types.js";

export interface BufferProvider extends LogProvider {
  drain(): LogRecord[];
}

// @req FR:logging/providers.buffer
export function bufferProvider(capacity: number): BufferProvider {
  let records: LogRecord[] = [];
  return {
    // @req FR:logging/providers.buffer.fifo
    emit(record) {
      records.push(record);
      if (records.length > capacity) records.shift();
    },
    // @req FR:logging/providers.buffer.flush
    drain() {
      const out = records;
      records = [];
      return out;
    },
  };
}
