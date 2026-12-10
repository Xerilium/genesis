import type { LogRecord } from "./types.js";

/**
 * A consumer-owned redaction rule. `pattern` MUST carry the global flag;
 * `replacement` follows `String.prototype.replace` syntax, so `$1` keeps a
 * consumed boundary character.
 *
 * @req FR:logging/logger.redact.register
 */
export interface RedactionRule {
  /** Stable name, unique across registered rules. */
  name: string;
  pattern: RegExp;
  replacement: string;
}

const registeredRules: RedactionRule[] = [];

/**
 * Adds a rule that every later `redact()` call
 * applies. Use it for identifiers with a stable, domain-specific shape (for
 * example a service host suffix). Keep patterns linear-time: they run over
 * every string of every record.
 *
 * @req FR:logging/logger.redact.register
 * @req FR:logging/logger.redact.register.global
 * @req FR:logging/logger.redact.register.unique
 */
export function registerRedactionRule(rule: RedactionRule): void {
  if (!rule.pattern.global) {
    throw new TypeError(
      `Redaction rule "${rule.name}" needs a global (g) pattern.`,
    );
  }
  if (registeredRules.some((r) => r.name === rule.name)) {
    throw new TypeError(`Redaction rule "${rule.name}" is already registered.`);
  }
  registeredRules.push(rule);
}

/** Test-only: remove every registered rule. */
export function _resetRedactionRulesForTests(): void {
  registeredRules.length = 0;
}

// @req FR:logging/logger.redact.rules.guid
const GUID_RE =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

// Begins with a consuming alternation rather than a lookbehind, because Safari
// 16.0–16.3 lacks lookbehind, and for a cost reason: a local part has no fixed prefix at all, so on a long run
// with no `@` this consumed the whole run at every offset — the dominant cost of
// `redactString` on such a string (~0.7 s for 32 KB without the guard). Blocking a start INSIDE a local-part run costs no match: an
// attempt at offset i already backtracks through every shorter local part, so if
// i fails, i+1 over the same run cannot succeed — for a FRESH scan.
//
// That argument does not extend to a scan RESUMED after a match: a global regex
// continues at the end of the previous match, and when the character there is
// itself a valid local-part character (`.`, `-`, `_`, `+`, `%`), no boundary
// exists at that position, so the resumed scan cannot start there OR anywhere
// later in the same run. A single `.replace(EMAIL_RE, ...)` pass therefore
// cannot recover: the engine, unable to start at that character, keeps
// advancing until it reaches the NEXT `@` — which belongs to a DIFFERENT
// address further down the run — and matches from there, greedily absorbing
// everything between (the skipped address's local part becomes part of the
// wrongly-matched one's domain). Re-running the SAME whole-string pass changes
// nothing: the malformed match is stable, so a naive "repeat until the string
// stops changing" loop exits after one address, leaving every one after the
// second untouched in place — closes a run of two (the second match starts
// fresh against a literal `{email}` token's own boundary character, not the
// skipped local part) but not three or more. `redactEmails` below instead
// finds and replaces ONE match at a time, each time re-anchoring the search to
// the START of what is left after the previous match — `^` in `EMAIL_RE` binds
// to that fresh start, not the resumed offset within the original string — so
// every address in the run gets its own attempt at a boundary regardless of
// how many precede it.
// @req FR:logging/logger.redact.rules.email
const EMAIL_RE =
  /(^|[^A-Za-z0-9._%+-])([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/;

// @req FR:logging/logger.redact.rules.email
function redactEmails(input: string): string {
  let out = "";
  let rest = input;
  for (;;) {
    const m = rest.match(EMAIL_RE);
    if (!m || m.index === undefined) return out + rest;
    out += rest.slice(0, m.index) + m[1] + "{email}";
    rest = rest.slice(m.index + m[0].length);
  }
}

// @req FR:logging/logger.redact.rules.bearer
const BEARER_RE = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;

// @req FR:logging/logger.redact.rules.jwt
const JWT_RE = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;

// `code` and `source` need no preservation: registry codes (PascalCase) and
// error sources (component names) don't match any rule.
// @req FR:logging/logger.redact.preserve
// @req FR:logging/logger.redact.preserve.only
const PRESERVED_KEYS = new Set(["correlationId"]);

// @req FR:logging/logger.redact.rules
function redactString(input: string): string {
  // Email runs FIRST, so an address whose domain matches a registered rule
  // collapses to {email} in one piece. Registered rules run next, before GUID,
  // so a GUID inside a registered identifier cannot break its match. Bearer
  // must precede JWT, or a Bearer value leaks a {jwt} fragment.
  let out = redactEmails(input);
  // @req FR:logging/logger.redact.rules.registered
  for (const rule of registeredRules) {
    out = out.replace(rule.pattern, rule.replacement);
  }
  return out
    .replace(BEARER_RE, "{bearer}")
    .replace(JWT_RE, "{jwt}")
    .replace(GUID_RE, "{guid}");
}

// @req FR:logging/logger.redact.preserve
function redactValue(value: unknown, parentKey: string | null): unknown {
  if (typeof value === "string") {
    return parentKey !== null && PRESERVED_KEYS.has(parentKey)
      ? value
      : redactString(value);
  }
  if (Array.isArray(value)) {
    return value.map((item) => redactValue(item, null));
  }
  if (value !== null && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      out[k] = redactValue(v, k);
    }
    return out;
  }
  return value;
}

/**
 * Returns a deep copy; the input is not mutated, so an `unredacted` provider
 * in the same dispatch still receives the original.
 *
 * @req FR:logging/logger.redact
 * @req FR:logging/logger.redact.error-chain
 * @req FR:logging/logger.redact.linear
 */
export function redact(record: LogRecord): LogRecord {
  const out: LogRecord = {
    source: record.source,
    action: record.action,
    actionModifier: record.actionModifier,
    sessionId: record.sessionId,
    userId: record.userId,
    timestamp: record.timestamp,
    duration: record.duration,
  };
  if (record.data !== undefined) {
    out.data = redactValue(record.data, null) as Record<string, unknown>;
  }
  return out;
}
