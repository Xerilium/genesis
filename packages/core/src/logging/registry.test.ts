import { beforeEach, describe, expect, it } from "vitest";
import { BUFFER_CAPACITY, LogRegistry } from "./registry.js";
import type { LogProvider, LogRecord } from "./types.js";

const makeProvider = (): LogProvider & { records: LogRecord[] } => {
  const records: LogRecord[] = [];
  return { records, emit: (r) => records.push(r) };
};

const fakeRecord = (n: number): LogRecord => ({
  source: "Test",
  action: `Act${n}`,
  actionModifier: "debug",
  sessionId: "s",
  userId: "u",
  timestamp: "2000-05-24T00:00:00.000Z",
  duration: 0,
});

describe("LogRegistry", () => {
  let registry: LogRegistry;

  beforeEach(() => {
    registry = new LogRegistry();
  });

  /** @req FR:logging/providers.buffer */
  it("default registered provider before Logger.init is a buffer that captures emits", () => {
    const providers = registry.getProviders();
    expect(providers).toHaveLength(1);
    providers[0]!.emit(fakeRecord(1));
    providers[0]!.emit(fakeRecord(2));
    // The buffer is opaque to callers; verify capture indirectly via replay on init.
    const sink = makeProvider();
    registry.init({ providers: [sink] });
    expect(sink.records.map((r) => r.action)).toEqual(["Act1", "Act2"]);
  });

  /** @req FR:logging/providers.buffer.flush */
  it("Logger.init replays buffered records into every new provider in emission order", () => {
    const buf = registry.getProviders()[0]!;
    buf.emit(fakeRecord(1));
    buf.emit(fakeRecord(2));
    buf.emit(fakeRecord(3));
    const a = makeProvider();
    const b = makeProvider();
    registry.init({ providers: [a, b] });
    expect(a.records.map((r) => r.action)).toEqual(["Act1", "Act2", "Act3"]);
    expect(b.records.map((r) => r.action)).toEqual(["Act1", "Act2", "Act3"]);
  });

  /** @req FR:logging/providers.buffer.flush */
  it("post-init emits go to providers only; buffer is detached", () => {
    const buf = registry.getProviders()[0]!;
    buf.emit(fakeRecord(1));
    const sink = makeProvider();
    registry.init({ providers: [sink] });
    expect(sink.records).toHaveLength(1);
    // After init the registered providers should be [sink], no buffer.
    expect(registry.getProviders()).toEqual([sink]);
    // A subsequent emit through the active registry goes only to sink, once.
    registry.getProviders()[0]!.emit(fakeRecord(2));
    expect(sink.records).toHaveLength(2);
  });

  /** @req FR:logging/providers.buffer.fifo */
  it("buffer is bounded at BUFFER_CAPACITY with oldest evicted on overflow", () => {
    expect(BUFFER_CAPACITY).toBe(1000);
    const buf = registry.getProviders()[0]!;
    // Emit capacity + 5 records; oldest 5 should be evicted.
    for (let i = 0; i < BUFFER_CAPACITY + 5; i++) {
      buf.emit(fakeRecord(i));
    }
    const sink = makeProvider();
    registry.init({ providers: [sink] });
    expect(sink.records).toHaveLength(BUFFER_CAPACITY);
    // First retained record is the 6th emitted (index 5)
    expect(sink.records[0]!.action).toBe("Act5");
    expect(sink.records[BUFFER_CAPACITY - 1]!.action).toBe(
      `Act${BUFFER_CAPACITY + 4}`,
    );
  });

  /**
   * @req FR:logging/providers.registry
   * @req FR:logging/providers.@api
   * @req FR:logging/providers.input
   */
  it("a second Logger.init call replaces the first (last-wins)", () => {
    const a = makeProvider();
    const b = makeProvider();
    registry.init({ providers: [a] });
    registry.init({ providers: [b] });
    expect(registry.getProviders()).toEqual([b]);
  });

  /** @req FR:logging/providers.registry */
  it("Logger.init is callable with empty providers; registry holds [] (no buffer reinstated)", () => {
    registry.init({ providers: [] });
    expect(registry.getProviders()).toEqual([]);
  });

  /** @req FR:logging/providers.buffer.flush */
  it("a provider that throws during replay does not block other providers", () => {
    const buf = registry.getProviders()[0]!;
    buf.emit(fakeRecord(1));
    buf.emit(fakeRecord(2));
    const bad: LogProvider = {
      emit: () => {
        throw new Error("boom");
      },
    };
    const good = makeProvider();
    expect(() => registry.init({ providers: [bad, good] })).not.toThrow();
    expect(good.records.map((r) => r.action)).toEqual(["Act1", "Act2"]);
  });

  /** @req FR:logging/providers.buffer.flush.accepts */
  it("replay skips a provider that declines the record", () => {
    const buf = registry.getProviders()[0]!;
    buf.emit(fakeRecord(1));
    buf.emit({ ...fakeRecord(2), actionModifier: "error" });
    const picky = {
      ...makeProvider(),
      accepts: (r: LogRecord) => r.actionModifier === "error",
    };
    registry.init({ providers: [picky] });
    expect(picky.records.map((r) => r.action)).toEqual(["Act2"]);
  });

  /**
   * @req FR:logging/redact.record
   * @req FR:logging/providers.buffer.flush.redact
   */
  it("buffer-flush replay redacts records before delivering to default providers", () => {
    const buf = registry.getProviders()[0]!;
    buf.emit({
      ...fakeRecord(1),
      data: { endpoint: "ops@example.com" },
    });
    const sink = makeProvider();
    registry.init({ providers: [sink] });
    expect(sink.records[0]!.data!.endpoint).toBe("{email}");
  });

  /** @req FR:logging/redact.bypass */
  it("buffer-flush replay delivers original records to providers with unredacted: true", () => {
    const buf = registry.getProviders()[0]!;
    buf.emit({
      ...fakeRecord(1),
      data: { endpoint: "ops@example.com" },
    });
    const rawRecords: LogRecord[] = [];
    const raw: LogProvider = {
      unredacted: true,
      emit: (r) => rawRecords.push(r),
    };
    registry.init({ providers: [raw] });
    expect(rawRecords[0]!.data!.endpoint).toBe("ops@example.com");
  });

  /** @req FR:logging/log.error.logged */
  it("remembers only the errors it was told about", () => {
    const seen = { code: "X", message: "x" };
    const other = { code: "X", message: "x" };
    registry.markLogged(seen);
    expect(registry.wasLogged(seen)).toBe(true);
    expect(registry.wasLogged(other)).toBe(false);
  });

  /** @req FR:logging/providers.registry */
  it("keeps no state between two registries", () => {
    const sink = makeProvider();
    registry.init({ providers: [sink] });
    expect(new LogRegistry().getProviders()).not.toEqual([sink]);
  });
});
