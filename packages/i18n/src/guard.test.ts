import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { findLocaleBypasses, type LocaleBypassKind } from "./guard";

const kinds = (source: string): LocaleBypassKind[] =>
  findLocaleBypasses(source).map((b) => b.kind);
const flagged = (source: string): boolean => kinds(source).length > 0;

describe("findLocaleBypasses interface", () => {
  // @req FR:i18n/guard.@function
  // @req FR:i18n/guard.input
  it("takes source text and returns a list of findings", () => {
    expect(findLocaleBypasses("const a = 1;")).toEqual([]);
  });

  // @req FR:i18n/guard.output
  it("reports the kind and the 1-based line of each finding", () => {
    const source = [
      "const a = 1;",
      "const b = new Intl.NumberFormat();",
      "const c = d.toLocaleString();",
    ];
    expect(findLocaleBypasses(source.join("\n"))).toEqual([
      { kind: "implicit-intl", line: 2 },
      { kind: "implicit-to-locale", line: 3 },
    ]);
  });

  // @req FR:i18n/guard.output
  it("keeps line numbers true after a line continuation in a template", () => {
    const source = "const t = `a\\\nb`;\nconst x = d.toLocaleString();";
    expect(findLocaleBypasses(source)).toEqual([
      { kind: "implicit-to-locale", line: 3 },
    ]);
  });

  // @req FR:i18n/guard.output
  it("keeps line numbers true after multi-line comments and templates", () => {
    const source = [
      "/* one",
      "two */",
      "const t = `a",
      "b`;",
      "const x = d.toLocaleString();",
    ].join("\n");
    expect(findLocaleBypasses(source)).toEqual([
      { kind: "implicit-to-locale", line: 5 },
    ]);
  });
});

describe("Intl construction", () => {
  // @req FR:i18n/guard.intl
  // @req FR:i18n/guard.intl.implicit
  it("reports an omitted, undefined, or hardcoded locale", () => {
    expect(
      flagged('new Intl.NumberFormat(undefined, { style: "percent" })'),
    ).toBe(true);
    expect(flagged("new Intl.Collator(undefined, { numeric: true })")).toBe(
      true,
    );
    expect(flagged("new Intl.DateTimeFormat('en-US', {})")).toBe(true);
    expect(flagged("new Intl.DateTimeFormat()")).toBe(true);
  });

  // @req FR:i18n/guard.intl.factory
  it("reports a factory call made without new", () => {
    expect(flagged("Intl.NumberFormat(undefined).format(n)")).toBe(true);
    expect(flagged("Intl.DateTimeFormat()")).toBe(true);
  });

  // @req FR:i18n/guard.explicit
  it("accepts an explicit region or language, alone or first in an array", () => {
    expect(flagged("new Intl.NumberFormat(getRegion(), {})")).toBe(false);
    expect(
      flagged('new Intl.DisplayNames([getLanguage()], { type: "currency" })'),
    ).toBe(false);
    expect(flagged("new Intl.Collator([ getRegion() ])")).toBe(false);
    expect(flagged("Intl.NumberFormat(getRegion()).format(n)")).toBe(false);
  });
});

describe("toLocale calls", () => {
  // @req FR:i18n/guard.to-locale
  it("reports a call whose first argument is not getRegion()", () => {
    expect(flagged("value.toLocaleString()")).toBe(true);
    expect(flagged("d.toLocaleDateString('en-US', {})")).toBe(true);
    expect(flagged("d.toLocaleTimeString(undefined)")).toBe(true);
  });

  // @req FR:i18n/guard.explicit
  it("accepts a call that passes getRegion()", () => {
    expect(flagged("d.toLocaleTimeString(getRegion())")).toBe(false);
  });
});

describe("literals and comments", () => {
  // @req FR:i18n/guard.literals
  it("ignores a bypass named in a comment or a string", () => {
    expect(flagged("// d.toLocaleString()\nconst a = 1;")).toBe(false);
    expect(flagged("/* new Intl.NumberFormat() */")).toBe(false);
    expect(flagged("const doc = 'call d.toLocaleString() here';")).toBe(false);
    expect(flagged('const doc = "call d.toLocaleString() here";')).toBe(false);
    expect(flagged("const doc = 'it\\'s d.toLocaleString()';")).toBe(false);
    expect(flagged("const doc = `call d.toLocaleString() here`;")).toBe(false);
    expect(flagged("const doc = `a \\` d.toLocaleString()`;")).toBe(false);
    expect(flagged("const re = /d.toLocaleString()/;")).toBe(false);
  });

  // @req FR:i18n/guard.literals.marker
  it("keeps code visible after a comment marker inside a literal", () => {
    expect(flagged("const u = 'http://x'; d.toLocaleString();")).toBe(true);
    expect(
      flagged("const a = 'p/*q'; d.toLocaleString(); const b = '*/';"),
    ).toBe(true);
    expect(
      flagged("const re = /[/*]/; d.toLocaleString(); const s = '*/';"),
    ).toBe(true);
    expect(flagged("const re = /a\\/b/; d.toLocaleString();")).toBe(true);
  });

  // @req FR:i18n/guard.literals.regex
  it("reads a slash after a keyword as a regular expression", () => {
    expect(
      flagged("function f(s){ return /[/*]/.test(s); } d.toLocaleString();"),
    ).toBe(true);
    expect(
      flagged("const half = total / 2; d.toLocaleString(); const q = 4 / 2;"),
    ).toBe(true);
    expect(flagged("const x = (a) / b; d.toLocaleString();")).toBe(true);
    expect(flagged("const x = a[0] / b; d.toLocaleString();")).toBe(true);
  });

  // @req FR:i18n/guard.literals.regex
  it("ends an unterminated regular expression at the line break", () => {
    expect(flagged("const re = /abc\nd.toLocaleString();")).toBe(true);
  });

  // @req FR:i18n/guard.literals.regex
  it("reads a slash at the start of the source as a regular expression", () => {
    expect(flagged("/d.toLocaleString()/.test(s);")).toBe(false);
  });

  // @req FR:i18n/guard.literals.prose
  it("treats an unterminated quote as prose, not a string", () => {
    const source =
      "const P = () => <p>Microsoft's list</p>;\nconst x = d.toLocaleString();";
    expect(flagged(source)).toBe(true);
  });

  // @req FR:i18n/guard.literals.template
  it("scans template interpolations as code", () => {
    expect(
      flagged("const s = `${new Intl.NumberFormat(getRegion()).format(n)}`;"),
    ).toBe(false);
    expect(
      flagged("const s = `${new Intl.NumberFormat(undefined).format(n)}`;"),
    ).toBe(true);
    expect(flagged("const s = `a ${ {x: 1}.x } d.toLocaleString()`;")).toBe(
      false,
    );
    expect(
      flagged("const s = `a ${ fn({x: 1}) } b ${ d.toLocaleString() }`;"),
    ).toBe(true);
    expect(flagged("const s = `unterminated d.toLocaleString()")).toBe(false);
  });
});

describe("shipped source", () => {
  function sources(dir: string): string[] {
    return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) return sources(full);
      return /\.ts$/.test(entry.name) && !/\.test\.ts$/.test(entry.name)
        ? [full]
        : [];
    });
  }

  // @req FR:i18n/guard.enforced
  // @req FR:i18n/guard.enforced.explicit-locale
  it("has no locale-implicit formatting outside the formatters", () => {
    // `format.ts` owns the `Intl` calls every other surface routes through.
    const offenders = sources(__dirname)
      .filter((file) => !/[\\/](test[\\/]|format\.ts$)/.test(file))
      .filter((file) => flagged(readFileSync(file, "utf8")));
    expect(offenders).toEqual([]);
  });
});
