import type { PostProcessorModule } from "i18next";

// Pseudotranslation, per Microsoft's globalization guidance:
// https://learn.microsoft.com/globalization/methodology/pseudolocalization
//
// cspell:ignore αäáàāāǎǎăăåå ΛΞΦЖЙЩЮ
//
// Deviation from the standard: Microsoft picks each accent at random (`a` → one of `αäáàāāǎǎăăåå`).
// A fixed per-letter accent is used instead so the output is deterministic and therefore assertable
// in tests; every other property of the transform is unaffected.

// Each substitute is a single precomposed code point that NFD-decomposes back to its source letter,
// so the string stays readable and no bare ASCII letter survives the transform (a surviving ASCII
// letter would make a hardcoded string indistinguishable from a pseudo-localized one).
// `q`/`Q` are the exception: Unicode has no precomposed q-with-diacritic, so the visually-equivalent
// hook-tail letters (U+02A0, U+024A) stand in — still readable as q, still not ASCII `q`.
// @req FR:i18n/strings.pseudoloc.accent
const ACCENTS: Record<string, string> = {
  a: "á",
  b: "ḃ",
  c: "ç",
  d: "ḋ",
  e: "é",
  f: "ḟ",
  g: "ğ",
  h: "ĥ",
  i: "í",
  j: "ĵ",
  k: "ķ",
  l: "ĺ",
  m: "ḿ",
  n: "ñ",
  o: "ó",
  p: "ṗ",
  q: "ʠ",
  r: "ŕ",
  s: "š",
  t: "ţ",
  u: "ú",
  v: "ṽ",
  w: "ŵ",
  x: "ẋ",
  y: "ý",
  z: "ž",
  A: "Á",
  B: "Ḃ",
  C: "Ç",
  D: "Ḋ",
  E: "É",
  F: "Ḟ",
  G: "Ğ",
  H: "Ĥ",
  I: "Í",
  J: "Ĵ",
  K: "Ķ",
  L: "Ĺ",
  M: "Ḿ",
  N: "Ñ",
  O: "Ó",
  P: "Ṗ",
  Q: "Ɋ",
  R: "Ŕ",
  S: "Š",
  T: "Ţ",
  U: "Ú",
  V: "Ṽ",
  W: "Ŵ",
  X: "Ẋ",
  Y: "Ý",
  Z: "Ž",
};

// U+24EA (⓪) then U+2460..U+2468 (①-⑨).
// @req FR:i18n/strings.pseudoloc.accent
const CIRCLED_DIGITS = "⓪①②③④⑤⑥⑦⑧⑨";

// Greek and Cyrillic padding — non-Latin scripts surface font-handling and clipping bugs that
// Latin padding would not. Every code point is Greek or Cyrillic (no Latin, no symbols) so even a
// one-character source, whose padding is a single glyph, still exercises a non-Latin script. Cycled
// deterministically so the padded run is stable across runs.
// @req FR:i18n/strings.pseudoloc.expand
const PAD_ALPHABET = "ΛΞΦЖЙЩЮ";

// Microsoft's heuristic for an English source: real translation grows the string ~40%.
const EXPANSION_RATIO = 0.4;

// @req FR:i18n/strings.pseudoloc.delimit
const OPEN = "[";
const CLOSE = "]";

// Markers copied through verbatim and excluded from the expansion budget, so padding scales with
// the translatable prose rather than with the marker syntax. The copy AROUND and INSIDE a marker
// pair still maps; only the markers themselves are held out. Two kinds:
//   `{{name}}` / `{name}` — i18next interpolation placeholders (catalog strings / error-registry
//     templates). Post-processors run BEFORE interpolation, so accenting the characters inside a
//     placeholder would destroy the value: interpolated values would never resolve and
//     do-not-translate brand terms (carried as `{{product}}`) would be garbled.
//   `<tag>` `</tag>` `<tag/>` `<0/>` — `<Trans>` component-tag markers. `<Trans>` parses these out
//     of the string i18next RETURNS, so they are post-processed here. Mapping the tag NAME
//     (`<mail>` → `<ḿáíĺ>`) breaks the component match and `<Trans>` renders the raw markup as
//     literal text — which reads as an unlocalized string and makes pseudo-localization unusable on
//     every `<Trans>` surface.
// @req FR:i18n/strings.pseudoloc.placeholders
// @req FR:i18n/strings.pseudoloc.markup
const VERBATIM = /\{\{[^{}]+\}\}|\{[^{}]+\}|<\/?[A-Za-z0-9_-]+\s*\/?>/g;

// Accent one run of translatable text; characters with no mapping (punctuation, symbols,
// already-localized glyphs) pass through unchanged.
// @req FR:i18n/strings.pseudoloc.accent
function accent(text: string): string {
  let out = "";
  for (const char of text) {
    if (ACCENTS[char]) {
      out += ACCENTS[char];
    } else if (char >= "0" && char <= "9") {
      out += CIRCLED_DIGITS[Number(char)];
    } else {
      out += char;
    }
  }
  return out;
}

// @req FR:i18n/strings.pseudoloc.expand
// @req FR:i18n/strings.pseudoloc.expand.length
function pad(translatableLength: number): string {
  const needed = Math.ceil(translatableLength * EXPANSION_RATIO);
  if (needed <= 0) return "";
  let out = " ";
  for (let i = 0; i < needed; i++) out += PAD_ALPHABET[i % PAD_ALPHABET.length];
  return out;
}

// @req FR:i18n/strings.pseudoloc — qps-ploc: Microsoft-standard pseudotranslation for unlocalized-string detection
// @req FR:i18n/strings.pseudoloc.ploc
export const pseudoPloc: PostProcessorModule = {
  type: "postProcessor",
  name: "qps-ploc",
  process(value: string): string {
    let translated = "";
    let translatableLength = 0;
    let cursor = 0;

    // Walk the verbatim markers, accenting the prose between them and copying each marker verbatim.
    // `matchAll` clones the regex and does not mutate VERBATIM.lastIndex, so no reset is needed
    // between calls.
    for (const match of value.matchAll(VERBATIM)) {
      const prose = value.slice(cursor, match.index);
      translated += accent(prose) + match[0];
      translatableLength += prose.length;
      cursor = match.index + match[0].length;
    }
    const tail = value.slice(cursor);
    translated += accent(tail);
    translatableLength += tail.length;

    // The padding run lands inside the delimiters: a truncated string loses `]` before it loses
    // the source text, so the missing delimiter is the truncation signal.
    return OPEN + translated + pad(translatableLength) + CLOSE;
  },
};

// @req FR:i18n/strings.pseudoloc — qps-empty: blanks every string so any visible text is unlocalized
// @req FR:i18n/strings.pseudoloc.empty
export const pseudoEmpty: PostProcessorModule = {
  type: "postProcessor",
  name: "qps-empty",
  process(): string {
    return "";
  },
};
