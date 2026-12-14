import type { Dict, Value } from "./types.js";

const hasOwn = Object.prototype.hasOwnProperty;

/**
 * The layered settings store. Providers are flat dicts, lowest priority first.
 * A key with a `$` prefix is sealed: no higher layer can override it.
 *
 * @req FR:config-settings/read.@function
 * @req FR:config-settings/read.input
 * @req FR:config-settings/read.native-storage
 * @req FR:config-settings/read.output
 */
export class Config {
  #providers: Dict[] = [];

  /**
   * @req FR:config-settings/load.@function
   * @req FR:config-settings/load.input
   * @req FR:config-settings/load.stack
   * @req FR:config-settings/load.normalize
   */
  load(ps: Dict[]): void {
    for (const p of ps) this.#normalizeKeysInPlace(p);
    this.#providers = ps;
  }

  /**
   * @req FR:config-settings/read.@function.get
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get
   * @req FR:config-settings/read.unknown
   */
  get(key: string): string {
    const raw = this.#lookup(key);
    return raw === undefined ? "" : String(raw);
  }

  /**
   * @req FR:config-settings/read.@function.get-number
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-number
   * @req FR:config-settings/read.coerce.get-number.string
   * @req FR:config-settings/read.coerce.get-number.boolean
   * @req FR:config-settings/read.coerce.get-number.non-finite
   * @req FR:config-settings/read.unknown
   */
  getNumber(key: string): number {
    const raw = this.#lookup(key);
    if (raw === undefined) return 0;
    if (typeof raw === "number") return Number.isFinite(raw) ? raw : 0;
    if (typeof raw === "boolean") return raw ? 1 : 0;
    const n = Number(raw);
    return Number.isFinite(n) ? n : 0;
  }

  /**
   * @req FR:config-settings/read.@function.get-date
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.get-date
   * @req FR:config-settings/read.unknown
   */
  getDate(key: string): Date | undefined {
    const raw = this.#lookup(key);
    if (raw === undefined) return undefined;
    const d = new Date(String(raw));
    return isNaN(d.getTime()) ? undefined : d;
  }

  /**
   * @req FR:config-settings/read.@function.is-enabled
   * @req FR:config-settings/read.coerce
   * @req FR:config-settings/read.coerce.is-enabled
   * @req FR:config-settings/read.unknown
   */
  isEnabled(key: string): boolean {
    const raw = this.#lookup(key);
    return (
      raw === true || (typeof raw === "string" && raw.toLowerCase() === "true")
    );
  }

  /**
   * @req FR:config-settings/read.@function.export
   * @req FR:config-settings/read.export
   * @req FR:config-settings/read.export.sealed
   */
  export(): Array<{ key: string; value: Value }> {
    // Collect every key seen across all providers. Sealed keys live with a
    // `$` prefix in storage; surface them under their unprefixed name so the
    // snapshot matches what `get*` would resolve.
    const keys = new Set<string>();
    for (const p of this.#providers) {
      for (const k of Object.keys(p)) {
        keys.add(k.startsWith("$") ? k.slice(1) : k);
      }
    }
    const result: Array<{ key: string; value: Value }> = [];
    for (const key of Array.from(keys).sort()) {
      const v = this.#lookup(key);
      if (v !== undefined) result.push({ key, value: v });
    }
    return result;
  }

  /**
   * @req FR:config-settings/read.@function.is-sealed
   * @req FR:config-settings/read.sealed-check
   */
  isSealed(key: string): boolean {
    const sealedKey = "$" + key.toLowerCase();
    return this.#providers.some((p) => hasOwn.call(p, sealedKey));
  }

  /**
   * Delete a lowercase key from the topmost loaded provider that holds it: the
   * one occurrence a read resolves to. A lower provider keeps its own value.
   * `Querystring.clearOverride` calls this.
   *
   * @req FR:config-settings/querystring.clear-override.live
   */
  removeTopmost(key: string): void {
    for (let i = this.#providers.length - 1; i >= 0; i--) {
      if (hasOwn.call(this.#providers[i], key)) {
        delete this.#providers[i]![key];
        break;
      }
    }
  }

  /**
   * @req FR:config-settings/load.normalize
   */
  #normalizeKeysInPlace(dict: Dict): void {
    for (const k of Object.keys(dict)) {
      const lower = k.toLowerCase();
      if (lower !== k) {
        dict[lower] = dict[k]!;
        delete dict[k];
      }
    }
  }

  /**
   * @req FR:config-settings/read.layering
   * @req FR:config-settings/read.sealed
   * @req FR:config-settings/read.sealed.prefix
   * @req FR:config-settings/querystring.sealed
   * @req FR:config-settings/read.normalize
   */
  #lookup(key: string): Value | undefined {
    const k = key.toLowerCase();
    const sealedKey = "$" + k;
    let result: Value | undefined;
    for (const p of this.#providers) {
      if (hasOwn.call(p, sealedKey)) return p[sealedKey];
      if (hasOwn.call(p, k)) result = p[k];
    }
    return result;
  }
}
