/** Reads the product's settings. A config package satisfies this shape without an import. */
export interface ConfigReader {
  get(key: string): string | undefined;
  isEnabled(key: string): boolean;
  getNumber(key: string): number | undefined;
}

/** Receives the warnings i18n raises. A logging package satisfies this shape without an import. */
export interface I18nLogger {
  warn(source: string, code: string, context?: Record<string, unknown>): void;
}

export interface I18nRuntimeOptions {
  config?: ConfigReader;
  logger?: I18nLogger;
}

const unsetConfig: ConfigReader = {
  get: () => undefined,
  isEnabled: () => false,
  getNumber: () => undefined,
};

const silentLogger: I18nLogger = { warn: () => undefined };

let config: ConfigReader = unsetConfig;
let logger: I18nLogger = silentLogger;

/**
 * Connects i18n to the product's settings and logger. An omitted part resets to its default.
 *
 * @req FR:i18n/runtime.@function
 * @req FR:i18n/runtime.input
 * @req FR:i18n/runtime.default
 */
export function configureI18n(options: I18nRuntimeOptions = {}): void {
  config = options.config ?? unsetConfig;
  logger = options.logger ?? silentLogger;
}

/** @internal */
export function getConfigReader(): ConfigReader {
  return config;
}

/** @internal */
export function getI18nLogger(): I18nLogger {
  return logger;
}
