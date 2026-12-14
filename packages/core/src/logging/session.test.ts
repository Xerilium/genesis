import { beforeEach, describe, expect, it } from "vitest";
import type { Context } from "../context/context.js";
import type { KeyValueStore } from "../context/key-value-store.js";
import { MemoryStore } from "../context/memory-store.js";
import { Logger } from "./logger.js";
import { LoggingTest } from "./test/logging-test.js";
import type { LogRecord } from "./types.js";
import { LoggingSlots } from "./slots.js";

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

/** A store whose reads, writes, or both throw. */
class BrokenStore extends MemoryStore {
  constructor(
    private readonly reads: boolean,
    private readonly writes: boolean,
  ) {
    super();
  }

  override getItem(key: string): string | null {
    if (this.reads) throw new Error("blocked");
    return super.getItem(key);
  }

  override setItem(key: string, value: string): void {
    if (this.writes) throw new Error("blocked");
    super.setItem(key, value);
  }
}

function capture(context: Context): LogRecord[] {
  const records: LogRecord[] = [];
  Logger.init(context, {
    providers: [{ unredacted: true, emit: (r) => records.push(r) }],
  });
  return records;
}

function build(session: KeyValueStore, user: KeyValueStore): Context {
  return LoggingTest.context({ stores: { session, user } });
}

describe("LogSession", () => {
  let session: MemoryStore;
  let user: MemoryStore;

  beforeEach(() => {
    session = new MemoryStore();
    user = new MemoryStore();
  });

  /**
   * @req FR:logging/session.session-id
   * @req FR:logging/session.@api
   * @req FR:logging/session.opaque
   */
  it("creates a random session ID and stores it", () => {
    const context = build(session, user);
    const { sessionId } = context.get(LoggingSlots.session).get();
    expect(sessionId).toMatch(UUID);
    expect(session.getItem("logging.sessionId")).toBe(sessionId);
  });

  /**
   * @req FR:logging/session.session-id
   * @req FR:logging/session.@api
   * @req FR:logging/session.opaque
   */
  it("returns the same session ID on every call", () => {
    const logs = build(session, user).get(LoggingSlots.session);
    expect(logs.get().sessionId).toBe(logs.get().sessionId);
  });

  /**
   * @req FR:logging/session.session-id
   * @req FR:logging/session.@api
   * @req FR:logging/session.opaque
   */
  it("creates a new session ID when the session store is empty", () => {
    const first = build(session, user)
      .get(LoggingSlots.session)
      .get().sessionId;
    const second = build(new MemoryStore(), user)
      .get(LoggingSlots.session)
      .get().sessionId;
    expect(second).not.toBe(first);
  });

  /** @req FR:logging/session.user-id */
  it("creates a random user ID and stores it", () => {
    const { userId } = build(session, user).get(LoggingSlots.session).get();
    expect(userId).toMatch(UUID);
    expect(user.getItem("logging.userId")).toBe(userId);
  });

  /** @req FR:logging/session.user-id */
  it("keeps the user ID when the session store changes", () => {
    const first = build(session, user).get(LoggingSlots.session).get().userId;
    const second = build(new MemoryStore(), user)
      .get(LoggingSlots.session)
      .get().userId;
    expect(second).toBe(first);
  });

  /** @req FR:logging/session.opaque */
  it("derives each ID from a random source only", () => {
    const a = build(new MemoryStore(), new MemoryStore())
      .get(LoggingSlots.session)
      .get();
    const b = build(new MemoryStore(), new MemoryStore())
      .get(LoggingSlots.session)
      .get();
    expect(a.sessionId).not.toBe(b.sessionId);
    expect(a.userId).not.toBe(b.userId);
    expect(a.sessionId).not.toBe(a.userId);
  });

  /** @req FR:logging/session.context-storage */
  it("uses the Context storage for both IDs when no stores are given", () => {
    const context = LoggingTest.context();
    const { sessionId, userId } = context.get(LoggingSlots.session).get();
    expect(sessionId).toMatch(UUID);
    expect(userId).toMatch(UUID);
  });

  describe("when a store fails", () => {
    /** @req FR:logging/session.storage-fallback */
    it.each([
      ["reads", new BrokenStore(true, false)],
      ["writes", new BrokenStore(false, true)],
    ])(
      "falls back to one stable in-memory ID when the session store %s throw",
      (_name, broken) => {
        const logs = build(broken, user).get(LoggingSlots.session);
        const first = logs.get().sessionId;
        expect(first).toMatch(UUID);
        expect(logs.get().sessionId).toBe(first);
      },
    );

    /** @req FR:logging/session.storage-fallback */
    it.each([
      ["reads", new BrokenStore(true, false)],
      ["writes", new BrokenStore(false, true)],
    ])(
      "falls back to one stable in-memory ID when the user store %s throw",
      (_name, broken) => {
        const logs = build(session, broken).get(LoggingSlots.session);
        const first = logs.get().userId;
        expect(first).toMatch(UUID);
        expect(logs.get().userId).toBe(first);
      },
    );

    /** @req FR:logging/session.storage-fallback.warn-once */
    it("warns once for the session store, however often it is read", () => {
      const context = build(new BrokenStore(true, false), user);
      const records = capture(context);
      const logs = context.get(LoggingSlots.session);
      logs.get();
      logs.get();
      const warnings = records.filter((r) => r.action === "ResolveSessionId");
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toMatchObject({
        source: "Session",
        actionModifier: "warning",
        data: { storage: "session", fallback: "Memory" },
      });
    });

    /** @req FR:logging/session.storage-fallback.warn-once */
    it("warns once for the user store, however often it is read", () => {
      const context = build(session, new BrokenStore(true, false));
      const records = capture(context);
      const logs = context.get(LoggingSlots.session);
      logs.get();
      logs.get();
      expect(records.filter((r) => r.action === "ResolveUserId")).toHaveLength(
        1,
      );
    });

    /** @req FR:logging/session.storage-fallback.warn-once */
    it("warns once for each store when both fail", () => {
      const context = build(
        new BrokenStore(true, false),
        new BrokenStore(true, false),
      );
      const records = capture(context);
      context.get(LoggingSlots.session).get();
      expect(records.map((r) => r.action).sort()).toEqual([
        "ResolveSessionId",
        "ResolveUserId",
      ]);
    });

    /** @req FR:logging/session.storage-fallback.warn-once */
    it("emits no warning when the stores work", () => {
      const context = build(session, user);
      const records = capture(context);
      context.get(LoggingSlots.session).get();
      expect(records).toEqual([]);
    });
  });
});
