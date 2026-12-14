import type { Context } from "../context/context.js";
import { ConfigSlots } from "./config-slots.js";
import type { Dict } from "./types.js";

/**
 * Host-keyed provider: the entry from `domains` that matches the served host,
 * case-insensitively — by full hostname first, then by its first label — or an
 * empty dict. Returned as-is so `$`-sealed keys pass through.
 */
export class DomainConfig {
  constructor(private readonly context: Context) {}

  /**
   * `allowOverride` (default `false`) gates whether the `config.domain` querystring
   * value can stand in for the host; pass `true` only from a dev build.
   *
   * @req FR:config-settings/domain.@function
   * @req FR:config-settings/domain.input
   * @req FR:config-settings/domain.override
   * @req FR:config-settings/domain.override.dev-only
   * @req FR:config-settings/domain.override.string-only
   * @req FR:config-settings/context.environment.none.domain
   * @req FR:config-settings/domain.match
   * @req FR:config-settings/domain.match.exact
   * @req FR:config-settings/domain.match.label
   * @req FR:config-settings/domain.match.none
   * @req FR:config-settings/domain.output
   */
  load(
    domains: Record<string, Dict>,
    host?: string,
    allowOverride = false,
  ): Dict {
    const override = allowOverride
      ? this.context.get(ConfigSlots.querystring).load()["config.domain"]
      : undefined;
    const name = (
      typeof override === "string" && override !== ""
        ? override
        : (host ?? this.#hostname())
    ).toLowerCase();
    if (name === "") return {};
    const label = name.split(".")[0]!;
    let byLabel: Dict | undefined;
    for (const [key, dict] of Object.entries(domains)) {
      const k = key.toLowerCase();
      if (k === name) return dict;
      if (k === label) byLabel ??= dict;
    }
    return byLabel ?? {};
  }

  #hostname(): string {
    return this.context.has(ConfigSlots.environment)
      ? this.context.get(ConfigSlots.environment).hostname
      : "";
  }
}
