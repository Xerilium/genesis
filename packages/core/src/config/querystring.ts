import type { Context } from "../context/context.js";
import { ConfigSlots } from "./config-slots.js";
import type { ConfigEnvironment } from "./types.js";

const hasOwn = Object.prototype.hasOwnProperty;

/**
 * Options for {@link Querystring}.
 *
 * @req FR:config-settings/querystring.persist.opt-in
 * @req FR:config-settings/querystring.persist.prefix
 */
export interface QuerystringOptions {
  /** Prefix for the sessionStorage keys of the mirror. Default `genesis.config.querystring.`. */
  storagePrefix?: string;
  /**
   * The closed opt-in list of non-namespaced keys that still persist. A bare
   * key is otherwise a downstream subsystem's own param (an auth `state`, a
   * redirect hint) or a one-time payload, and neither is read back through
   * `Config`. Default none.
   */
  persistKeys?: readonly string[];
}

/**
 * The querystring provider: parses the search string of the environment into a flat dict
 * and mirrors namespaced keys into per-tab sessionStorage.
 *
 * @req FR:config-settings/querystring.@function
 * @req FR:config-settings/querystring.input
 */
export class Querystring {
  readonly #storagePrefix: string;
  readonly #persistKeys: ReadonlySet<string>;
  /** Undefined in a non-browser runtime. Every method then does nothing. */
  readonly #env: ConfigEnvironment | undefined;

  /**
   * The dict that the latest `load()` returned. The caller passes it to `Config.load`,
   * so `clearOverride` can tell a live override from a value that another provider holds.
   *
   * @req FR:config-settings/querystring.clear-override.live.no-override
   */
  #liveOverrides: Record<string, string | boolean> = {};

  constructor(
    private readonly context: Context,
    options: QuerystringOptions = {},
  ) {
    this.#storagePrefix =
      options.storagePrefix ?? "genesis.config.querystring.";
    this.#persistKeys = new Set(options.persistKeys ?? []);
    this.#env = context.has(ConfigSlots.environment)
      ? context.get(ConfigSlots.environment)
      : undefined;
  }

  /**
   * @req FR:config-settings/querystring.@function
   * @req FR:config-settings/querystring.parse
   * @req FR:config-settings/querystring.output
   * @req FR:config-settings/querystring.overlay
   * @req FR:config-settings/querystring.persist
   * @req FR:config-settings/querystring.persist.prefix
   * @req FR:config-settings/querystring.persist.namespaced
   * @req FR:config-settings/querystring.persist.namespaced.current-load
   * @req FR:config-settings/querystring.persist.opt-in
   * @req FR:config-settings/querystring.persist.transient
   * @req FR:config-settings/querystring.persist.set
   * @req FR:config-settings/querystring.persist.clear
   * @req FR:config-settings/querystring.persist.flag
   * @req FR:config-settings/querystring.persist.flag.not-stored
   * @req FR:config-settings/querystring.sealed.no-filter
   * @req FR:config-settings/context.environment.none.querystring
   */
  load(): Record<string, string | boolean> {
    const env = this.#env;
    if (!env) return {};

    // Distinguish three URL shapes:
    //   `?key=val` → assign string
    //   `?key`     → bare flag, assign boolean true
    //   `?key=`    → CLEAR sentinel; deletes storage and omits from output
    // URLSearchParams collapses `?key` and `?key=` to the same empty
    // string, so scan the raw search to tell them apart.
    const raw = env.search.startsWith("?") ? env.search.slice(1) : env.search;
    type UrlOp = { key: string; kind: "set" | "flag" | "clear"; value: string };
    const urlOps: UrlOp[] = [];
    if (raw !== "") {
      for (const part of raw.split("&")) {
        if (part === "") continue;
        const eqIdx = part.indexOf("=");
        const rawKey = eqIdx === -1 ? part : part.slice(0, eqIdx);
        // A malformed percent-sequence (e.g. `?bad=%E0%A4`) throws URIError out
        // of decodeURIComponent. Swallowing it per-part isolates the damage to
        // that one query param rather than blocking app start-up via Config.load().
        /**
         * @req FR:config-settings/querystring.parse.normalize
         * @req FR:config-settings/querystring.parse.malformed
         */
        let key: string;
        try {
          key = decodeURIComponent(rawKey.replace(/\+/g, " ")).toLowerCase();
        } catch {
          continue;
        }
        if (eqIdx === -1) {
          urlOps.push({ key, kind: "flag", value: "" });
        } else if (eqIdx === part.length - 1) {
          urlOps.push({ key, kind: "clear", value: "" });
        } else {
          const rawVal = part.slice(eqIdx + 1);
          let v: string;
          try {
            v = decodeURIComponent(rawVal.replace(/\+/g, " "));
          } catch {
            continue;
          }
          urlOps.push({ key, kind: "set", value: v });
        }
      }
    }

    // Mirror persistable `?key=value` pairs into per-tab storage and delete the entry of a
    // `?key=` clear. A clear is never gated, so an opt-in key that the list later drops stays
    // clearable. A bare flag is not stored. Config enforces seals, so none is checked here.
    /**
     * @req FR:config-settings/querystring.persist.set
     * @req FR:config-settings/querystring.persist.clear
     * @req FR:config-settings/querystring.persist.flag.not-stored
     */
    try {
      for (const op of urlOps) {
        const storageKey = this.#storagePrefix + op.key;
        if (op.kind === "clear") {
          env.session.removeItem(storageKey);
        } else if (op.kind === "set" && this.#isPersistable(op.key)) {
          env.session.setItem(storageKey, op.value);
        }
      }
    } catch {
      /**
       * @req FR:config-settings/querystring.persist.error
       * Source: sessionStorage.setItem/removeItem (privacy mode, full store).
       * Reason: this runs during boot, so a throw would blank the page. The mirror is a convenience.
       * Action: swallow; the URL values below still apply to this load.
       */
    }

    // Start the output dict from sessionStorage (so values mirrored on a
    // prior page still surface after `search` drops).
    /**
     * @req FR:config-settings/querystring.persist.error
     */
    const out: Record<string, string | boolean> = {};
    try {
      for (let i = 0; i < env.session.length; i++) {
        const storageKey = env.session.key(i);
        if (storageKey === null) continue;
        if (!storageKey.startsWith(this.#storagePrefix)) continue;
        const value = env.session.getItem(storageKey);
        if (value === null) continue;
        const k = storageKey.slice(this.#storagePrefix.length);
        out[k] = value;
      }
    } catch {
      /**
       * Source: sessionStorage property access (`env.session`) or its `length`/`key`/`getItem`
       * reads. Browsers that block storage entirely (Chrome/Firefox "block all cookies",
       * hardened webviews) throw `SecurityError` on the GETTER itself, not just on writes
       * — the mirror guard above only covers `setItem`/`removeItem`.
       * Reason: this runs during boot — above every error boundary and
       * outside the bootstrap try/catch — so an escaping throw blanks the page for
       * exactly the browsers this fix targets. The URL overlay below is independent of
       * storage, so a fully working app is still achievable for this load.
       * Action: swallow; continue with an empty dict so the URL overlay below still
       * produces the URL-derived values.
       */
    }

    // Overlay URL values on top (URL wins over storage when both are
    // present).
    for (const op of urlOps) {
      if (op.kind === "set") {
        out[op.key] = op.value;
      } else if (op.kind === "flag") {
        out[op.key] = true;
      } else {
        // clear: storage already deleted; remove from output too.
        delete out[op.key];
      }
    }

    this.#liveOverrides = out;
    return out;
  }

  /**
   * @req FR:config-settings/querystring.overrides
   * @req FR:config-settings/querystring.overrides.error
   */
  overrides(): string[] {
    const env = this.#env;
    if (!env) return [];
    const keys: string[] = [];
    try {
      for (let i = 0; i < env.session.length; i++) {
        const sk = env.session.key(i);
        if (sk?.startsWith(this.#storagePrefix))
          keys.push(sk.slice(this.#storagePrefix.length));
      }
    } catch {
      // Storage is unreachable: the keys collected so far are the answer.
    }
    return keys;
  }

  /**
   * Removes the key from storage and from the topmost loaded provider that holds it,
   * so a lower provider shows again. Only a key that this tab overrides leaves a provider.
   *
   * @req FR:config-settings/querystring.clear-override
   * @req FR:config-settings/querystring.clear-override.normalize
   * @req FR:config-settings/querystring.clear-override.live
   * @req FR:config-settings/querystring.clear-override.error
   * @req FR:config-settings/querystring.clear-override.live.no-override
   */
  clearOverride(key: string): void {
    const env = this.#env;
    if (!env) return;
    const k = key.toLowerCase();
    // The live delete runs before storage, so a clear works when storage throws.
    if (hasOwn.call(this.#liveOverrides, k)) {
      this.context.get(ConfigSlots.config).removeTopmost(k);
    }
    delete this.#liveOverrides[k];
    try {
      env.session.removeItem(`${this.#storagePrefix}${k}`);
    } catch {
      /*
       * Source: sessionStorage property access (`env.session`) or `removeItem` — browsers
       * that block storage entirely throw `SecurityError` on the GETTER, the same
       * failure `load()` already guards while mirroring.
       * Reason: this is the write path every instant-apply setting depends on, called
       * straight out of a click handler, so an escaping throw takes the settings
       * page to an error boundary AFTER the preference was already written — a crash
       * that looks arbitrary because the setting sticks anyway.
       * Action: swallow. A store that cannot be written also holds no mirror to
       * survive a reload, so the live delete above is the whole job here.
       */
    }
  }

  /**
   * @req FR:config-settings/querystring.persist.namespaced
   * @req FR:config-settings/querystring.persist.opt-in
   * @req FR:config-settings/querystring.persist.transient
   */
  #isPersistable(key: string): boolean {
    return key.includes(".") || this.#persistKeys.has(key);
  }
}
