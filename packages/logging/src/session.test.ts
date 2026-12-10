import { beforeEach, describe, expect, it } from "vitest";
import { Logger } from "./logger.js";
import { _resetLoggingForTests } from "./registry.js";
import type { LogProvider, LogRecord } from "./types.js";
import { _resetSessionForTests, getSession } from "./session.js";

/** Install a capturing provider on a fresh registry and return its record sink. */
function captureRecords(): LogRecord[] {
  _resetLoggingForTests();
  const records: LogRecord[] = [];
  const cap: LogProvider = { emit: (r) => records.push(r) };
  Logger.init({ providers: [cap] });
  return records;
}

/** Replace a web-storage global with one that throws, run `fn`, then restore. */
function withBlockedStorage(
  name: "sessionStorage" | "localStorage",
  fn: () => void,
): void {
  const real = globalThis[name];
  Object.defineProperty(globalThis, name, {
    value: {
      getItem() {
        throw new Error("unavailable");
      },
    },
    configurable: true,
  });
  try {
    fn();
  } finally {
    Object.defineProperty(globalThis, name, {
      value: real,
      configurable: true,
    });
  }
}

/**
 * Replace a web-storage global with one that reads normally but throws on
 * every write — the Safari-private-mode / exhausted-quota case, which passes
 * `storageAvailable()`'s get-only probe.
 */
function withWriteBlockedStorage(
  name: "sessionStorage" | "localStorage",
  fn: () => void,
): void {
  const real = globalThis[name];
  const store = new Map<string, string>();
  Object.defineProperty(globalThis, name, {
    value: {
      getItem: (key: string): string | null =>
        store.has(key) ? store.get(key)! : null,
      setItem() {
        throw new Error("quota exceeded (test)");
      },
    },
    configurable: true,
  });
  try {
    fn();
  } finally {
    Object.defineProperty(globalThis, name, {
      value: real,
      configurable: true,
    });
  }
}

const warnings = (records: LogRecord[]): LogRecord[] =>
  records.filter((r) => r.actionModifier === "warning");

describe("getSession", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    _resetSessionForTests();
  });

  // @req FR:logging/session.@function
  // @req FR:logging/session.session-id
  it("generates and stores a session ID in sessionStorage on first call", () => {
    expect(sessionStorage.getItem("gen:logging:sessionId")).toBeNull();
    const { sessionId } = getSession();
    expect(sessionId).toMatch(/^[0-9a-f-]{36}$/);
    expect(sessionStorage.getItem("gen:logging:sessionId")).toBe(sessionId);
  });

  // @req FR:logging/session.session-id
  it("returns the same session ID across subsequent calls in the same session", () => {
    const first = getSession().sessionId;
    const second = getSession().sessionId;
    expect(second).toBe(first);
  });

  // @req FR:logging/session.session-id
  it("generates a new session ID when sessionStorage is cleared (new session)", () => {
    const first = getSession().sessionId;
    sessionStorage.clear();
    _resetSessionForTests();
    const second = getSession().sessionId;
    expect(second).not.toBe(first);
  });

  // @req FR:logging/session.user-id
  it("generates and stores a durable user ID in localStorage on first call", () => {
    expect(localStorage.getItem("gen:logging:userId")).toBeNull();
    const { userId } = getSession();
    expect(userId).toMatch(/^[0-9a-f-]{36}$/);
    expect(localStorage.getItem("gen:logging:userId")).toBe(userId);
  });

  // @req FR:logging/session.user-id
  it("returns the same user ID across subsequent calls", () => {
    const first = getSession().userId;
    const second = getSession().userId;
    expect(second).toBe(first);
  });

  // @req FR:logging/session.user-id
  it("user ID survives sessionStorage clear (durable across sessions)", () => {
    const first = getSession().userId;
    sessionStorage.clear();
    _resetSessionForTests();
    const second = getSession().userId;
    expect(second).toBe(first);
  });

  // @req FR:logging/session.opaque
  // @req NFR:logging/no-customer-data.opaque-ids
  it("generates IDs via crypto.randomUUID (RFC 4122 v4, not derived)", () => {
    const { sessionId } = getSession();
    expect(sessionId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  // @req FR:logging/session.opaque
  it("getSession accepts no arguments (no identity input)", () => {
    expect(getSession.length).toBe(0);
  });

  // @req FR:logging/session.session-id
  it("falls back to memory when sessionStorage is unavailable", () => {
    const real = globalThis.sessionStorage;
    Object.defineProperty(globalThis, "sessionStorage", {
      value: {
        getItem() {
          throw new Error("unavailable");
        },
      },
      configurable: true,
    });
    const { sessionId } = getSession();
    expect(sessionId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(getSession().sessionId).toBe(sessionId);
    Object.defineProperty(globalThis, "sessionStorage", {
      value: real,
      configurable: true,
    });
  });

  // @req FR:logging/session.user-id
  it("falls back to memory when localStorage is unavailable", () => {
    const real = globalThis.localStorage;
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem() {
          throw new Error("unavailable");
        },
      },
      configurable: true,
    });
    const { userId } = getSession();
    expect(userId).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
    expect(getSession().userId).toBe(userId);
    Object.defineProperty(globalThis, "localStorage", {
      value: real,
      configurable: true,
    });
  });

  // @req FR:logging/session.session-id
  it("handles sessionStorage getItem/setItem throwing after availability check passes", () => {
    let callCount = 0;
    const real = globalThis.sessionStorage;
    Object.defineProperty(globalThis, "sessionStorage", {
      value: {
        getItem() {
          if (callCount++ > 0) throw new Error("quota");
          return null;
        },
        setItem() {
          throw new Error("quota");
        },
      },
      configurable: true,
    });
    const { sessionId } = getSession();
    expect(typeof sessionId).toBe("string");
    Object.defineProperty(globalThis, "sessionStorage", {
      value: real,
      configurable: true,
    });
  });

  // @req FR:logging/session.storage-fallback
  it("warns once when sessionStorage is unavailable", () => {
    const records = captureRecords();
    withBlockedStorage("sessionStorage", () => {
      getSession();
    });
    const warns = warnings(records);
    expect(warns).toHaveLength(1);
    expect(warns[0]!.source).toBe("Session");
    expect(warns[0]!.action).toBe("ResolveSessionId");
    expect(warns[0]!.data).toMatchObject({
      storage: "sessionStorage",
      fallback: "Memory",
    });
  });

  // @req FR:logging/session.storage-fallback
  it("warns once when localStorage is unavailable", () => {
    const records = captureRecords();
    withBlockedStorage("localStorage", () => {
      getSession();
    });
    const warns = warnings(records);
    expect(warns).toHaveLength(1);
    expect(warns[0]!.source).toBe("Session");
    expect(warns[0]!.action).toBe("ResolveUserId");
    expect(warns[0]!.data).toMatchObject({
      storage: "localStorage",
      fallback: "Memory",
    });
  });

  // @req FR:logging/session.storage-fallback
  // @req FR:logging/session.storage-fallback.warn-once
  // `getSession()` runs on every emitted record, so a per-read warn would flood
  // the transport (and recurse through the warn's own session lookup).
  it("does not repeat the warning on subsequent reads", () => {
    const records = captureRecords();
    withBlockedStorage("sessionStorage", () => {
      getSession();
      getSession();
      getSession();
    });
    expect(warnings(records)).toHaveLength(1);
  });

  // @req FR:logging/session.storage-fallback
  // Both warns fire, once each, and the recursion terminates: emitting the
  // sessionId warn stamps the record with a userId, which re-enters the blocked
  // localStorage branch and emits the second warn nested inside the first (so
  // the inner record lands first — order is asserted as a set, not a sequence).
  it("warns once per storage when both are unavailable", () => {
    const records = captureRecords();
    withBlockedStorage("sessionStorage", () => {
      withBlockedStorage("localStorage", () => {
        getSession();
        getSession();
      });
    });
    expect(
      warnings(records)
        .map((r) => r.action)
        .sort(),
    ).toEqual(["ResolveSessionId", "ResolveUserId"]);
  });

  // @req FR:logging/session.storage-fallback
  it("emits no warning when storage is available", () => {
    const records = captureRecords();
    getSession();
    getSession();
    expect(warnings(records)).toEqual([]);
  });

  // @req FR:logging/session.storage-fallback
  // Regression for a boot-failure bug: some hardened/enterprise browser
  // policies throw `SecurityError` on the `sessionStorage`/`localStorage`
  // GETTER itself (referencing the global), not just on `.getItem`/`.setItem`.
  // `storageAvailable()` alone only guards the latter — before the fix, the
  // getter throw escaped `_getSessionId()` uncaught, which took the whole app
  // down on the first log line of boot.
  it("falls back to memory when the sessionStorage GETTER itself throws (not just getItem)", () => {
    const real = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
    Object.defineProperty(globalThis, "sessionStorage", {
      get(): Storage {
        throw new Error("sessionStorage blocked (test)");
      },
      configurable: true,
    });
    try {
      expect(() => getSession()).not.toThrow();
      const { sessionId } = getSession();
      expect(sessionId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
      expect(getSession().sessionId).toBe(sessionId);
    } finally {
      if (real) Object.defineProperty(globalThis, "sessionStorage", real);
    }
  });

  // @req FR:logging/session.storage-fallback
  it("falls back to memory when the localStorage GETTER itself throws (not just getItem)", () => {
    const real = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    Object.defineProperty(globalThis, "localStorage", {
      get(): Storage {
        throw new Error("localStorage blocked (test)");
      },
      configurable: true,
    });
    try {
      expect(() => getSession()).not.toThrow();
      const { userId } = getSession();
      expect(userId).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
      expect(getSession().userId).toBe(userId);
    } finally {
      if (real) Object.defineProperty(globalThis, "localStorage", real);
    }
  });

  // @req FR:logging/session.storage-fallback
  // @req FR:logging/session.storage-fallback.warn-once
  it("warns once (not zero times) when the sessionStorage GETTER throws", () => {
    const records = captureRecords();
    const real = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
    Object.defineProperty(globalThis, "sessionStorage", {
      get(): Storage {
        throw new Error("sessionStorage blocked (test)");
      },
      configurable: true,
    });
    try {
      getSession();
      getSession();
    } finally {
      if (real) Object.defineProperty(globalThis, "sessionStorage", real);
    }
    const warns = warnings(records);
    expect(warns).toHaveLength(1);
    expect(warns[0]!.source).toBe("Session");
    expect(warns[0]!.action).toBe("ResolveSessionId");
    expect(warns[0]!.data).toMatchObject({
      storage: "sessionStorage",
      fallback: "Memory",
    });
  });

  // Regression: `trySet`'s failure was silently ignored — the freshly created
  // UUID was returned and used even though it was never persisted, so the
  // NEXT call found nothing stored and created ANOTHER fresh UUID. Every call
  // returned a different id instead of the one stable value the rest of
  // `getSession()`'s contract promises for the page's lifetime.
  // @req FR:logging/session.storage-fallback
  // @req FR:logging/session.session-id
  it("returns a STABLE session id when sessionStorage reads work but writes throw (private mode / quota)", () => {
    withWriteBlockedStorage("sessionStorage", () => {
      const first = getSession().sessionId;
      expect(getSession().sessionId).toBe(first);
      expect(getSession().sessionId).toBe(first);
    });
  });

  // @req FR:logging/session.storage-fallback
  // @req FR:logging/session.user-id
  it("returns a STABLE user id when localStorage reads work but writes throw (private mode / quota)", () => {
    withWriteBlockedStorage("localStorage", () => {
      const first = getSession().userId;
      expect(getSession().userId).toBe(first);
      expect(getSession().userId).toBe(first);
    });
  });

  // @req FR:logging/session.storage-fallback.warn-once
  it("warns once when sessionStorage writes throw, same as when the storage is unavailable outright", () => {
    const records = captureRecords();
    withWriteBlockedStorage("sessionStorage", () => {
      getSession();
      getSession();
    });
    const warns = warnings(records);
    expect(warns).toHaveLength(1);
    expect(warns[0]!.data).toMatchObject({
      storage: "sessionStorage",
      fallback: "Memory",
    });
  });
});
