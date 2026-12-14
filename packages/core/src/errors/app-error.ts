import { CatalogKeys } from "../error-registry/catalog-keys.js";
import type { ErrorRegistry } from "../error-registry/error-registry.js";
import {
  HAS_PLACEHOLDER,
  PLACEHOLDER_PATTERN_G,
} from "../error-registry/placeholder.js";
import type {
  ErrorCode,
  RegisteredErrorCodes,
} from "../error-registry/registered-error-codes.js";

// @req FR:error-registry/codes.@union-type.formatted
export type FormattedErrorCode = {
  [K in ErrorCode]: RegisteredErrorCodes[K] extends never ? never : K;
}[ErrorCode];

// @req FR:error-registry/codes.@union-type.simple
export type SimpleErrorCode = Exclude<ErrorCode, FormattedErrorCode>;

// @req FR:error-registry/codes.@params
export type ErrorParams = {
  [K in FormattedErrorCode]: RegisteredErrorCodes[K];
};

/** The arguments of `AppError.create` after the code. */
export type CreateRest<C extends ErrorCode> = C extends FormattedErrorCode
  ? [params: ErrorParams[C], options?: AppErrorOptions]
  : [options?: AppErrorOptions];

/**
 * Silently rendering the raw code would ship a developer string to the UI.
 *
 * @req FR:error-handling/error.unregistered
 */
function requireTemplate(errors: ErrorRegistry, code: string): string {
  const template = errors.lookupMessage(code);
  if (template === undefined) {
    throw new Error(
      `AppError: code "${code}" is not registered. The package that owns this code registers it when it installs its extension — confirm the extension is installed on the Context before the first AppError of this code throws.`,
    );
  }
  return template;
}

// A translator-mangled localized template could drop placeholders and mis-route
// the second positional arg into `options`.
//
// @req FR:error-handling/error.lookup.canonical-partition
function isFormatted(errors: ErrorRegistry, code: ErrorCode): boolean {
  return HAS_PLACEHOLDER.test(requireTemplate(errors, code));
}

/**
 * The `exists` check avoids firing the missing-key handler, which would create
 * another AppError and recurse on its own missing key. A non-string `t()` result
 * (translator-controlled) must not flow as an object/array into `interpolate`.
 * The warn is plain (no AppError) to keep the path non-recursive — we are inside
 * the very machinery that builds AppError messages.
 *
 * @req FR:error-handling/error.lookup.i18n-first
 * @req FR:error-handling/error.lookup.bundled-fallback.no-locale
 * @req FR:error-handling/error.lookup.bundled-fallback.missing-entry
 * @req FR:error-handling/error.lookup.bundled-fallback.non-string
 * @req FR:error-handling/error.lookup.bundled-fallback
 * @req FR:error-handling/error.lookup.bundled-fallback.warn
 */
function resolveTemplate(errors: ErrorRegistry, code: ErrorCode): string {
  const fallback = requireTemplate(errors, code);
  const i18n = errors.translator();
  if (!i18n) return fallback;
  if (!i18n.exists(code)) {
    errors.logger("AppError").warn("ResolveTemplate", undefined, {
      code,
      reason: "CatalogMissingCode",
      language: i18n.language,
    });
    return fallback;
  }
  const resolved = i18n.t(code);
  if (typeof resolved !== "string") {
    errors.logger("AppError").warn("ResolveTemplate", undefined, {
      code,
      reason: "CatalogValueNotString",
      language: i18n.language,
      resolvedType: typeof resolved,
    });
    return fallback;
  }
  return resolved;
}

/**
 * Returns `undefined` when the code has no registered mitigation (unregistered
 * code, or a wiring gap where only the messages registered) — mitigation is a
 * display enhancement, not safety-critical the way `message` is, so this never
 * throws.
 *
 * @req FR:error-handling/error.mitigation
 * @req FR:error-handling/error.mitigation.i18n-first
 * @req FR:error-handling/error.mitigation.bundled-fallback
 * @req FR:error-handling/error.mitigation.no-interpolation
 */
function resolveMitigation(
  errors: ErrorRegistry,
  code: ErrorCode,
): string | undefined {
  const fallback = errors.lookupMitigation(code);
  const i18n = errors.translator();
  if (!i18n) return fallback;
  const key = CatalogKeys.mitigation(code);
  // i18next's OWN interpolator/nester runs on the resolved value before it reaches
  // us, regardless of the fact that AppError's own `interpolate` (above) must never
  // touch mitigation text — a mitigation body legitimately contains literal
  // `{{like-this}}` markers or `$t(...)`-shaped substrings (e.g. remediation steps
  // quoting a template placeholder back at the reader, or a query snippet that happens
  // to contain that syntax). i18next's installed default already leaves an unresolved
  // `{{var}}` untouched (`interpolation.skipOnVariables` defaults to `true`) — passed
  // explicitly here so behavior doesn't silently change on an i18next upgrade that
  // flips that default back. `nest: false` is what actually matters today: nesting
  // is NOT gated by `skipOnVariables`, so a `$t(...)`-shaped substring would otherwise
  // resolve as a recursive translation lookup and not survive verbatim.
  if (!i18n.exists(key)) {
    errors.logger("AppError").warn("ResolveMitigation", undefined, {
      code,
      reason: "CatalogMissingCode",
      language: i18n.language,
    });
    return fallback;
  }
  const resolved = i18n.t(key, {
    interpolation: { skipOnVariables: true },
    nest: false,
  });
  if (typeof resolved !== "string") {
    errors.logger("AppError").warn("ResolveMitigation", undefined, {
      code,
      reason: "CatalogValueNotString",
      language: i18n.language,
      resolvedType: typeof resolved,
    });
    return fallback;
  }
  return resolved;
}

// A raw `{name}` marker must never ship to the UI. A translator rename (`{status}` →
// `{code}`) would otherwise throw "missing param" inside the already-degraded
// error-render path; a missing caller param is a product bug, not a translation
// bug. Dropped placeholders are not soft-failed: they don't throw — they just
// don't interpolate.
//
// @req FR:error-handling/error.lookup.placeholder-soft-fail
// @req FR:error-handling/error.lookup.placeholder-soft-fail.warn
function interpolate(
  errors: ErrorRegistry,
  code: ErrorCode,
  template: string,
  canonicalTemplate: string,
  params: unknown,
): string {
  // @req FR:error-handling/error.lookup.placeholder-soft-fail.throw
  if (params === null || typeof params !== "object") {
    throw new Error(
      `AppError: code "${code}" requires params (template: "${template}")`,
    );
  }
  const lookup = params as Record<string, unknown>;

  const localizedNames = extractPlaceholderNames(template);
  const canonicalNames = extractPlaceholderNames(canonicalTemplate);
  const unsatisfied = localizedNames.some(
    (n) => lookup[n] === undefined || lookup[n] === null,
  );
  const canonicalSatisfied = canonicalNames.every(
    (n) => lookup[n] !== undefined && lookup[n] !== null,
  );
  if (unsatisfied && canonicalSatisfied && template !== canonicalTemplate) {
    errors.logger("AppError").warn("InterpolateTemplate", undefined, {
      code,
      reason: "CatalogPlaceholderMismatch",
      canonicalPlaceholders: canonicalNames,
      localizedPlaceholders: localizedNames,
    });
    template = canonicalTemplate;
  }

  return template.replace(PLACEHOLDER_PATTERN_G, (_, name: string) => {
    const value = lookup[name];
    if (value === undefined || value === null) {
      throw new Error(
        `AppError: code "${code}" missing param "${name}" (template: "${template}")`,
      );
    }
    return String(value);
  });
}

function extractPlaceholderNames(template: string): string[] {
  const names: string[] = [];
  for (const m of template.matchAll(PLACEHOLDER_PATTERN_G)) {
    if (m[1] && !names.includes(m[1])) names.push(m[1]);
  }
  return names;
}

/** Options accepted by every `AppError` overload. */
export interface AppErrorOptions {
  source?: string;
  correlationId?: string;
  exception?: unknown;
  innerError?: AppError;
  /** Text for display only. */
  detail?: string;
}

/**
 * Internal sentinel that lets subclasses (`ExternalError`) bypass the registry
 * lookup and supply a pre-resolved message + source directly.
 */
const PRESET = Symbol("AppError.preset");

interface PresetInput {
  readonly [PRESET]: {
    code: string;
    message: string;
    source: string;
    correlationId?: string;
    exception?: unknown;
    innerError?: AppError;
    detail?: string;
  };
}

/**
 * @req FR:error-handling/error.@class
 * @req FR:error-handling/error.mitigation
 * @req FR:error-handling/error.mitigation.missing
 * @req FR:error-handling/error.detail
 * @req FR:error-handling/error.registry
 * @req FR:error-handling/$app-error
 */
export class AppError extends Error {
  readonly code: string;
  /**
   * Markdown remediation steps for a registered code.
   */
  readonly mitigation?: string;
  /**
   * Not `readonly` solely so the logger can stamp its own source once; call
   * sites treat it as read-only.
   */
  source?: string;
  /**
   * Stable cross-system trace ID. Set at construction, or attached later at the
   * boundary that learns it (e.g. a client stamping the service request ID
   * onto an already-mapped error). Not `readonly` solely to allow
   * that one-time boundary attachment; call sites treat it as read-only.
   */
  correlationId?: string;
  readonly exception?: unknown;
  readonly innerError?: AppError;
  /** Text for display only. */
  readonly detail?: string;

  /**
   * @internal — prefer `AppError.create(errors, code, params?, options?)` or
   * `errors.create(code, params?, options?)` for the canonical, per-code-typed
   * call form. The constructor remains callable because `ExternalError` extends
   * `AppError`, but its overloads use a looser params union (TS1092 forbids
   * generic type parameters on constructors), so calls that should fail per-code
   * typing checks may silently typecheck.
   *
   * @req FR:error-handling/error.input
   * @req FR:error-handling/error.lookup
   */
  constructor(
    errors: ErrorRegistry,
    code: SimpleErrorCode,
    options?: AppErrorOptions,
  );
  constructor(
    errors: ErrorRegistry,
    code: FormattedErrorCode,
    params: ErrorParams[FormattedErrorCode],
    options?: AppErrorOptions,
  );
  /** @internal — for `ExternalError`; do not call directly. */
  constructor(preset: PresetInput);
  constructor(
    errorsOrPreset: ErrorRegistry | PresetInput,
    code?: ErrorCode,
    paramsOrOptions?: AppErrorOptions | ErrorParams[FormattedErrorCode],
    maybeOptions?: AppErrorOptions,
  ) {
    if (PRESET in errorsOrPreset) {
      const p = errorsOrPreset[PRESET];
      // @req FR:error-handling/external.message
      super(p.message);
      this.name = "AppError";
      this.code = p.code;
      // @req FR:error-handling/external.mitigation
      this.mitigation = undefined;
      this.source = p.source;
      this.correlationId = p.correlationId;
      this.exception = p.exception;
      this.innerError = p.innerError;
      this.detail = p.detail;
      return;
    }

    const errors = errorsOrPreset;
    const codeValue = code as ErrorCode;
    const template = resolveTemplate(errors, codeValue);
    const canonicalTemplate = requireTemplate(errors, codeValue);
    const mitigation = resolveMitigation(errors, codeValue);

    const { message, opts } = isFormatted(errors, codeValue)
      ? {
          message: interpolate(
            errors,
            codeValue,
            template,
            canonicalTemplate,
            paramsOrOptions,
          ),
          opts: maybeOptions ?? {},
        }
      : {
          message: template,
          opts: (paramsOrOptions as AppErrorOptions | undefined) ?? {},
        };

    super(message);
    this.name = "AppError";
    this.code = codeValue;
    this.mitigation = mitigation;
    this.source = opts.source;
    this.correlationId = opts.correlationId;
    this.exception = opts.exception;
    this.innerError = opts.innerError;
    this.detail = opts.detail;
  }

  /**
   * Use this in preference to `new AppError(...)` — it carries the same
   * runtime behavior but preserves per-code typing that the constructor
   * cannot (TS1092 forbids generic type parameters on constructors).
   *
   * @req FR:error-handling/error.@factory
   * @req FR:error-handling/error.output
   * @req FR:error-handling/error.input
   * @req FR:error-handling/error.lookup
   */
  static create<C extends ErrorCode>(
    errors: ErrorRegistry,
    code: C,
    ...rest: CreateRest<C>
  ): AppError {
    if (isFormatted(errors, code)) {
      const [params, options] = rest as [
        ErrorParams[FormattedErrorCode],
        AppErrorOptions?,
      ];
      return new AppError(errors, code as FormattedErrorCode, params, options);
    }
    const [options] = rest as [AppErrorOptions?];
    return new AppError(errors, code as SimpleErrorCode, options);
  }
}

/**
 * @req FR:error-handling/external.@class
 * @req FR:error-handling/external.input
 * @req FR:error-handling/external.base
 * @req FR:error-handling/external.output
 * @req FR:error-handling/$external-error
 */
export class ExternalError extends AppError {
  constructor(
    code: string,
    message: string,
    source: string,
    options?: {
      correlationId?: string;
      exception?: unknown;
      innerError?: AppError;
      detail?: string;
    },
  ) {
    super({
      [PRESET]: {
        code,
        message,
        source,
        correlationId: options?.correlationId,
        exception: options?.exception,
        innerError: options?.innerError,
        detail: options?.detail,
      },
    });
    this.name = "ExternalError";
  }
}
