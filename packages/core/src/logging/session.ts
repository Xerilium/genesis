import type { Context } from "../context/context.js";
import type { KeyValueStore } from "../context/key-value-store.js";
import { Logger } from "./logger.js";

const SESSION_KEY = "logging.sessionId";
const USER_KEY = "logging.userId";

/** Where a {@link LogSession} keeps each ID. */
export interface SessionStores {
  /** Holds the session ID. Give a store that lasts for one session. */
  session: KeyValueStore;
  /** Holds the user ID. Give a store that lasts across sessions. */
  user: KeyValueStore;
}

/**
 * The session ID and the user ID that every record carries. Each ID comes from a
 * random source only, so no one derives it from a name, email, or account.
 *
 * @req FR:logging/session.@api
 * @req FR:logging/session.opaque
 */
export class LogSession {
  #memorySessionId: string | undefined;
  #memoryUserId: string | undefined;
  #sessionFallbackWarned = false;
  #userFallbackWarned = false;

  constructor(
    private readonly context: Context,
    private readonly stores: SessionStores,
  ) {}

  /**
   * @req FR:logging/session.session-id
   * @req FR:logging/session.user-id
   */
  get(): { sessionId: string; userId: string } {
    return { sessionId: this.#sessionId(), userId: this.#userId() };
  }

  /**
   * Announce, exactly once per storage, that a storage is unavailable and the
   * ID it anchors is now an in-memory value. Cross-session correlation is
   * degraded from here on.
   *
   * The caller MUST set its one-shot flag BEFORE calling this: `logger.warn`
   * stamps `sessionId`/`userId` on its own record, which re-enters `get()`
   * and lands back on the same branch. Flag-first ends that re-entry after
   * one emission.
   *
   * @req FR:logging/session.storage-fallback.warn-once
   */
  #warnFallback(
    action: "ResolveSessionId" | "ResolveUserId",
    storage: string,
  ): void {
    // @req FR:logging/instrument.source
    // @req FR:logging/instrument.action
    Logger.create(this.context, "Session").warn(action, undefined, {
      storage,
      fallback: "Memory",
    });
  }

  // @req FR:logging/session.storage-fallback
  #sessionId(): string {
    const id = this.#persisted(this.stores.session, SESSION_KEY);
    if (id !== undefined) return id;
    this.#memorySessionId ??= crypto.randomUUID();
    if (!this.#sessionFallbackWarned) {
      this.#sessionFallbackWarned = true;
      this.#warnFallback("ResolveSessionId", "session");
    }
    return this.#memorySessionId;
  }

  // @req FR:logging/session.storage-fallback
  #userId(): string {
    const id = this.#persisted(this.stores.user, USER_KEY);
    if (id !== undefined) return id;
    this.#memoryUserId ??= crypto.randomUUID();
    if (!this.#userFallbackWarned) {
      this.#userFallbackWarned = true;
      this.#warnFallback("ResolveUserId", "user");
    }
    return this.#memoryUserId;
  }

  /**
   * Read the stored ID, or create and store one. Returns undefined when the
   * store throws or rejects the write. A store that reads but cannot write
   * (private browsing, an exhausted quota) must fall through to the in-memory
   * ID, not return an unpersisted one. Otherwise every call would create a
   * fresh ID that nothing reads back.
   */
  #persisted(store: KeyValueStore, key: string): string | undefined {
    try {
      // A store that throws on any read is unavailable. Probe before the real read.
      store.getItem("");
      const id = store.getItem(key);
      if (id) return id;
      const created = crypto.randomUUID();
      store.setItem(key, created);
      return created;
    } catch {
      // Source: the store threw on read or write.
      // Reason: this runs on the first log line, so an uncaught throw would stop the app at boot.
      // Action: return undefined so the caller uses the in-memory ID.
      return undefined;
    }
  }
}
