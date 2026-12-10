import type { Context } from '../context/context.js';
import { Slots } from '../context/slots.js';
import { ConfigSlots } from './config-slots.js';
import type { ConfigEnvironment, ConfigLogger, Dict, Value } from './types.js';

const SCHEMA_VERSION = 1;

/**
/**
 * Shape gate applied to an allow-listed value, behind the list rather than
 * instead of it: a short enum-like token holding at least one letter — no
 * whitespace, no scheme/host punctuation, no sentence-length payloads, and never
 * an all-digit or long pure-hex string (which is what a cost/account number or a
 * dashless GUID looks like). Matches `dark`, `fr`, `en-US`, `Telemetry`.
 *
 * Second layer, not the guarantee: it catches a listed setting handed something
 * it was never meant to hold — a hand-edited `ui.theme`, a locale picker fed a
 * free-text override — which the list alone cannot see.
 *
 * @req FR:config-settings/user-write.observable.payload
 */
const ENUM_LIKE_VALUE = /^(?!.{25,})(?![0-9A-Fa-f]{16,}$)(?=.*[A-Za-z])[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Options for {@link UserSettings}.
 *
 * @req FR:config-settings/context.options
 */
export interface UserSettingsOptions {
  /** Prefix for the localStorage key of each account store. Default `genesis.settings.user.`. */
  storagePrefix?: string;
  /** Receives the `ChangeSetting` traces, the hydrate warning, and persist errors. Default none. */
  logger?: ConfigLogger;
  /**
   * Turns a storage exception into the value that the logger receives as the
   * error. Default the exception itself. The errors area plugs in here.
   */
  persistError?: (exception: unknown) => unknown;
  /**
   * Every setting key allowed to reach telemetry by name, lowercased. A key
   * that is not listed here (and not under a family in `opaqueTailKeys`)
   * traces as `*` — the fact that a setting changed, and nothing about which one.
   *
   * An allow-list rather than a shape test because a shape test can only reject
   * what it recognizes, and a customer identifier does not have to look like
   * one. Opt-in inverts the failure: a setting nobody listed is a missing row in
   * a report, not a leak. Default none.
   *
   * @req FR:config-settings/user-write.observable.key
   */
  traceableKeys?: readonly string[];
  /**
   * Key families whose trailing segments name a customer resource rather than a
   * setting. Traced as `{prefix}.*` — enough to know WHICH setting changed and to
   * group by it, with nothing left identifying WHOSE.
   *
   * The WHOLE tail goes, whatever shape it takes, because a downstream redactor
   * is a backstop that cannot be complete. Cutting at the DECLARED prefix rather
   * than at the first segment that looks wrong closes every shape without
   * depending on the redactor recognizing the value. Default none.
   *
   * @req FR:config-settings/user-write.observable.key.family
   */
  opaqueTailKeys?: readonly string[];
  /**
   * Settings whose VALUE may travel with the key. A strict subset of
   * `traceableKeys`: bounded enums and booleans, which describe a choice the
   * product offers rather than anything the customer named. Leave out any
   * setting that holds a serialized blob, and any numeric setting (a number can
   * never be proven innocent of being a figure). Default none.
   *
   * @req FR:config-settings/user-write.observable.payload
   */
  valueSafeKeys?: readonly string[];
}

/**
 * The user preference layer: a live dict, scoped per account in storage.
 *
 * @req FR:config-settings/context.user-settings
 */
export class UserSettings {
  /**
   * Name of the DOM event that fires after every change of the live dict. Lets
   * consumers react without the Config feature growing a subscription API of its own.
   *
   * @req FR:config-settings/user-load.@event
   * @req FR:config-settings/user-load.notify
   * @req FR:config-settings/user-load.notify.silent
   * @req FR:config-settings/user-load.notify.ordering
   */
  static readonly changeEvent = 'genesis:user-settings-changed';

  /**
   * Name of the DOM event that fires when a write did NOT survive a reload.
   * Distinct from `changeEvent`, which fires on every successful in-memory
   * mutation.
   *
   * @req FR:config-settings/user-write.error.@event
   */
  static readonly persistErrorEvent = 'genesis:user-settings-persist-error';

  readonly #storagePrefix: string;
  readonly #logger: ConfigLogger | undefined;
  readonly #persistError: (exception: unknown) => unknown;
  readonly #traceableKeys: ReadonlySet<string>;
  readonly #opaqueTailKeys: readonly string[];
  readonly #valueSafeKeys: ReadonlySet<string>;

  // Keys the app seals with a `$` prefix in the defaults passed to `load`. A saved value for one is also
  // published as `$key`, which outranks every higher layer (querystring included).
  // Unsaved keys stay unsealed so env defaults and links still work.
  /**
   * @req FR:config-settings/user-load.seal
   */
  #sealedKeys: ReadonlySet<string> = new Set();

  // Singleton Dict reference — `Config.load(...)` captures it and reads from it
  // forever. Hydrate/clear MUST mutate this object in place; replacing it
  // would silently detach Config from new values.
  readonly #dict: Dict = {};

  /** Undefined in a non-browser runtime. No event fires then. */
  readonly #env: ConfigEnvironment | undefined;

  // `null` means unscoped/in-memory-only (no storage I/O). A non-null
  // value means writes persist to `{prefix}{accountKey}`.
  /**
   * @req FR:config-settings/user-load.store.unscoped
   */
  #storageKey: string | null = null;

  constructor(
    private readonly context: Context,
    options: UserSettingsOptions = {},
  ) {
    this.#storagePrefix = options.storagePrefix ?? 'genesis.settings.user.';
    this.#logger = options.logger;
    this.#persistError = options.persistError ?? ((exception) => exception);
    this.#traceableKeys = new Set(options.traceableKeys ?? []);
    this.#opaqueTailKeys = options.opaqueTailKeys ?? [];
    this.#valueSafeKeys = new Set(options.valueSafeKeys ?? []);
    this.#env = context.has(ConfigSlots.environment)
      ? context.get(ConfigSlots.environment)
      : undefined;
  }

  /**
   * @req FR:config-settings/user-load.@function
   * @req FR:config-settings/user-load.defaults
   * @req FR:config-settings/user-load.singleton
   * @req FR:config-settings/user-load.output
   * @req FR:config-settings/user-load.store
   */
  load(defaults?: Dict): Dict {
    // A no-argument call only reads the Dict; it must not drop the seals set at boot.
    if (defaults)
      this.#sealedKeys = new Set(
        Object.keys(defaults)
          .filter((k) => k.startsWith('$'))
          .map((k) => k.slice(1).toLowerCase()),
      );
    return this.#dict;
  }

  /**
   * @req FR:config-settings/user-load.hydrate
   * @req FR:config-settings/user-load.notify
   * @req FR:config-settings/user-load.notify.silent
   * @req FR:config-settings/user-load.store
   * @req FR:config-settings/user-load.identity
   */
  hydrate(accountKey: string): void {
    this.#storageKey = this.#storagePrefix + accountKey;
    const removed = this.#clearDictInPlace();
    const hydrated = this.#readFromStorage(this.#storageKey);
    let loaded = false;
    for (const [k, v] of Object.entries(hydrated)) {
      // Normalize hydrated keys to match the lowercase contract enforced by
      // `set()` — `Config` only checks lowercased keys, so any
      // non-lowercase keys persisted by earlier versions would otherwise
      // never resolve through `Config.get(...)`.
      /**
       * @req FR:config-settings/user-write.normalize
       */
      this.#dict[k.toLowerCase()] = v;
      if (this.#sealedKeys.has(k.toLowerCase())) this.#dict['$' + k.toLowerCase()] = v;
      loaded = true;
    }
    // Hydration lands AFTER first paint — the account resolves from inside
    // the UI tree, below the consumers that already read `Config.get`. An
    // in-place mutation is invisible to them, so emit here or they stay painted
    // with the pre-sign-in defaults until an unrelated `set()` happens to fire.
    // Stay silent only when the live Dict didn't change (boot with an empty
    // store hydrated onto an already-empty Dict) — otherwise every subscriber
    // re-renders for a no-op. @req FR:config-settings/user-load.notify.silent
    if (removed || loaded) this.#emit(UserSettings.changeEvent);
  }

  /**
   * @req FR:config-settings/user-load.signout
   * @req FR:config-settings/user-load.notify
   * @req FR:config-settings/user-load.notify.silent
   */
  clear(): void {
    this.#storageKey = null;
    // Mirror of hydrate: without this, the signed-out app keeps resolving the
    // previous account's preferences instead of falling back to the defaults.
    // Stay silent when the Dict was already empty — an already-unscoped/empty
    // clear() mutates nothing. @req FR:config-settings/user-load.notify.silent
    if (this.#clearDictInPlace()) this.#emit(UserSettings.changeEvent);
  }

  /**
   * @req FR:config-settings/user-write.@function
   * @req FR:config-settings/user-write.input
   * @req FR:config-settings/user-write.date-coerce
   * @req FR:config-settings/user-write.normalize
   * @req FR:config-settings/user-write.persist
   * @req FR:config-settings/user-write.live
   * @req FR:config-settings/user-write.observable
   * @req FR:config-settings/user-load.notify
   */
  set(key: string, value: Value | Date): void {
    const k = key.toLowerCase();
    const stored: Value = value instanceof Date ? value.toISOString() : value;
    // Trace BEFORE mutating so the change is recorded even if the in-memory
    // write or any downstream listener throws.
    //
    // The KEY is reduced first — a key family can carry a customer resource
    // name (`#telemetryKey`) — and the SHAPE always travels regardless of key:
    // shape is what the preference-change telemetry is actually asking about
    // (which settings do users change, and are they setting a flag, picking
    // from a list, or pasting something long) and it answers that without
    // carrying a value that, for a saved view, is the customer's own
    // filters, columns, and resource names. The value rides along only when
    // `#telemetryValue` clears both the key allow-list and the shape test.
    /**
     * @req FR:config-settings/user-write.observable.key
     * @req FR:config-settings/user-write.observable.payload
     * @req FR:config-settings/user-write.observable.payload.shape
     */
    const safeKey = this.#telemetryKey(k);
    const payload: Record<string, unknown> = { key: safeKey, shape: typeof stored };
    // Length is the one thing about a suppressed string worth keeping: it
    // separates "picked a short option" from "pasted a blob" without exposing a
    // single character of it.
    if (typeof stored === 'string') payload['length'] = stored.length;
    const safeValue = this.#telemetryValue(k, stored);
    if (safeValue !== undefined) payload['value'] = safeValue;
    this.#logger?.trace('ChangeSetting', payload);
    this.#dict[k] = stored;
    if (this.#sealedKeys.has(k)) this.#dict['$' + k] = stored;
    if (this.#storageKey !== null) {
      /**
       * @req FR:config-settings/user-write.error
       */
      try {
        this.context
          .get(Slots.storage)
          .setItem(
            this.#storageKey,
            JSON.stringify({ v: SCHEMA_VERSION, settings: this.#persistableDict() }),
          );
      } catch (e) {
        /*
         * Source: storage setItem (quota exceeded, ITP block, private mode)
         * Reason: Preference persistence is best-effort; in-memory value is already live
         * Action: Log via the injected error so triage sees the storage-layer code; do not throw
         */
        /**
         * @req FR:config-settings/user-write.error.log
         * @req FR:config-settings/user-write.error.silent
         */
        this.#logger?.error('PersistSetting', this.#persistError(e), {
          key: this.#telemetryKey(k),
        });
        /**
         * @req FR:config-settings/user-write.error.notify
         */
        this.#emit(UserSettings.persistErrorEvent);
      }
    }
    this.#emit(UserSettings.changeEvent);
  }

  /**
   * @req FR:config-settings/user-delete.@function
   * @req FR:config-settings/user-delete.normalize
   * @req FR:config-settings/user-delete.live
   * @req FR:config-settings/user-delete.persist
   * @req FR:config-settings/user-delete.unknown
   * @req FR:config-settings/user-delete.observable
   * @req FR:config-settings/user-load.notify
   */
  delete(key: string): void {
    const k = key.toLowerCase();
    // True no-op when the key was never set: no storage write, no change event,
    // no trace.
    /**
     * @req FR:config-settings/user-load.notify.silent
     * @req FR:config-settings/user-delete.observable.silent
     */
    if (!Object.prototype.hasOwnProperty.call(this.#dict, k)) return;
    // Trace BEFORE mutating so the change is recorded even if the in-memory
    // removal or any downstream listener throws. `value: undefined` marks
    // the change as a clear.
    /**
     * @req FR:config-settings/user-delete.observable.payload
     * @req FR:config-settings/user-write.observable.key
     */
    this.#logger?.trace('ChangeSetting', { key: this.#telemetryKey(k), value: undefined });
    delete this.#dict[k];
    delete this.#dict['$' + k];
    if (this.#storageKey !== null) {
      /**
       * @req FR:config-settings/user-delete.error
       */
      try {
        this.context
          .get(Slots.storage)
          .setItem(
            this.#storageKey,
            JSON.stringify({ v: SCHEMA_VERSION, settings: this.#persistableDict() }),
          );
      } catch (e) {
        /**
         * @req FR:config-settings/user-delete.error.log
         * @req FR:config-settings/user-delete.error.silent
         */
        this.#logger?.error('DeleteSetting', this.#persistError(e), {
          key: this.#telemetryKey(k),
        });
        /**
         * @req FR:config-settings/user-delete.error.notify
         */
        this.#emit(UserSettings.persistErrorEvent);
      }
    }
    this.#emit(UserSettings.changeEvent);
  }

  #emit(event: string): void {
    if (!this.#env) return;
    this.#env.dispatch(event);
  }

  #readFromStorage(key: string): Record<string, Value> {
    try {
      const raw = this.context.get(Slots.storage).getItem(key);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      const settings =
        parsed['v'] === SCHEMA_VERSION
          ? ((parsed['settings'] as Record<string, unknown>) ?? {})
          : parsed;
      const out: Record<string, Value> = {};
      for (const [k, v] of Object.entries(settings)) {
        // Never hydrate a `$`-sealed key. Seals are a deny-list that outranks
        // every higher-priority provider, and `Config` honors the FIRST one it
        // finds walking low-to-high — so a `$key` planted in this
        // storage-backed layer would create a permanent, un-overridable seal
        // for anything the static prod config doesn't already seal. Seals belong
        // to code-shipped providers only.
        /**
         * @req FR:config-settings/read.sealed
         */
        if (k.startsWith('$')) continue;
        if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
          out[k] = v;
        }
      }
      return out;
    } catch {
      /*
       * Source: storage getItem (storage blocked) or JSON.parse / shape read on the stored blob (corrupt or null)
       * Reason: Corrupt or pre-schema data must not prevent the app from starting; treat as empty
       * Action: Log a warning, then return an empty hydration set so the dict starts fresh
       */
      // The exception is deliberately not passed: a JSON.parse message quotes the
      // stored content, and this blob holds the user's own settings values.
      /**
       * @req FR:config-settings/user-load.hydrate.unreadable
       */
      this.#logger?.warn('HydrateSettings');
      return {};
    }
  }

  // Returns whether any key was removed, so callers can decide whether the live
  // Dict actually changed (and thus whether to emit the change event).
  #clearDictInPlace(): boolean {
    const keys = Object.keys(this.#dict);
    for (const k of keys) {
      delete this.#dict[k];
    }
    return keys.length > 0;
  }

  // `$`-prefixed entries are a derived mirror of a sealed setting's own value,
  // rebuilt from `#sealedKeys` on every hydrate/set — never read back from
  // storage (`#readFromStorage` above already skips them). Persisting them too
  // is pure noise: dead weight in storage and a stray extra key in
  // `Object.keys(userSettings.load())`.
  #persistableDict(): Record<string, Value> {
    const out: Record<string, Value> = {};
    for (const k of Object.keys(this.#dict)) {
      if (!k.startsWith('$')) out[k] = this.#dict[k]!;
    }
    return out;
  }

  /**
   * The value to trace with `key`, or `undefined` to trace the key alone.
   *
   * A number NEVER travels under any key: a stored number may be a cost figure, an
   * account number, or a resource ordinal, and none of those is worth an
   * exception. A boolean always travels — one bit cannot encode an identifier.
   *
   * This is the LAST point a setting value passes through before it leaves the
   * process as telemetry; every setting write, present and future, goes through
   * `set()`.
   *
   * @req FR:config-settings/user-write.observable.payload.value
   * @req FR:config-settings/user-write.observable.payload
   */
  #telemetryValue(key: string, value: Value): boolean | string | undefined {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string' && this.#valueSafeKeys.has(key) && ENUM_LIKE_VALUE.test(value)) {
      return value;
    }
    return undefined;
  }

  /**
   * @req FR:config-settings/user-write.observable.key
   * @req FR:config-settings/user-write.observable.key.family
   */
  #telemetryKey(key: string): string {
    if (this.#traceableKeys.has(key)) return key;
    for (const prefix of this.#opaqueTailKeys) {
      if (key === prefix || key.startsWith(`${prefix}.`)) return `${prefix}.*`;
    }
    return '*';
  }
}
