import { invalidKey } from "./errors.js";
import { isKey } from "./keys.js";
import type { GenConfigProvider, GenConfigValue } from "./types.js";

/**
 * Makes a provider from a flat object. The provider copies the values at creation.
 * `createConfig` rejects a nested value.
 * @req FR:config-settings/object.@function
 * @req FR:config-settings/object.input
 * @req FR:config-settings/object.copy
 * @req FR:config-settings/object.flat
 */
export function objectProvider(
  name: string,
  values: Readonly<Record<string, GenConfigValue>>,
): GenConfigProvider {
  const copy = { ...values };
  return { name, read: () => ({ ...copy }) };
}

/**
 * Makes a provider from environment variables. The caller passes the variables in.
 * `GEN_LOGGING__LEVEL` becomes `logging.level`. A single `_` becomes `-`.
 * @req FR:config-settings/env.@function
 * @req FR:config-settings/env.input
 * @req FR:config-settings/env.key.example
 * @req FR:config-settings/env.select
 * @req FR:config-settings/env.key
 * @req FR:config-settings/env.key.prefix
 * @req FR:config-settings/env.key.case
 * @req FR:config-settings/env.key.dot
 * @req FR:config-settings/env.key.dash
 * @req FR:config-settings/env.value
 * @req FR:config-settings/env.unset
 */
export function envProvider(
  env: Readonly<Record<string, string | undefined>>,
  prefix = "GEN_",
): GenConfigProvider {
  return {
    name: "env",
    read() {
      const values: Record<string, GenConfigValue> = {};
      for (const [variable, value] of Object.entries(env)) {
        if (value === undefined || !variable.startsWith(prefix)) continue;
        const key = variable
          .slice(prefix.length)
          .toLowerCase()
          .split("__")
          .map((segment) => segment.replaceAll("_", "-"))
          .join(".");
        values[key] = value;
      }
      return values;
    },
  };
}

/**
 * Makes a provider from a querystring. It returns only keys in the allow list.
 * @req FR:config-settings/query.@function
 * @req FR:config-settings/query.input
 * @req FR:config-settings/query.key.example
 * @req FR:config-settings/query.allow
 * @req FR:config-settings/query.allow.ignore
 * @req FR:config-settings/query.allow.keys
 * @req FR:config-settings/query.key
 * @req FR:config-settings/query.value
 * @req FR:config-settings/query.last
 */
export function queryProvider(
  search: string,
  allow: readonly string[],
  prefix = "gen.",
): GenConfigProvider {
  for (const key of allow) {
    if (!isKey(key)) throw invalidKey(key, "query");
  }
  const allowed = new Set(allow);
  return {
    name: "query",
    read() {
      const values: Record<string, GenConfigValue> = {};
      for (const [name, value] of new URLSearchParams(search)) {
        if (!name.startsWith(prefix)) continue;
        const key = name.slice(prefix.length);
        if (allowed.has(key)) values[key] = value;
      }
      return values;
    },
  };
}
