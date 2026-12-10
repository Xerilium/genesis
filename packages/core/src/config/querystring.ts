import type { Context } from '../context/context.js';
import { ConfigSlots } from './config-slots.js';
import type { ConfigEnvironment } from './types.js';

const hasOwn = Object.prototype.hasOwnProperty;

/**
 * Options for {@link Querystring}.
 *
 * @req FR:config-settings/querystring.persist.opt-in
 * @req FR:config-settings/querystring.persist.encapsulated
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
 * @req FR:config-settings/querystring.persist.encapsulated
 */
export class Querystring {
  readonly #storagePrefix: string;
  readonly #persistKeys: ReadonlySet<string>;
  /** Undefined in a non-browser runtime. Every method then does nothing. */
  readonly #env: ConfigEnvironment | undefined;

  /**
   * The dict the most recent `load()` call returned. It is the very object a
   * caller hands to `Config.load` as the override layer, so mutating it
   * changes what a read resolves without a reload.
   *
   * `clearOverride` needs this because the layer is a SNAPSHOT: deleting only
   * the sessionStorage entry left the loaded dict still shadowing everything
   * below it, so a clear appeared to do nothing until the page was reloaded.
   * Held here rather than reached for from the caller because the dict is this
   * provider's own output and its storage layout is private to this class.
   *
   * Starts as an empty dict rather than `undefined` so a clear issued before
   * any `load()` call has one unconditional path instead of a guard nothing
   * ever reaches.
   *
   * @req FR:config-settings/querystring.clear-override.live
   * @req FR:config-settings/querystring.persist.encapsulated
   */
  #liveOverrides: Record<string, string | boolean> = {};

  constructor(
    private readonly context: Context,
    options: QuerystringOptions = {},
  ) {
    this.#storagePrefix = options.storagePrefix ?? 'genesis.config.querystring.';
    this.#persistKeys = new Set(options.persistKeys ?? []);
    this.#env = context.has(ConfigSlots.environment)
      ? context.get(ConfigSlots.environment)
      : undefined;
  }

  /**
   * @req FR:config-settings/querystring.@function
   * @req FR:config-settings/querystring.parse
   * @req FR:config-settings/querystring.output
   * @req FR:config-settings/querystring.persist
   * @req FR:config-settings/querystring.persist.namespaced
   * @req FR:config-settings/querystring.persist.namespaced.current-load
   * @req FR:config-settings/querystring.persist.opt-in
   * @req FR:config-settings/querystring.persist.transient
   * @req FR:config-settings/querystring.persist.set
   * @req FR:config-settings/querystring.persist.clear
   * @req FR:config-settings/querystring.persist.flag
   * @req FR:config-settings/querystring.persist.flag.not-stored
   * @req FR:config-settings/querystring.persist.sealed
   * @req FR:config-settings/querystring.persist.sealed.no-filter
   * @req FR:config-settings/querystring.persist.encapsulated
   * @req FR:config-settings/querystring.persist.encapsulated.no-write-api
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
    const raw = env.search.startsWith('?') ? env.search.slice(1) : env.search;
    type UrlOp = { key: string; kind: 'set' | 'flag' | 'clear'; value: string };
    const urlOps: UrlOp[] = [];
    if (raw !== '') {
      for (const part of raw.split('&')) {
        if (part === '') continue;
        const eqIdx = part.indexOf('=');
        const rawKey = eqIdx === -1 ? part : part.slice(0, eqIdx);
        // A malformed percent-sequence (e.g. `?bad=%E0%A4`) throws URIError out
        // of decodeURIComponent. Swallowing it per-token isolates the damage to
        // that one query param rather than wedging SPA boot via Config.load().
        let key: string;
        try {
          key = decodeURIComponent(rawKey.replace(/\+/g, ' ')).toLowerCase();
        } catch {
          continue;
        }
        if (eqIdx === -1) {
          urlOps.push({ key, kind: 'flag', value: '' });
        } else if (eqIdx === part.length - 1) {
          urlOps.push({ key, kind: 'clear', value: '' });
        } else {
          const rawVal = part.slice(eqIdx + 1);
          let v: string;
          try {
            v = decodeURIComponent(rawVal.replace(/\+/g, ' '));
          } catch {
            continue;
          }
          urlOps.push({ key, kind: 'set', value: v });
        }
      }
    }

    // Mirror PERSISTABLE URL params into per-tab sessionStorage so they survive
    // in-tab SPA navigation (Link components drop `search` after the
    // first hop). Clear sentinel (`?key=`) deletes the stored entry; set
    // values overwrite it; bare flags (`?key`) are not persisted because
    // boolean flag-as-storage round-trip is ambiguous (we'd store "true"
    // and lose the kind information).
    //
    // Persistence is namespaced-only plus a declared opt-in list: mirroring
    // exists to keep a CONFIG override alive across navigation, and a bare key
    // names no config — it belongs to a downstream subsystem reading the URL
    // itself (auth `state`, redirect hints) or is a one-time payload (a shared
    // link). Mirroring those extends a single moment's value to the whole tab,
    // where it re-applies long after it meant anything. They still reach the
    // caller for THIS load; they just leave no residue.
    //
    // A CLEAR is never gated: an opt-in key that is already in storage must stay
    // clearable even if the opt-in list later drops it.
    //
    // Keys that must not be overridable in a given environment MUST be sealed
    // with the `$`-prefix in a lower-priority static config; the SEAL mechanic in
    // `Config` blocks them regardless of what this provider returns.
    /**
     * @req FR:config-settings/querystring.persist.error
     * @req FR:config-settings/querystring.persist.namespaced
     */
    try {
      for (const op of urlOps) {
        const storageKey = this.#storagePrefix + op.key;
        if (op.kind === 'clear') {
          env.session.removeItem(storageKey);
        } else if (op.kind === 'set' && this.#isPersistable(op.key)) {
          env.session.setItem(storageKey, op.value);
        }
      }
    } catch {
      /**
       * Source: sessionStorage.setItem/removeItem (privacy-mode browsers throw on the
       * first write; a saturated store throws QuotaExceededError).
       * Reason: this runs during boot — above every error boundary and outside the
       * bootstrap try/catch — so an escaping throw blanks the page. The
       * mirror is only a convenience: the URL overlay below is independent of storage,
       * so the override still applies to this load; it just won't survive in-tab SPA
       * navigation. Not logged because logging is configured after `Config.load()`,
       * so nothing here has a provider to reach yet.
       * Action: swallow; continue with the URL-derived values.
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
      if (op.kind === 'set') {
        out[op.key] = op.value;
      } else if (op.kind === 'flag') {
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
   * @req FR:config-settings/querystring.persist.encapsulated
   */
  overrides(): string[] {
    const env = this.#env;
    if (!env) return [];
    const keys: string[] = [];
    try {
      for (let i = 0; i < env.session.length; i++) {
        const sk = env.session.key(i);
        if (sk?.startsWith(this.#storagePrefix)) keys.push(sk.slice(this.#storagePrefix.length));
      }
    } catch {
      /*
       * Source: sessionStorage property access (`env.session`) or its `length`/`key` reads —
       * browsers that block storage entirely throw `SecurityError` on the GETTER, the
       * same failure `load()` already guards while reading the mirror.
       * Reason: callers run this during render (a settings page badges overridden
       * keys with it), so an escaping throw takes the page to an error boundary in
       * exactly the browsers that can hold no overrides to badge in the first place.
       * Action: return what was collected before the throw — an unreachable store
       * means no per-tab overrides exist, so an empty list is the truthful answer.
       */
    }
    return keys;
  }

  /**
   * Drops the key from the LOADED provider stack's topmost occurrence, as well
   * as from storage. A provider dict handed to `Config.load` is a snapshot, so
   * clearing storage alone stopped the override surviving a reload but left it
   * shadowing every lower-priority provider for the rest of the session — which
   * is not "stops shadowing", and it broke every instant-apply setting that is
   * also overridable: the control wrote the user's choice, re-read the
   * still-shadowed value, and snapped back.
   *
   * Walking the provider stack (rather than trusting one remembered
   * `#liveOverrides` reference) matters because `Config.load` can be called again
   * with an entirely different set of dictionaries — a preview harness that
   * snapshots the resolved config and restores it later, for instance, bakes
   * the override's value into a plain dict that carries no memory of where it
   * came from. `#liveOverrides` then points at a dictionary a read no longer
   * uses, and the delete would silently do nothing while the baked-in value
   * keeps shadowing every write underneath it.
   *
   * Only the TOPMOST occurrence is removed — the last provider in the array that
   * still has the key, since a later provider wins — not every
   * occurrence: a lower-priority provider legitimately holding the same key
   * (a static default, say) is a real value the clear must reveal, not another
   * copy of the override to erase. Removing every occurrence would delete that
   * default right along with the override and break the very fallback this
   * method exists to restore.
   *
   * @req FR:config-settings/querystring.clear-override
   * @req FR:config-settings/querystring.clear-override.normalize
   * @req FR:config-settings/querystring.clear-override.live
   * @req FR:config-settings/querystring.clear-override.error
   * @req FR:config-settings/querystring.persist.encapsulated
   */
  clearOverride(key: string): void {
    const env = this.#env;
    if (!env) return;
    const k = key.toLowerCase();
    // Outside the guard on purpose: a plain object delete cannot throw, and it is
    // the half that makes the clear take effect for THIS session even when storage
    // is unreachable. Delete from `#liveOverrides` AND from the topmost currently
    // loaded provider that still holds the key — not just the remembered
    // `#liveOverrides` reference, so a `Config.load` call between `load()`
    // and this clear (e.g. a preview harness swapping the stack) can't leave the
    // key shadowed by a dict this loop no longer touches. `Config.removeTopmost`
    // walks from the END of the array (highest priority) and stops at the FIRST
    // match: that is the one occurrence a read currently resolves to, and the only
    // one this clear is entitled to remove — a lower-priority provider under it
    // keeps its own value, which is what the clear is supposed to reveal.
    // The provider-stack walk runs FIRST, before touching `#liveOverrides`: when
    // `#liveOverrides` is still the same object as the stack's own querystring
    // provider (the common case), deleting from it first would empty that
    // provider out from under this walk, which would then fall through to the
    // next lower-priority provider and delete ITS legitimate value instead.
    //
    // Guarded on `#liveOverrides` actually holding the key: without this guard,
    // a tab with no `?key=…` override at all still walks the stack and deletes
    // the key from whichever provider happens to hold it topmost — a static
    // default, a browser-locale value, anything — even though there is no
    // override to clear. `#liveOverrides` is the one record of what this session
    // actually has as a live querystring override, so it is the right gate even
    // though the delete below no longer targets it directly in every case (see
    // above: `Config.load` can replace the stack with a dict that carries no
    // memory of where its value came from).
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
    return key.includes('.') || this.#persistKeys.has(key);
  }
}
