import type { ContextBuilder } from "../context/context-builder.js";
import type { ContextExtension } from "../context/context-extension.js";
import { ActiveI18n } from "./active-i18n.js";
import { Format } from "./format.js";
import { I18n } from "./i18n.js";
import type { ConfigReader, I18nLogger } from "./ports.js";
import { I18nSlots } from "./slots.js";

const UNSET_CONFIG: ConfigReader = {
  get: () => undefined,
  isEnabled: () => false,
};

const SILENT_LOGGER: I18nLogger = { warn: () => undefined };

/**
 * Installs i18n on a Context. An earlier extension may provide the config and logger
 * slots. The extension fills in an unset config and a silent logger for any it finds missing.
 *
 * @req FR:i18n/context.@api
 * @req FR:i18n/context.extension
 * @req FR:i18n/context.ports.default
 * @req FR:i18n/context.isolated
 */
export class I18nExtension implements ContextExtension {
  readonly name = "i18n";

  install(builder: ContextBuilder): void {
    if (!builder.has(I18nSlots.config))
      builder.provide(I18nSlots.config, UNSET_CONFIG);
    if (!builder.has(I18nSlots.logger))
      builder.provide(I18nSlots.logger, SILENT_LOGGER);
    builder
      .provideFactory(I18nSlots.active, () => new ActiveI18n())
      .provideFactory(I18nSlots.i18n, (context) => new I18n(context))
      .provideFactory(I18nSlots.format, (context) => new Format(context));
  }
}
