import { invalidKey, invalidType, invalidValue, missing } from "./errors.js";
import { isKey, isSegment } from "./keys.js";
import type { GenConfigProvider, GenConfigValue } from "./types.js";

function isValue(value: unknown): value is GenConfigValue {
  const type = typeof value;
  return type === "string" || type === "number" || type === "boolean";
}

function snapshot(
  providers: readonly GenConfigProvider[],
): Map<string, GenConfigValue> {
  const merged = new Map<string, GenConfigValue>();
  for (const provider of providers) {
    const values = provider.read();
    for (const key of Object.keys(values)) {
      if (!isKey(key)) throw invalidKey(key, provider.name);
      const value: unknown = values[key];
      if (!isValue(value)) throw invalidValue(key, provider.name);
      merged.set(key, value);
    }
  }
  return merged;
}

function checkKey(key: string): void {
  if (!isKey(key)) throw invalidKey(key);
}

/**
 * A read-only config built from providers. Create one with `createConfig`.
 * Each typed read takes a key and an optional default, and returns the typed value.
 * @req FR:config-settings/$config
 * @req FR:config-settings/read.@function
 * @req FR:config-settings/read.input
 * @req FR:config-settings/read.output
 */
export class GenConfig {
  readonly #providers: readonly GenConfigProvider[];
  readonly #values: Map<string, GenConfigValue>;

  /** @internal Use `createConfig`. */
  constructor(providers: readonly GenConfigProvider[]) {
    this.#providers = [...providers];
    this.#values = snapshot(this.#providers);
    Object.freeze(this);
  }

  /**
   * Returns the raw value for a key, or `undefined` when no provider defines it.
   * @req FR:config-settings/read.get
   * @req FR:config-settings/read.key
   */
  get(key: string): GenConfigValue | undefined {
    checkKey(key);
    return this.#values.get(key);
  }

  /**
   * Reports whether any provider defines a key.
   * @req FR:config-settings/read.has
   */
  has(key: string): boolean {
    checkKey(key);
    return this.#values.has(key);
  }

  /**
   * Reads a value as text. A number or boolean returns its text form.
   * @req FR:config-settings/read.string
   * @req FR:config-settings/read.default
   * @req FR:config-settings/read.default.present
   * @req FR:config-settings/read.missing
   */
  getString(key: string, fallback?: string): string {
    const value = this.get(key);
    if (value === undefined) return this.#fallback(key, fallback);
    return String(value);
  }

  /**
   * Reads a value as a finite number. A numeric string converts.
   * @req FR:config-settings/read.number
   * @req FR:config-settings/read.number.invalid
   * @req FR:config-settings/read.default
   * @req FR:config-settings/read.missing
   */
  getNumber(key: string, fallback?: number): number {
    const value = this.get(key);
    if (value === undefined) return this.#fallback(key, fallback);
    const parsed =
      typeof value === "number"
        ? value
        : typeof value === "string" && value.trim() !== ""
          ? Number(value)
          : Number.NaN;
    if (!Number.isFinite(parsed)) throw invalidType(key, "number");
    return parsed;
  }

  /**
   * Reads a value as a boolean. The strings `true` and `false` convert in any letter case.
   * @req FR:config-settings/read.boolean
   * @req FR:config-settings/read.boolean.invalid
   * @req FR:config-settings/read.default
   * @req FR:config-settings/read.missing
   */
  getBoolean(key: string, fallback?: boolean): boolean {
    const value = this.get(key);
    if (value === undefined) return this.#fallback(key, fallback);
    if (typeof value === "boolean") return value;
    if (typeof value === "string") {
      const text = value.toLowerCase();
      if (text === "true") return true;
      if (text === "false") return false;
    }
    throw invalidType(key, "boolean");
  }

  /**
   * Reads the flag `flags.{flag}`. An undefined flag is off.
   * @req FR:config-settings/flags.@function
   * @req FR:config-settings/flags.input
   * @req FR:config-settings/flags.output
   * @req FR:config-settings/flags.key
   * @req FR:config-settings/flags.default
   * @req FR:config-settings/flags.invalid
   */
  isEnabled(flag: string): boolean {
    if (!isSegment(flag)) throw invalidKey(flag);
    return this.getBoolean(`flags.${flag}`, false);
  }

  /**
   * Returns a new config that reads every provider again. This config stays unchanged.
   * @req FR:config-settings/create.reload
   * @req FR:config-settings/create.reload.same
   */
  reload(): GenConfig {
    return new GenConfig(this.#providers);
  }

  #fallback<T>(key: string, fallback: T | undefined): T {
    if (fallback === undefined) throw missing(key);
    return fallback;
  }
}

/**
 * Builds a config. The last provider that defines a key wins.
 * @req FR:config-settings/create.@function
 * @req FR:config-settings/create.order
 * @req FR:config-settings/create.snapshot
 * @req FR:config-settings/create.keys
 * @req FR:config-settings/create.values
 * @req FR:config-settings/create.input
 * @req FR:config-settings/create.keys.error
 * @req FR:config-settings/create.values.error
 * @req FR:config-settings/create.output
 * @req NFR:config-settings/config.deps
 * @req NFR:config-settings/config.neutral
 * @req NFR:config-settings/config.pure
 */
export function createConfig(
  providers: readonly GenConfigProvider[],
): GenConfig {
  return new GenConfig(providers);
}
