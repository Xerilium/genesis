/** Failure kinds that `GenConfigError` reports. */
export type GenConfigErrorCode =
  | "invalid-key"
  | "invalid-value"
  | "invalid-type"
  | "missing";

/**
 * Error for every config failure. Handle it by `code`, not by message text.
 * A message names keys and providers, never values, because a value can be a secret.
 * @req FR:config-settings/error.@function
 * @req FR:config-settings/error.message.what
 * @req FR:config-settings/error.message.next
 * @req FR:config-settings/error.safe
 */
export class GenConfigError extends Error {
  readonly code: GenConfigErrorCode;
  readonly key: string | undefined;
  readonly provider: string | undefined;

  constructor(
    code: GenConfigErrorCode,
    message: string,
    key?: string,
    provider?: string,
  ) {
    super(message);
    this.name = "GenConfigError";
    this.code = code;
    this.key = key;
    this.provider = provider;
  }
}

const from = (provider: string | undefined): string =>
  provider === undefined ? "" : ` in provider "${provider}"`;

/** @req FR:config-settings/error.codes.key */
export function invalidKey(key: string, provider?: string): GenConfigError {
  return new GenConfigError(
    "invalid-key",
    `Key "${key}" is not valid${from(provider)}. Use dot-separated lowercase kebab-case segments.`,
    key,
    provider,
  );
}

/** @req FR:config-settings/error.codes.value */
export function invalidValue(key: string, provider: string): GenConfigError {
  return new GenConfigError(
    "invalid-value",
    `Key "${key}" in provider "${provider}" holds a value that is not a string, number, or boolean. Use a flat value.`,
    key,
    provider,
  );
}

/** @req FR:config-settings/error.codes.type */
export function invalidType(key: string, type: string): GenConfigError {
  return new GenConfigError(
    "invalid-type",
    `Key "${key}" does not hold a ${type} value. Change the value or read it as another type.`,
    key,
  );
}

/** @req FR:config-settings/error.codes.missing */
export function missing(key: string): GenConfigError {
  return new GenConfigError(
    "missing",
    `Key "${key}" is not set. Set it in a provider or pass a default.`,
    key,
  );
}
