/**
 * Source check for locale-implicit formatting. A shipped surface formats through the i18n
 * formatters. A direct `Intl` construction or `toLocale*` call with no explicit locale
 * resolves against the runtime's locale, not the configured `i18n.region`.
 */

export type LocaleBypassKind = "implicit-intl" | "implicit-to-locale";

export interface LocaleBypass {
  kind: LocaleBypassKind;
  /** 1-based line of the match in the source text. */
  line: number;
}

// An `Intl` construction whose first argument is neither `getRegion()`/`getLanguage()` nor an
// array literal opening with one. Covers `new Intl.X(` and the bare `Intl.NumberFormat(` and
// `Intl.DateTimeFormat(` calls, which also format when called without `new`.
const IMPLICIT_INTL =
  /(?:new\s+Intl\.\w+|Intl\.(?:NumberFormat|DateTimeFormat))\s*\(\s*(?!getRegion\(\)|getLanguage\(\)|\[\s*get(?:Region|Language)\(\))/g;

// A `toLocale*` call whose first argument is not `getRegion()`. `localeCompare` is out of scope.
const IMPLICIT_TO_LOCALE =
  /\.toLocale(?:String|DateString|TimeString)\s*\(\s*(?!getRegion\(\))/g;

const PATTERNS: ReadonlyArray<readonly [LocaleBypassKind, RegExp]> = [
  ["implicit-intl", IMPLICIT_INTL],
  ["implicit-to-locale", IMPLICIT_TO_LOCALE],
];

const KEYWORD_BEFORE_REGEX =
  /\b(?:return|typeof|case|in|of|new|delete|void|do|else|yield|await)$/;

/**
 * Drop comments and blank the body of string, template, and regex literals, so prose about a
 * bypass does not read as one. A single scan handles both, so a comment marker inside a literal
 * is neutral and a literal marker inside a comment is gone. Template `${ ... }` interpolations
 * stay code. Newlines survive, so offsets map back to source lines.
 */
function strip(src: string): string {
  let out = "";
  let i = 0;
  const n = src.length;
  // Brace depth of each open `${` interpolation; empty means not inside one.
  const interp: number[] = [];

  // Blank a template's text run from `from` (past a backtick or a closing `}`), keeping only
  // newlines and the terminator. Returns the next index.
  const templateText = (from: number): number => {
    let j = from;
    while (j < n) {
      const ch = src[j];
      if (ch === "\\") {
        if (src[j + 1] === "\n") out += "\n";
        j += 2;
        continue;
      }
      if (ch === "`") {
        out += "`";
        return j + 1;
      }
      if (ch === "$" && src[j + 1] === "{") {
        out += "${";
        interp.push(0);
        return j + 2;
      }
      if (ch === "\n") out += "\n";
      j++;
    }
    return j;
  };

  // A `/` opens a regex literal, not a division, when the last emitted symbol cannot end an
  // expression. A keyword also ends in a word character but cannot end an expression, so
  // `return /[/*]/` is a regex. Reading it as division would open a phantom block comment.
  const regexStarts = (): boolean => {
    for (let k = out.length - 1; k >= 0; k--) {
      const c = out[k]!;
      if (c === " " || c === "\t" || c === "\n" || c === "\r") continue;
      if (!/[\w)\]$]/.test(c)) return true;
      return KEYWORD_BEFORE_REGEX.test(out.slice(0, k + 1));
    }
    return true;
  };

  while (i < n) {
    const c = src[i]!;
    const next = src[i + 1];

    if (c === "/" && next === "/") {
      i += 2;
      while (i < n && src[i] !== "\n") i++;
      continue;
    }
    if (c === "/" && next === "*") {
      i += 2;
      while (i < n && !(src[i] === "*" && src[i + 1] === "/")) {
        if (src[i] === "\n") out += "\n";
        i++;
      }
      i += 2;
      continue;
    }
    if (c === '"' || c === "'") {
      // A JS string cannot hold a raw newline. A quote with no partner before the line end is
      // JSX prose (`<p>Microsoft's list</p>`). Masking from there would blank the rest of the
      // file and the guard would report green on source it never scanned.
      let j = i + 1;
      while (j < n && src[j] !== c && src[j] !== "\n") {
        if (src[j] === "\\") j++;
        j++;
      }
      if (j < n && src[j] === c) {
        out += c + c;
        i = j + 1;
        continue;
      }
      out += c;
      i++;
      continue;
    }
    if (c === "`") {
      out += "`";
      i = templateText(i + 1);
      continue;
    }
    if (c === "/" && regexStarts()) {
      out += "/";
      i++;
      let inClass = false;
      while (i < n) {
        const rc = src[i];
        if (rc === "\\") {
          i += 2;
          continue;
        }
        // An unterminated regex ends at the line break instead of swallowing the file.
        if (rc === "\n") break;
        if (rc === "[") inClass = true;
        else if (rc === "]") inClass = false;
        else if (rc === "/" && !inClass) {
          out += "/";
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (interp.length > 0) {
      if (c === "{") interp[interp.length - 1]!++;
      else if (c === "}") {
        if (interp[interp.length - 1] === 0) {
          interp.pop();
          out += "}";
          i = templateText(i + 1);
          continue;
        }
        interp[interp.length - 1]!--;
      }
    }
    out += c;
    i++;
  }
  return out;
}

/**
 * Finds locale-implicit formatting in one TypeScript or TSX file.
 *
 * @req FR:i18n/guard.@function
 * @req FR:i18n/guard.input
 * @req FR:i18n/guard.output
 * @req FR:i18n/guard.intl
 * @req FR:i18n/guard.intl.implicit
 * @req FR:i18n/guard.intl.factory
 * @req FR:i18n/guard.to-locale
 * @req FR:i18n/guard.explicit
 * @req FR:i18n/guard.literals
 * @req FR:i18n/guard.literals.marker
 * @req FR:i18n/guard.literals.regex
 * @req FR:i18n/guard.literals.prose
 * @req FR:i18n/guard.literals.template
 * @req FR:i18n/guard.enforced
 * @req FR:i18n/guard.enforced.explicit-locale
 */
export function findLocaleBypasses(source: string): LocaleBypass[] {
  const code = strip(source);
  const found: LocaleBypass[] = [];
  for (const [kind, pattern] of PATTERNS) {
    for (const match of code.matchAll(pattern)) {
      const line = code.slice(0, match.index).split("\n").length;
      found.push({ kind, line });
    }
  }
  return found.sort((a, b) => a.line - b.line);
}
