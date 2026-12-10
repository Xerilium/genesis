// @req FR:logging/session.lazy
// Session and user IDs for log records. `Logger.create` is deferred to first use:
// `logger.ts` imports this module for `getSession`, so the two leaves import each
// other, and the `Logger` binding is still uninitialized while this module
// evaluates.
import { Logger } from "./logger.js";

/** Opaque identifiers stamped on every log record. */
export interface Session {
  /** Per-browser-session ID. */
  sessionId: string;
  /** Durable anonymous user ID. */
  userId: string;
}

const SESSION_KEY = "gen:logging:sessionId";
const USER_KEY = "gen:logging:userId";

let _memorySessionId: string | undefined;
let _memoryUserId: string | undefined;
let _sessionFallbackWarned = false;
let _userFallbackWarned = false;

let _logger: ReturnType<typeof Logger.create> | null = null;
const getLogger = (): ReturnType<typeof Logger.create> =>
  (_logger ??= Logger.create("Session"));

/**
 * Announce, exactly once per page load, that a storage is unavailable and the
 * ID it anchors is now a per-page-load memory value — every record emitted from
 * here on carries an identifier that will not match the next page load's, so
 * cross-page correlation is degraded for the whole app.
 *
 * The caller MUST set its one-shot flag BEFORE calling this: `logger.warn`
 * stamps `sessionId`/`userId` on its own record, which re-enters `getSession()`
 * and lands back on this same branch. Flag-first is what terminates that
 * re-entry after one emission.
 *
 * @req FR:logging/session.storage-fallback
 * @req FR:logging/instrument.source
 * @req FR:logging/instrument.action
 */
function warnStorageFallback(
  action: "ResolveSessionId" | "ResolveUserId",
  storage: string,
): void {
  getLogger().warn(action, undefined, { storage, fallback: "Memory" });
}

const tryGet = (storage: Storage, key: string): string | null => {
  try {
    return storage.getItem(key);
  } catch {
    return null;
  }
};

const trySet = (storage: Storage, key: string, value: string): boolean => {
  try {
    storage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
};

const storageAvailable = (storage: Storage): boolean => {
  try {
    storage.getItem("");
    return true;
  } catch {
    return false;
  }
};

// @req FR:logging/session.storage-fallback
function _getSessionId(): string {
  try {
    // Referencing the global itself can throw before `storageAvailable` ever
    // runs — see the catch below — so it must sit inside this try, not be
    // passed in as an already-evaluated argument.
    const storage = sessionStorage;
    if (storageAvailable(storage)) {
      const id = tryGet(storage, SESSION_KEY);
      if (id) return id;
      // A store that reads but cannot write (Safari private mode, an exhausted
      // quota) passes `storageAvailable`'s get-only probe. Falling through to
      // the in-memory id below on a failed write, rather than returning the
      // unpersisted id, is what keeps `getSession()` stable across calls —
      // otherwise every call creates and returns a fresh UUID nothing ever reads
      // back.
      const newId = crypto.randomUUID();
      if (trySet(storage, SESSION_KEY, newId)) return newId;
    }
  } catch {
    /**
     * Source: the `sessionStorage` global reference above. Some hardened/
     * enterprise browser policies ("block all cookies" and similar) throw
     * `SecurityError` on the GETTER itself, not just on `.getItem`/`.setItem`
     * — `storageAvailable()` only guards the latter, so this is the only
     * place that sees the former.
     * Reason: this runs on the first log line of every boot (via
     * `getSession()`), so an uncaught throw here takes the whole app down
     * before React ever mounts.
     * Action: fall through to the same in-memory fallback used when
     * `storageAvailable()` itself reports the storage unavailable.
     */
  }
  if (!_memorySessionId) _memorySessionId = crypto.randomUUID();
  // @req FR:logging/session.storage-fallback.warn-once
  if (!_sessionFallbackWarned) {
    _sessionFallbackWarned = true;
    warnStorageFallback("ResolveSessionId", "sessionStorage");
  }
  return _memorySessionId;
}

// @req FR:logging/session.storage-fallback
function _getUserId(): string {
  try {
    // See `_getSessionId` above: the global reference itself, not just its
    // methods, can throw and must be inside this try.
    const storage = localStorage;
    if (storageAvailable(storage)) {
      const id = tryGet(storage, USER_KEY);
      if (id) return id;
      // See `_getSessionId` above: a write-only failure (private mode, quota)
      // must fall through to the in-memory id, not return the unpersisted one.
      const newId = crypto.randomUUID();
      if (trySet(storage, USER_KEY, newId)) return newId;
    }
  } catch {
    /**
     * Source: the `localStorage` global reference above — same class of
     * getter-level throw as `_getSessionId`'s `sessionStorage` reference.
     * Reason: same as `_getSessionId` — an uncaught throw here escapes
     * every call site up through boot.
     * Action: fall through to the same in-memory fallback used when
     * `storageAvailable()` itself reports the storage unavailable.
     */
  }
  if (!_memoryUserId) _memoryUserId = crypto.randomUUID();
  if (!_userFallbackWarned) {
    _userFallbackWarned = true;
    warnStorageFallback("ResolveUserId", "localStorage");
  }
  return _memoryUserId;
}

/**
 * @req FR:logging/session.@function
 * @req FR:logging/session.session-id
 * @req FR:logging/session.user-id
 * @req FR:logging/session.opaque
 */
export function getSession(): Session {
  return { sessionId: _getSessionId(), userId: _getUserId() };
}

/** @internal — for tests only. */
export function _resetSessionForTests(): void {
  _memorySessionId = undefined;
  _memoryUserId = undefined;
  _sessionFallbackWarned = false;
  _userFallbackWarned = false;
}
