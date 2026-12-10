/**
 * Canonical `{name}` placeholder grammar for registry message templates.
 * Exported so the runtime interpolator and the generate-time
 * partitioner in `generate-codes.ts` share a single source of truth — if these
 * ever diverge, `FormattedErrorCode` membership at generate time would disagree
 * with the formatted-vs-simple decision at construction time.
 *
 * Source: `<lowerCamelCase>` name between braces, e.g. `{status}`, `{range}`,
 * `{idValue}`. Leading char must be a lowercase letter; subsequent chars are
 * alphanumeric. No nested braces, no spaces.
 *
 * Two flavors:
 *   - `HAS_PLACEHOLDER` — non-global, for stateless `.test()` partition checks.
 *   - `PLACEHOLDER_PATTERN_G` — global, capturing, for `.replace()` /
 *     `.matchAll()` enumeration. Stateful — callers MUST NOT mix it with
 *     `.test()` (which would intermittently mis-partition).
 */

export const HAS_PLACEHOLDER = /\{[a-z][a-zA-Z0-9]*\}/;
export const PLACEHOLDER_PATTERN_G = /\{([a-z][a-zA-Z0-9]*)\}/g;
