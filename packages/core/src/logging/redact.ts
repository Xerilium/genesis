import type { LogRecord } from "./types.js";

// @req FR:logging/redact.rules.guid
const GUID_RE =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi;

// The leading `(^|[^A-Za-z0-9._%+-])` is a cost control, not a rule. A local part
// has no fixed prefix, so on a long run with no `@` an unguarded pattern consumed
// the whole run at every offset: quadratic, and it runs over every string of every
// log record. Blocking a start INSIDE a local-part run costs no match: an attempt at
// offset i already backtracks through every shorter local part, so if i fails, i+1
// over the same run cannot succeed, for a FRESH scan.
//
// The guard is a CONSUMING alternation (`^` or one non-local-part character), not a
// lookbehind assertion (`(?<!...)`), because lookbehind only reached Safari in 16.4
// and older browsers must still parse the pattern. The boundary character it
// consumes is NOT part of the replaced text, so the replacement lands exactly on the
// address and never eats the character before it.
//
// That argument does not extend to a scan RESUMED after a match: a global regex
// continues at the end of the previous match, and when the character there is itself
// a valid local-part character (`.`, `-`, `_`, `+`, `%`), no boundary exists at that
// position, so the resumed scan cannot start there OR anywhere later in the same run.
// A single `.replace(EMAIL_RE, ...)` pass therefore cannot recover: the engine keeps
// advancing until it reaches the NEXT `@`, which belongs to a DIFFERENT address
// further down the run, and matches from there, greedily absorbing everything between
// (the skipped address's local part becomes part of the wrongly matched domain).
// Re-running the same whole-string pass changes nothing: the malformed match is
// stable, so a "repeat until the string stops changing" loop exits after one address,
// leaving every one after the second untouched. `redactEmails` below instead finds
// and replaces ONE match at a time, each time re-anchoring the search to the START of
// what is left after the previous match. `^` in `EMAIL_RE` binds to that fresh start,
// so every address in the run gets its own attempt at a boundary however many precede it.
// @req FR:logging/redact.rules.email
// @req FR:logging/redact.linear
const EMAIL_RE =
  /(^|[^A-Za-z0-9._%+-])([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/;

// @req FR:logging/redact.rules.email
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

// @req FR:logging/redact.rules.bearer
const BEARER_RE = /Bearer\s+[A-Za-z0-9._~+/=-]+/gi;

// @req FR:logging/redact.rules.jwt
const JWT_RE = /eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;

// `code` and `source` need no preservation: registry codes (PascalCase) and
// error sources (component names) don't match any rule.
// @req FR:logging/redact.preserve
const PRESERVED_KEYS: readonly string[] = ["correlationId"];

// @req FR:logging/redact.rules
function redactString(input: string): string {
  // Order matters. Email runs first so a whole address collapses in one piece.
  // Bearer must precede jwt, or a `{jwt}` fragment leaks from a Bearer value.
  return redactEmails(input)
    .replace(BEARER_RE, "{bearer}")
    .replace(JWT_RE, "{jwt}")
    .replace(GUID_RE, "{guid}");
}

function containsRedactable(
  value: unknown,
  ancestors = new Set<object>(),
): boolean {
  if (typeof value === "string") return redactString(value) !== value;
  if (value === null || typeof value !== "object" || ancestors.has(value))
    return false;
  ancestors.add(value);
  const items = Array.isArray(value)
    ? value
    : Object.values(value as Record<string, unknown>);
  const found = items.some((item) => containsRedactable(item, ancestors));
  ancestors.delete(value);
  return found;
}

const CIRCULAR = "{circular}";

// @req FR:logging/redact.preserve
// @req FR:logging/redact.circular
function redactValue(
  value: unknown,
  parentKey: string | null,
  ancestors: Set<object> = new Set(),
): unknown {
  if (typeof value === "string") {
    return parentKey !== null && PRESERVED_KEYS.includes(parentKey)
      ? value
      : redactString(value);
  }
  if (value === null || typeof value !== "object") return value;
  // A value that contains itself would recurse until the stack overflows, and the throw would
  // escape from the logger call into whatever code was reporting a problem.
  if (ancestors.has(value)) return CIRCULAR;
  ancestors.add(value);
  let out: unknown;
  if (Array.isArray(value)) {
    out = value.map((item) => redactValue(item, null, ancestors));
  } else {
    const copy: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      copy[k] = redactValue(v, k, ancestors);
    }
    out = copy;
  }
  ancestors.delete(value);
  return out;
}

/** Scrubs identifiers and secrets from log records. Holds no state. */
export class Redact {
  /**
   * Returns a deep copy; the input is not mutated, so an `unredacted` provider
   * in the same dispatch still receives the original.
   *
   * @req FR:logging/redact.@api
   * @req FR:logging/redact.record
   * @req FR:logging/redact.copy
   */
  static record(record: LogRecord): LogRecord {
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

  /**
   * Shares the redaction ruleset, so it is intentionally **at least as strict**
   * as `record()`: it inspects values without key context, so a value under a
   * preserved key name (such as a `correlationId` GUID that `record()` keeps)
   * still counts as redactable here. The guard errs toward flagging, never
   * toward missing something `record()` would remove.
   *
   * @req FR:logging/redact.contains
   */
  static containsRedactable(value: unknown): boolean {
    return containsRedactable(value);
  }
}
