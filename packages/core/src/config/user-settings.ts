import type { Context } from "../context/context.js";
import { Slots } from "../context/slots.js";
import { ConfigSlots } from "./config-slots.js";
import type { ConfigEnvironment, ConfigLogger, Dict, Value } from "./types.js";

const SCHEMA_VERSION = 1;

/**
 * Shape gate applied to an allow-listed value, behind the list rather than
 * instead of it: a short enum-like value holding at least one letter — no
 * whitespace, no scheme/host punctuation, no sentence-length payloads, and never
 * an all-digit or long pure-hex string (which is what a figure or account number or a
 * dashless GUID looks like). Matches `dark`, `fr`, `en-US`, `Telemetry`.
 *
 * Second layer, not the guarantee: it catches a listed setting handed something
 * it was never meant to hold, which the list alone cannot see.
 *
 * @req FR:config-settings/user-write.observable.payload.value.length
 * @req FR:config-settings/user-write.observable.payload.value.charset
 * @req FR:config-settings/user-write.observable.payload.value.symbols
 * @req FR:config-settings/user-write.observable.payload.value.letter
 * @req FR:config-settings/user-write.observable.payload.value.hex
 */
const ENUM_LIKE_VALUE =
  /^(?!.{25,})(?![0-9A-Fa-f]{16,}$)(?=.*[A-Za-z])[A-Za-z0-9][A-Za-z0-9._-]*$/;

/**
 * Options for {@link UserSettings}.
 *
 * @req FR:config-settings/context.input
 * @req FR:config-settings/$config-options
 */
export interface UserSettingsOptions {
  /** Prefix for the localStorage key of each account store. Default `genesis.settings.user.`. */
  storagePrefix?: string;
  /** Receives the `ChangeSetting` traces, the hydrate warning, and persist errors. Default none. */
  logger?: ConfigLogger;
  /**
   * Turns a storage exception into the value that the logger receives as the
   * error. Default the exception itself. The errors area plugs in here.
   *
   * @req FR:config-settings/user-write.error.mapped
   */
  persistError?: (exception: unknown) => unknown;
  /**
   * Every setting key allowed to reach telemetry by name, lowercased. A key
   * that is not listed here (and not under a family in `opaqueTailKeys`)
   * traces as `*` — the fact that a setting changed, and nothing about which one.
   *
   * An allow-list rather than a shape test because a shape test can only reject
   * what it recognizes, and a user-named identifier does not have to look like
   * one. Opt-in inverts the failure: a setting nobody listed is a missing row in
   * a report, not a leak. Default none.
   *
   * @req FR:config-settings/user-write.observable.key
   */
  traceableKeys?: readonly string[];
  /**
   * Key families whose trailing segments name a user-named resource rather than a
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
   * product offers rather than anything a user named. Leave out any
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
  static readonly changeEvent = "genesis:user-settings-changed";

  /**
   * Name of the DOM event that fires when a write did NOT survive a reload.
   * Distinct from `changeEvent`, which fires on every successful in-memory
   * mutation.
   *
   * @req FR:config-settings/user-write.@event
   */
  static readonly persistErrorEvent = "genesis:user-settings-persist-error";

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
    this.#storagePrefix = options.storagePrefix ?? "genesis.settings.user.";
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
   * @req FR:config-settings/user-load.input
   * @req FR:config-settings/user-load.singleton
   * @req FR:config-settings/user-load.output
   * @req FR:config-settings/user-load.seal.keep
   */
  load(defaults?: Dict): Dict {
    // A no-argument call only reads the Dict; it must not drop the seals set at boot.
    if (defaults)
      this.#sealedKeys = new Set(
        Object.keys(defaults)
          .filter((k) => k.startsWith("$"))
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
   * @req FR:config-settings/user-load.hydrate.normalize
   */
  hydrate(accountKey: string): void {
    this.#storageKey = this.#storagePrefix + accountKey;
    const removed = this.#clearDictInPlace();
    const hydrated = this.#readFromStorage(this.#storageKey);
    let loaded = false;
    for (const [k, v] of Object.entries(hydrated)) {
      // `Config` reads lowercase keys only, so hydrated keys match what `set()` stores.
      this.#dict[k.toLowerCase()] = v;
      if (this.#sealedKeys.has(k.toLowerCase()))
        this.#dict["$" + k.toLowerCase()] = v;
      loaded = true;
    }
    // Consumers that already read `Config` cannot see an in-place change, so emit.
    // Stay silent when the live Dict did not change.
    // @req FR:config-settings/user-load.notify.silent
    if (removed || loaded) this.#emit(UserSettings.changeEvent);
  }

  /**
   * @req FR:config-settings/user-load.signout
   * @req FR:config-settings/user-load.notify
   * @req FR:config-settings/user-load.notify.silent
   */
  clear(): void {
    this.#storageKey = null;
    // Stay silent when the Dict was already empty.
    // @req FR:config-settings/user-load.notify.silent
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
   * @req FR:config-settings/user-load.store.format
   */
  set(key: string, value: Value | Date): void {
    const k = key.toLowerCase();
    const stored: Value = value instanceof Date ? value.toISOString() : value;
    // Trace before the mutation, so a throw below still leaves the record. The key is reduced,
    // the shape always travels, and the value travels only when `#telemetryValue` allows it.
    /**
     * @req FR:config-settings/user-write.observable.key
     * @req FR:config-settings/user-write.observable.payload
     * @req FR:config-settings/user-write.observable.payload.shape
     */
    const safeKey = this.#telemetryKey(k);
    const payload: Record<string, unknown> = {
      key: safeKey,
      shape: typeof stored,
    };
    // The length of a string shows a short option from a pasted blob, with no content.
    if (typeof stored === "string") payload["length"] = stored.length;
    const safeValue = this.#telemetryValue(k, stored);
    if (safeValue !== undefined) payload["value"] = safeValue;
    this.#logger?.trace("ChangeSetting", payload);
    this.#dict[k] = stored;
    if (this.#sealedKeys.has(k)) this.#dict["$" + k] = stored;
    if (this.#storageKey !== null) {
      /**
       * @req FR:config-settings/user-write.error
       */
      try {
        this.context.get(Slots.storage).setItem(
          this.#storageKey,
          JSON.stringify({
            v: SCHEMA_VERSION,
            settings: this.#persistableDict(),
          }),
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
        this.#logger?.error("PersistSetting", this.#persistError(e), {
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
   * @req FR:config-settings/user-delete.input
   * @req FR:config-settings/user-delete.normalize
   * @req FR:config-settings/user-delete.live
   * @req FR:config-settings/user-delete.persist
   * @req FR:config-settings/user-delete.unknown
   * @req FR:config-settings/user-delete.observable
   * @req FR:config-settings/user-load.notify
   */
  delete(key: string): void {
    const k = key.toLowerCase();
    // No storage write, no event, and no trace for an unknown key.
    /**
     * @req FR:config-settings/user-load.notify.silent
     * @req FR:config-settings/user-delete.observable.silent
     */
    if (!Object.prototype.hasOwnProperty.call(this.#dict, k)) return;
    // Trace before the mutation. `value: undefined` marks a clear.
    /**
     * @req FR:config-settings/user-delete.observable.payload
     * @req FR:config-settings/user-write.observable.key
     */
    this.#logger?.trace("ChangeSetting", {
      key: this.#telemetryKey(k),
      value: undefined,
    });
    delete this.#dict[k];
    delete this.#dict["$" + k];
    if (this.#storageKey !== null) {
      /**
       * @req FR:config-settings/user-delete.error
       */
      try {
        this.context.get(Slots.storage).setItem(
          this.#storageKey,
          JSON.stringify({
            v: SCHEMA_VERSION,
            settings: this.#persistableDict(),
          }),
        );
      } catch (e) {
        /**
         * @req FR:config-settings/user-delete.error.log
         * @req FR:config-settings/user-delete.error.silent
         */
        this.#logger?.error("DeleteSetting", this.#persistError(e), {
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

  /** @req FR:config-settings/context.environment.none.user-settings */
  #emit(event: string): void {
    if (!this.#env) return;
    this.#env.dispatch(event);
  }

  #readFromStorage(key: string): Record<string, Value> {
    try {
      const raw = this.context.get(Slots.storage).getItem(key);
      if (!raw) return {};
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      /** @req FR:config-settings/user-load.store.format */
      const settings =
        parsed["v"] === SCHEMA_VERSION
          ? ((parsed["settings"] as Record<string, unknown>) ?? {})
          : {};
      const out: Record<string, Value> = {};
      for (const [k, v] of Object.entries(settings)) {
        // A stored `$key` would seal a setting for good, and seals belong to code-shipped providers.
        /** @req FR:config-settings/user-load.hydrate.no-seal */
        if (k.startsWith("$")) continue;
        /** @req FR:config-settings/user-load.hydrate.primitive */
        if (
          typeof v === "string" ||
          typeof v === "number" ||
          typeof v === "boolean"
        ) {
          out[k] = v;
        }
      }
      return out;
    } catch {
      /*
       * Source: storage getItem (storage blocked) or JSON.parse / shape read on the stored blob (corrupt or null)
       * Reason: Corrupt data must not prevent the app from starting; treat as empty
       * Action: Log a warning, then return an empty hydration set so the dict starts fresh
       */
      // The exception is deliberately not passed: a JSON.parse message quotes the
      // stored content, and this blob holds the user's own settings values.
      /**
       * @req FR:config-settings/user-load.hydrate.unreadable
       */
      this.#logger?.warn("HydrateSettings");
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

  // A `$` entry mirrors a sealed setting and is rebuilt on every hydrate and set, so it is not stored.
  /** @req FR:config-settings/user-load.seal.mirror */
  #persistableDict(): Record<string, Value> {
    const out: Record<string, Value> = {};
    for (const k of Object.keys(this.#dict)) {
      if (!k.startsWith("$")) out[k] = this.#dict[k]!;
    }
    return out;
  }

  /**
   * The value to trace with `key`, or `undefined` to trace the key alone.
   *
   * A number never travels, because it may be a figure or an account number. A boolean always
   * travels, because one bit cannot name anything.
   *
   * @req FR:config-settings/user-write.observable.payload.value
   * @req FR:config-settings/user-write.observable.payload
   */
  #telemetryValue(key: string, value: Value): boolean | string | undefined {
    if (typeof value === "boolean") return value;
    if (
      typeof value === "string" &&
      this.#valueSafeKeys.has(key) &&
      ENUM_LIKE_VALUE.test(value)
    ) {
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
    return "*";
  }
}
