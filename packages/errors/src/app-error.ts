import {
  getLocalizer,
  getLogger,
  lookupMessage,
  lookupMitigation,
} from "./runtime.js";
import type {
  AppErrorOptions,
  ErrorCode,
  ErrorParams,
  FormattedErrorCode,
  RegisteredErrorCodes,
} from "./types.js";

const HAS_PLACEHOLDER = /\{[a-z][a-zA-Z0-9]*\}/;
const PLACEHOLDER_PATTERN = /\{([a-z][a-zA-Z0-9]*)\}/g;

type CreateArgs<C extends string> = [keyof RegisteredErrorCodes] extends [never]
  ? [
      params?: Record<string, unknown> | AppErrorOptions,
      options?: AppErrorOptions,
    ]
  : C extends FormattedErrorCode
    ? [params: ErrorParams<C>, options?: AppErrorOptions]
    : [options?: AppErrorOptions];

/** Key of the next steps that sit beside a code in a locale catalog. */
function mitigationKey(code: string): string {
  return `${code}_mitigation`;
}

/** @req FR:error-handling/error.unregistered */
function requireTemplate(code: string): string {
  const template = lookupMessage(code);
  if (template === undefined) {
    throw new Error(
      `AppError: code "${code}" is not registered. Import the package that owns the code before the first error of this code.`,
    );
  }
  return template;
}

// `has` runs first so a missing key never triggers a missing-key handler in the localizer.
function resolveLocalized(
  key: string,
  code: string,
  action: string,
  fallback: string | undefined,
): string | undefined {
  const localizer = getLocalizer();
  if (!localizer) return fallback;
  if (!localizer.has(key)) {
    getLogger().warn(action, {
      code,
      reason: "CatalogMissingCode",
      language: localizer.language,
    });
    return fallback;
  }
  const value = localizer.get(key);
  if (typeof value !== "string") {
    getLogger().warn(action, {
      code,
      reason: "CatalogValueNotString",
      language: localizer.language,
      resolvedType: typeof value,
    });
    return fallback;
  }
  return value;
}

/**
 * @req FR:error-handling/error.lookup.i18n-first
 * @req FR:error-handling/error.lookup.bundled-fallback
 * @req FR:error-handling/error.lookup.bundled-fallback.no-localizer
 * @req FR:error-handling/error.lookup.bundled-fallback.missing-entry
 * @req FR:error-handling/error.lookup.bundled-fallback.non-string
 * @req FR:error-handling/error.lookup.bundled-fallback.warn
 */
function resolveTemplate(code: string, canonical: string): string {
  return (
    resolveLocalized(code, code, "ResolveTemplate", canonical) ?? canonical
  );
}

/**
 * @req FR:error-handling/error.mitigation.i18n-first
 * @req FR:error-handling/error.mitigation.bundled-fallback
 * @req FR:error-handling/error.mitigation.no-interpolation
 * @req FR:error-handling/error.mitigation.no-interpolation.literal-braces
 * @req FR:error-handling/error.mitigation.missing
 */
function resolveMitigation(code: string): string | undefined {
  const english = lookupMitigation(code);
  if (english === undefined) return undefined;
  return resolveLocalized(
    mitigationKey(code),
    code,
    "ResolveMitigation",
    english,
  );
}

function placeholderNames(template: string): string[] {
  const names = new Set<string>();
  for (const match of template.matchAll(PLACEHOLDER_PATTERN)) {
    if (match[1]) names.add(match[1]);
  }
  return [...names];
}

const isSet = (value: unknown): boolean =>
  value !== undefined && value !== null;

/**
 * @req FR:error-handling/error.lookup.placeholder-soft-fail
 * @req FR:error-handling/error.lookup.placeholder-soft-fail.warn
 * @req FR:error-handling/error.lookup.placeholder-soft-fail.throw
 */
function interpolate(
  code: string,
  localized: string,
  canonical: string,
  params: Record<string, unknown> | undefined,
): string {
  if (params === undefined || params === null || typeof params !== "object") {
    throw new Error(
      `AppError: code "${code}" requires params (template: "${localized}")`,
    );
  }
  let template = localized;
  if (template !== canonical) {
    const localizedMissing = placeholderNames(template).some(
      (n) => !isSet(params[n]),
    );
    const canonicalFilled = placeholderNames(canonical).every((n) =>
      isSet(params[n]),
    );
    if (localizedMissing && canonicalFilled) {
      getLogger().warn("InterpolateTemplate", {
        code,
        reason: "CatalogPlaceholderMismatch",
        canonicalPlaceholders: placeholderNames(canonical),
        localizedPlaceholders: placeholderNames(localized),
      });
      template = canonical;
    }
  }
  return template.replace(PLACEHOLDER_PATTERN, (_, name: string) => {
    const value = params[name];
    if (!isSet(value)) {
      throw new Error(
        `AppError: code "${code}" missing param "${name}" (template: "${template}")`,
      );
    }
    return String(value);
  });
}

interface AppErrorInit extends AppErrorOptions {
  code: string;
  message: string;
  mitigation?: string | undefined;
}

/**
 * @req FR:error-handling/$app-error
 * @req FR:error-handling/error.@package
 */
export class AppError extends Error {
  readonly code: string;
  readonly mitigation?: string | undefined;
  /** Not readonly so a logger can stamp its own source once. */
  source?: string | undefined;
  /** Not readonly so a boundary can attach the ID once after construction. */
  correlationId?: string | undefined;
  readonly exception?: unknown;
  readonly innerError?: AppError | undefined;
  readonly detail?: string | undefined;

  protected constructor(init: AppErrorInit) {
    super(init.message);
    this.name = "AppError";
    this.code = init.code;
    this.mitigation = init.mitigation;
    this.source = init.source;
    this.correlationId = init.correlationId;
    this.exception = init.exception;
    this.innerError = init.innerError;
    this.detail = init.detail;
  }

  /**
   * Builds an error from a registered code. The English template decides whether
   * the code takes params.
   *
   * @req FR:error-handling/error.@factory
   * @req FR:error-handling/error.input
   * @req FR:error-handling/error.lookup
   * @req FR:error-handling/error.lookup.canonical-partition
   * @req FR:error-handling/error.mitigation
   */
  static create<C extends ErrorCode>(
    code: C,
    ...rest: CreateArgs<C>
  ): AppError {
    const canonical = requireTemplate(code);
    const formatted = HAS_PLACEHOLDER.test(canonical);
    const [first, second] = rest as [unknown, AppErrorOptions | undefined];
    const params = formatted
      ? (first as Record<string, unknown> | undefined)
      : undefined;
    const options = (formatted ? second : first) as AppErrorOptions | undefined;
    const localized = resolveTemplate(code, canonical);
    const message = formatted
      ? interpolate(code, localized, canonical, params)
      : localized;
    return new AppError({
      ...options,
      code,
      message,
      mitigation: resolveMitigation(code),
    });
  }
}

/**
 * @req FR:error-handling/$external-error
 * @req FR:error-handling/error.@external
 * @req FR:error-handling/error.lookup.external
 * @req FR:error-handling/error.mitigation.external
 */
export class ExternalError extends AppError {
  constructor(
    code: string,
    message: string,
    source: string,
    options: Omit<AppErrorOptions, "source"> = {},
  ) {
    super({ ...options, code, message, source, mitigation: undefined });
    this.name = "ExternalError";
  }
}
