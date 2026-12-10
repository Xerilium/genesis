import type { ContextBuilder } from './context-builder.js';

/**
 * Adds values to a Context while `Genesis.create` runs. Each runtime area
 * (logging, config, errors, i18n) ships one.
 *
 * @req FR:runtime-conventions/context.install.extension
 * @req FR:runtime-conventions/$context-extension
 */
export interface ContextExtension {
  /** Shown in error messages. */
  readonly name: string;
  /** Register values through the builder. May read slots that earlier extensions registered. */
  install(builder: ContextBuilder): void;
}
