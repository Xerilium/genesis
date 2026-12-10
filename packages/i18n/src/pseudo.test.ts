import { describe, it, expect } from "vitest";
import { pseudoPloc, pseudoEmpty } from "./pseudo";

const process = (value: string): string =>
  pseudoPloc.process(value, "", {}, {} as never);

describe("pseudoPloc", () => {
  /** @req FR:i18n/strings.pseudoloc */
  // @req FR:i18n/strings.pseudoloc.ploc
  it("is an i18next post-processor named qps-ploc", () => {
    expect(pseudoPloc.type).toBe("postProcessor");
    expect(pseudoPloc.name).toBe("qps-ploc");
  });

  /** @req FR:i18n/strings.pseudoloc.accent */
  it("maps every ASCII letter to a diacritic-bearing Latin equivalent", () => {
    const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
    const out = process(alphabet);
    // No source letter survives — a hardcoded string is spotted by its plain ASCII.
    for (const letter of alphabet) expect(out).not.toContain(letter);

    for (const letter of alphabet) {
      const mapped = process(letter).slice(1, 2); // strip the leading `[` delimiter
      // A single code unit, so no substitute silently doubles the rendered glyph count.
      expect(mapped).toHaveLength(1);
      // Readable: NFD-decomposing the accented glyph recovers the source letter, so an English
      // reader still reads the string. Unicode has no precomposed q-with-diacritic, so `q`/`Q`
      // use the visually-equivalent hook-tail letters instead.
      if (letter === "q") expect(mapped).toBe("ʠ");
      else if (letter === "Q") expect(mapped).toBe("Ɋ");
      else expect(mapped.normalize("NFD")[0]).toBe(letter);
    }
  });

  /** @req FR:i18n/strings.pseudoloc.accent */
  it("maps every ASCII digit to its circled form", () => {
    // U+2460..U+2468 are ①-⑨; U+24EA is ⓪.
    expect(process("0").slice(1, 2)).toBe("⓪");
    for (let d = 1; d <= 9; d++) {
      expect(process(String(d)).slice(1, 2)).toBe(
        String.fromCharCode(0x2460 + d - 1),
      );
    }
  });

  /** @req FR:i18n/strings.pseudoloc.delimit */
  it("wraps every string in [ ] delimiters so truncation and concatenation are visible", () => {
    const out = process("Sign in");
    expect(out.startsWith("[")).toBe(true);
    expect(out.endsWith("]")).toBe(true);
    // Concatenating two pseudo-localized strings shows an embedded `][` pair.
    expect(process("Sign") + process("in")).toContain("][");
  });

  /** @req FR:i18n/strings.pseudoloc.expand */
  it("expands every string to at least 140% of its source length to reveal layout breakage", () => {
    for (const source of ["Sign in", "A", "Account settings and preferences"]) {
      expect(process(source).length).toBeGreaterThanOrEqual(
        Math.ceil(source.length * 1.4),
      );
    }
  });

  /** @req FR:i18n/strings.pseudoloc.expand */
  it("pads with non-Latin-script characters so clipping and font-handling issues surface", () => {
    // A one-character source pads with a single glyph, so it catches a padding alphabet that begins
    // with a Latin character; a longer source would mask that by reaching a later non-Latin entry.
    for (const source of ["A", "Sign in"]) {
      // The padding run sits before the closing delimiter and is drawn from Greek/Cyrillic.
      expect(/[Ͱ-ϿЀ-ӿ]/.test(process(source))).toBe(true);
    }
  });

  /** @req FR:i18n/strings.pseudoloc.expand */
  it("produces deterministic output so the transform is testable", () => {
    expect(process("Sign in")).toBe(process("Sign in"));
  });

  /** @req FR:i18n/strings.pseudoloc.placeholders */
  it("passes {{name}} interpolation placeholders through unaltered", () => {
    const out = process("Welcome to {{product}}, {{name}}");
    expect(out).toContain("{{product}}");
    expect(out).toContain("{{name}}");
    // Text outside the placeholders is still pseudo-localized.
    expect(out).not.toContain("Welcome");
  });

  /** @req FR:i18n/strings.pseudoloc.placeholders */
  it("passes single-brace {name} placeholders through unaltered for error templates", () => {
    const out = process("Failed (HTTP {status}).");
    expect(out).toContain("{status}");
    expect(out).not.toContain("Failed");
  });

  /** @req FR:i18n/strings.pseudoloc.expand */
  // @req FR:i18n/strings.pseudoloc.expand.length
  it("excludes placeholder text from the expansion budget so padding tracks translatable copy", () => {
    // A string that is mostly placeholder still gets padding proportional to its prose.
    const out = process("{{a}}{{b}}");
    expect(out).toBe("[{{a}}{{b}}]");
  });

  // `<Trans>` parses its component tags out of the string i18next RETURNS, so they are
  // post-processed here. Mapping the tag NAME (`<mail>` → `<ḿáíĺ>`) breaks that match and
  // `<Trans>` renders the raw markup as literal text. The markers must survive verbatim; the
  // copy around and inside them must not.
  /** @req FR:i18n/strings.pseudoloc.markup */
  it("preserves <Trans> component tag names so tag matching still resolves", () => {
    const out = process("Reach us at <mail>support@example.com</mail>.");
    expect(out).toContain("<mail>");
    expect(out).toContain("</mail>");
    // The copy around and inside the tag is still pseudo-localized.
    expect(out).not.toContain("Reach us at");
  });

  /** @req FR:i18n/strings.pseudoloc.markup */
  it("preserves self-closing and indexed <Trans> tags", () => {
    const out = process("See <0/> and <link/>.");
    expect(out).toContain("<0/>");
    expect(out).toContain("<link/>");
  });

  /** @req FR:i18n/strings.pseudoloc */
  it("leaves characters without a mapping unchanged", () => {
    const out = process("50% + 2");
    expect(out).toContain("%");
    expect(out).toContain("+");
  });

  /** @req FR:i18n/strings.pseudoloc */
  it("returns the delimiters alone for an empty string", () => {
    expect(process("")).toBe("[]");
  });
});

describe("pseudoEmpty", () => {
  /** @req FR:i18n/strings.pseudoloc */
  // @req FR:i18n/strings.pseudoloc.empty
  it("is an i18next post-processor named qps-empty", () => {
    expect(pseudoEmpty.type).toBe("postProcessor");
    expect(pseudoEmpty.name).toBe("qps-empty");
  });

  /** @req FR:i18n/strings.pseudoloc */
  // @req FR:i18n/strings.pseudoloc.empty
  it("replaces every value with an empty string", () => {
    expect(pseudoEmpty.process("Sign in", "App.signIn", {}, {} as never)).toBe(
      "",
    );
    expect(pseudoEmpty.process("anything", "", {}, {} as never)).toBe("");
  });
});
