import type { ContextBuilder } from "../context/context-builder.js";
import type { ContextExtension } from "../context/context-extension.js";
import { Config } from "./config.js";
import { ConfigSlots } from "./config-slots.js";
import { DomainConfig } from "./domain-config.js";
import { Querystring, type QuerystringOptions } from "./querystring.js";
import { UserSettings, type UserSettingsOptions } from "./user-settings.js";
import type { ConfigEnvironment } from "./types.js";

/**
 * Options for {@link ConfigExtension}.
 *
 * @req FR:config-settings/context.input
 * @req FR:config-settings/$config-options
 */
export interface ConfigOptions {
  /** The page to read. Omit it in a runtime with no page, such as a server. */
  environment?: ConfigEnvironment;
  querystring?: QuerystringOptions;
  userSettings?: UserSettingsOptions;
}

/**
 * Registers the config area on a Context. Each service is built on its first read.
 *
 * @req FR:config-settings/context.@function
 */
export class ConfigExtension implements ContextExtension {
  readonly name = "config";

  constructor(private readonly options: ConfigOptions = {}) {}

  /**
   * @req FR:config-settings/context.slots
   * @req FR:config-settings/context.config
   * @req FR:config-settings/context.querystring
   * @req FR:config-settings/context.domain
   * @req FR:config-settings/context.user-settings
   * @req FR:config-settings/context.options
   * @req FR:config-settings/context.environment
   * @req FR:config-settings/context.environment.none
   */
  install(builder: ContextBuilder): void {
    if (this.options.environment)
      builder.provide(ConfigSlots.environment, this.options.environment);
    builder
      .provideFactory(ConfigSlots.config, () => new Config())
      .provideFactory(
        ConfigSlots.querystring,
        (context) => new Querystring(context, this.options.querystring),
      )
      .provideFactory(
        ConfigSlots.domainConfig,
        (context) => new DomainConfig(context),
      )
      .provideFactory(
        ConfigSlots.userSettings,
        (context) => new UserSettings(context, this.options.userSettings),
      );
  }
}
