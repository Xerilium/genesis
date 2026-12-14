import { Slot } from "../context/slot.js";
import type { Config } from "./config.js";
import type { ConfigEnvironment } from "./types.js";
import type { DomainConfig } from "./domain-config.js";
import type { Querystring } from "./querystring.js";
import type { UserSettings } from "./user-settings.js";

/**
 * The slots that the config area owns.
 *
 * @req FR:config-settings/context.@api
 */
export class ConfigSlots {
  static readonly environment = new Slot<ConfigEnvironment>(
    "config.environment",
  );
  static readonly config = new Slot<Config>("config");
  static readonly querystring = new Slot<Querystring>("config.querystring");
  static readonly domainConfig = new Slot<DomainConfig>("config.domain");
  static readonly userSettings = new Slot<UserSettings>("config.user-settings");
}
