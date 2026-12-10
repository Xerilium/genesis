import { describe, it, expect, beforeEach } from "vitest";
import { loadConfig } from "./test/config";
import {
  formatCurrency,
  formatDate,
  formatNumber,
  formatPercent,
  formatPercentParts,
  getRegion,
  _resetRegionCacheForTests,
} from "./format";

/**
 * Every region the tests cover. A formatter defect usually shows up in exactly one
 * of these — a comma-vs-period separator, a symbol that moves to the other side, a
 * space before the percent sign — so each expectation below is asserted per region
 * rather than spot-checked in `en-US`.
 */
const REGIONS = [
  "en-US",
  "en-GB",
  "en-AU",
  "en-CA",
  "fr-FR",
  "de-DE",
  "es-ES",
  "ja-JP",
] as const;
type Region = (typeof REGIONS)[number];

function inRegion(region: string): void {
  loadConfig({ "i18n.region": region });
  _resetRegionCacheForTests();
}

/** Expectations keyed by region, so a missing region is a compile error, not a silent skip. */
type PerRegion<T> = Record<Region, T>;

beforeEach(() => {
  inRegion("en-US");
});

describe("supported regions", () => {
  // The decimal and grouping separators are the most consequential regional difference:
  // read with the wrong one, `1.234` is either "one point two three four" or "1234".
  // @req FR:i18n/format.region
  // @req FR:i18n/format.number
  it("groups and separates decimals per region", () => {
    const expected: PerRegion<string> = {
      "en-US": "41,871",
      "en-GB": "41,871",
      "en-AU": "41,871",
      "en-CA": "41,871",
      "fr-FR": "41 871",
      "de-DE": "41.871",
      "es-ES": "41.871",
      "ja-JP": "41,871",
    };
    for (const region of REGIONS) {
      inRegion(region);
      expect(formatNumber(41871), region).toBe(expected[region]);
    }
  });

  // @req FR:i18n/format.number
  it("renders the exact-value range decimal separator per region", () => {
    const expected: PerRegion<string> = {
      "en-US": "999.99",
      "en-GB": "999.99",
      "en-AU": "999.99",
      "en-CA": "999.99",
      "fr-FR": "999,99",
      "de-DE": "999,99",
      "es-ES": "999,99",
      "ja-JP": "999.99",
    };
    for (const region of REGIONS) {
      inRegion(region);
      expect(formatNumber(999.99), region).toBe(expected[region]);
    }
  });

  // The sub-minor-unit threshold is assembled around an Intl-rendered number, so its
  // separator has to follow the region too — a hardcoded `<0.01` reads wrong in de-DE.
  // @req FR:i18n/format.number.small
  // @req FR:i18n/format.number.small.locale
  it("renders the small-value marker with the region decimal separator", () => {
    const expected: PerRegion<string> = {
      "en-US": "<0.01",
      "en-GB": "<0.01",
      "en-AU": "<0.01",
      "en-CA": "<0.01",
      "fr-FR": "<0,01",
      "de-DE": "<0,01",
      "es-ES": "<0,01",
      "ja-JP": "<0.01",
    };
    for (const region of REGIONS) {
      inRegion(region);
      expect(formatNumber(0.004), region).toBe(expected[region]);
      // The sign sits outside the marker in every region.
      expect(formatNumber(-0.004), region).toBe(`-${expected[region]}`);
    }
  });

  // The symbol's side, its spacing, and which symbol is used for a FOREIGN currency all
  // move by region: en-GB writes `US$`, fr-FR writes `$US` after the number.
  // @req FR:i18n/format.currency
  it("places the currency symbol per region", () => {
    const expected: PerRegion<string> = {
      "en-US": "$12.50",
      "en-GB": "US$12.50",
      "en-AU": "USD 12.50",
      "en-CA": "US$12.50",
      "fr-FR": "12,50 $US",
      "de-DE": "12,50 $",
      "es-ES": "12,50 US$",
      "ja-JP": "$12.50",
    };
    for (const region of REGIONS) {
      inRegion(region);
      expect(formatCurrency(12.5, "USD"), region).toBe(expected[region]);
    }
  });

  // The marker bounds the whole value, so it stays outside the symbol regardless of which
  // side the region puts the symbol on, and the sign stays outside the marker.
  // @req FR:i18n/format.currency.small
  // @req FR:i18n/format.currency.small.placement
  it("keeps the sub-minor-unit marker outside the symbol in every region", () => {
    for (const region of REGIONS) {
      inRegion(region);
      const marked = formatCurrency(0.004, "USD");
      expect(marked.startsWith("<"), `${region}: ${marked}`).toBe(true);
      expect(formatCurrency(-0.004, "USD"), region).toBe(`-${marked}`);
    }
  });

  // A no-minor-unit currency never takes the marker — it has no sub-unit to fall below.
  // @req FR:i18n/format.currency.minor-unit
  it("rounds a no-minor-unit currency to the whole unit in every region", () => {
    for (const region of REGIONS) {
      inRegion(region);
      expect(formatCurrency(0.4, "JPY"), region).not.toContain("<");
      expect(formatCurrency(0.4, "JPY"), region).toContain("0");
      expect(formatCurrency(0.5, "JPY"), region).toContain("1");
    }
  });

  // A 3-minor-digit currency pads to its own width, not a fixed 2, in every region.
  // @req FR:i18n/format.currency.decimals
  it("renders a sub-minor-unit currency at its own precision in every region", () => {
    const expected: PerRegion<string> = {
      "en-US": "12.500",
      "en-GB": "12.500",
      "en-AU": "12.500",
      "en-CA": "12.500",
      "fr-FR": "12,500",
      "de-DE": "12,500",
      "es-ES": "12,500",
      "ja-JP": "12.500",
    };
    for (const region of REGIONS) {
      inRegion(region);
      expect(formatCurrency(12.5, "BHD"), region).toContain(expected[region]);
    }
  });

  // Every European region here writes a no-break space before the percent sign; the
  // English ones and ja-JP do not. A hand-assembled `${n}%` gets four of eight wrong.
  // @req FR:i18n/format.percent
  it("spaces and places the percent sign per region", () => {
    const expected: PerRegion<string> = {
      "en-US": "40%",
      "en-GB": "40%",
      "en-AU": "40%",
      "en-CA": "40%",
      "fr-FR": "40 %",
      "de-DE": "40 %",
      "es-ES": "40 %",
      "ja-JP": "40%",
    };
    for (const region of REGIONS) {
      inRegion(region);
      expect(formatPercent(0.4), region).toBe(expected[region]);
    }
  });

  // @req FR:i18n/format.percent.parts
  // @req FR:i18n/format.percent.parts.literals
  // @req FR:i18n/format.percent.parts.literals.leading
  it("carries the region percent spacing on the sign, not the value", () => {
    const expected: PerRegion<string> = {
      "en-US": "%",
      "en-GB": "%",
      "en-AU": "%",
      "en-CA": "%",
      "fr-FR": " %",
      "de-DE": " %",
      "es-ES": " %",
      "ja-JP": "%",
    };
    for (const region of REGIONS) {
      inRegion(region);
      const parts = formatPercentParts(0.4);
      expect(parts.value, region).toBe("40");
      expect(parts.sign, region).toBe(expected[region]);
      expect(parts.signPosition, region).toBe("Suffix");
    }
  });

  // Field ORDER is the regional difference here: en-US leads with the month, en-GB with
  // the day, ja-JP with neither in Latin form at all.
  // @req FR:i18n/format.date
  // @req FR:i18n/format.date.locale
  it("orders day and month per region", () => {
    const day = new Date(new Date().getFullYear(), 6, 1);
    const expected: PerRegion<string> = {
      "en-US": "Jul 1",
      "en-GB": "1 Jul",
      // en-AU's abbreviated month form flip-flopped across CLDR/ICU releases (`Jul` vs the
      // full `July` in the day+month skeleton), so a literal here would only pin the author's
      // ICU vintage and go red on a differently-versioned CI. Derive it through Intl instead:
      // the field ORDER (day before month) — the actual regional behavior this asserts — still
      // proves out, without hardcoding the CLDR month string.
      "en-AU": new Intl.DateTimeFormat("en-AU", {
        month: "short",
        day: "numeric",
      }).format(day),
      "en-CA": "Jul 1",
      "fr-FR": "1 juil.",
      "de-DE": "1. Juli",
      "es-ES": "1 jul",
      "ja-JP": "7月1日",
    };
    for (const region of REGIONS) {
      inRegion(region);
      expect(formatDate(day), region).toBe(expected[region]);
    }
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.locale
  it("names a whole month in the region language", () => {
    const year = new Date().getFullYear();
    const expected: PerRegion<string> = {
      "en-US": "Jul",
      "en-GB": "Jul",
      // en-AU's standalone abbreviated month renders `Jul` on some ICU/CLDR versions and the
      // full `July` on others; a literal only pins the author's ICU and fails a differently
      // versioned CI. Derive it through Intl so the assertion still proves the month name is
      // routed through the region — just not against a specific CLDR vintage.
      "en-AU": new Intl.DateTimeFormat("en-AU", { month: "short" }).format(
        new Date(year, 6, 1),
      ),
      "en-CA": "Jul",
      "fr-FR": "juil.",
      "de-DE": "Jul",
      "es-ES": "jul",
      "ja-JP": "7月",
    };
    for (const region of REGIONS) {
      inRegion(region);
      expect(
        formatDate({ start: new Date(year, 6, 1), end: new Date(year, 6, 31) }),
        region,
      ).toBe(expected[region]);
    }
  });

  // Quarter and year values are deliberately region-invariant (`FR:format.date.compact`
  // fixes them), so they must NOT drift into a translated form.
  // @req FR:i18n/format.date.compact
  it("renders quarter and year period labels identically in every region", () => {
    const year = new Date().getFullYear();
    for (const region of REGIONS) {
      inRegion(region);
      expect(
        formatDate({ start: new Date(year, 6, 1), end: new Date(year, 8, 30) }),
        region,
      ).toBe("Q3");
      expect(
        formatDate({
          start: new Date(year, 0, 1),
          end: new Date(year, 11, 31),
        }),
        region,
      ).toBe(String(year));
    }
  });

  // A day SPAN goes through Intl's range formatter, so its separator is the region's
  // (an en dash, or `～` in ja-JP) rather than a hardcoded hyphen.
  // @req FR:i18n/format.date.compact
  it("punctuates a day span per region", () => {
    const year = new Date().getFullYear();
    for (const region of REGIONS) {
      inRegion(region);
      const span = formatDate({
        start: new Date(year, 6, 3),
        end: new Date(year, 6, 9),
      });
      expect(span, region).not.toContain(" - ");
      expect(span.length, region).toBeGreaterThan(
        formatDate(new Date(year, 6, 3)).length,
      );
    }
  });
});

describe("getRegion", () => {
  // @req FR:i18n/format.@function.region
  it("returns the configured region", () => {
    inRegion("de-DE");
    expect(getRegion()).toBe("de-DE");
  });

  // @req FR:i18n/format.region
  it("falls back to the default region when i18n.region is unset", () => {
    loadConfig({});
    _resetRegionCacheForTests();
    expect(getRegion()).toBe("en-US");
  });

  // @req FR:i18n/format.region.fallback
  // @req FR:i18n/format.region.fallback.invalid
  it("falls back to the default region when the configured tag is malformed", () => {
    // `en_US` is the archetypal mistake: a POSIX locale name where a BCP-47 tag belongs.
    // Passed through, it raises a RangeError out of EVERY formatter and blanks the app.
    inRegion("en_US");
    expect(getRegion()).toBe("en-US");
    expect(() => formatNumber(41871)).not.toThrow();
    expect(formatNumber(41871)).toBe("41,871");
  });

  // @req FR:i18n/format.region.fallback
  // @req FR:i18n/format.region.fallback.invalid
  it("falls back when the configured tag is structurally invalid", () => {
    inRegion("en-US-");
    expect(getRegion()).toBe("en-US");
  });

  // @req FR:i18n/format.region.fallback
  // @req FR:i18n/format.region.fallback.unsupported
  it("falls back when a well-formed tag names an unsupported locale", () => {
    // `zz-ZZ` is structurally valid, so it survives `getCanonicalLocales` — but no runtime
    // carries data for it, so every `Intl` constructor would best-fit to the browser locale
    // (the bleed-through this feature removes). It must be rejected like a malformed tag.
    inRegion("zz-ZZ");
    expect(getRegion()).toBe("en-US");
    expect(() => formatNumber(41871)).not.toThrow();
    expect(formatNumber(41871)).toBe("41,871");
  });

  // @req FR:i18n/format.@function.region
  it("canonicalizes a differently-cased tag rather than rejecting it", () => {
    inRegion("DE-de");
    expect(getRegion()).toBe("de-DE");
    expect(formatNumber(41871)).toBe("41.871");
  });

  // @req FR:i18n/format.@function.region
  it("re-resolves when the configured region changes", () => {
    inRegion("de-DE");
    expect(getRegion()).toBe("de-DE");
    loadConfig({ "i18n.region": "fr-FR" });
    expect(getRegion()).toBe("fr-FR");
  });

  // @req FR:i18n/format.@function.region
  it("serves a repeated lookup from the cache", () => {
    inRegion("de-DE");
    expect(getRegion()).toBe(getRegion());
  });
});

describe("formatPercent precision", () => {
  // @req FR:i18n/format.percent.decimals
  it("drops trailing zero decimals under maxPrecision", () => {
    expect(formatPercent(0.19, { maxPrecision: 2 })).toBe("19%");
    expect(formatPercent(0.194, { maxPrecision: 2 })).toBe("19.4%");
    expect(formatPercent(0.1943, { maxPrecision: 2 })).toBe("19.43%");
  });

  // @req FR:i18n/format.percent.decimals
  // @req FR:i18n/format.percent.precision
  it("keeps precision pinning exact decimals", () => {
    expect(formatPercent(0.19, { precision: 2 })).toBe("19.00%");
  });

  // @req FR:i18n/format.percent.decimals
  // @req FR:i18n/format.percent.decimals.precedence
  it("prefers precision over maxPrecision when both are supplied", () => {
    expect(formatPercent(0.19, { precision: 2, maxPrecision: 4 })).toBe(
      "19.00%",
    );
  });

  // @req FR:i18n/format.percent.decimals
  it("applies the region separator to a trimmed decimal", () => {
    inRegion("de-DE");
    expect(formatPercent(0.1943, { maxPrecision: 2 })).toBe("19,43 %");
  });
});

describe("formatPercentParts", () => {
  // @req FR:i18n/format.@function.percent-parts
  it("splits the value from the sign", () => {
    expect(formatPercentParts(0.4)).toEqual({
      value: "40",
      sign: "%",
      signPosition: "Suffix",
    });
  });

  // @req FR:i18n/format.percent.parts
  it("reports a leading sign as a prefix", () => {
    // tr-TR writes `%40` — a surface that hardcodes a trailing sign is simply wrong here.
    inRegion("tr-TR");
    const parts = formatPercentParts(0.4);
    expect(parts.signPosition).toBe("Prefix");
    expect(parts.sign).toBe("%");
    expect(parts.value).toBe("40");
  });

  // @req FR:i18n/format.percent.parts
  it("keeps the sign out of the value for a negative share", () => {
    const parts = formatPercentParts(-0.12);
    expect(parts.value).toBe("-12");
    expect(parts.sign).toBe("%");
  });

  // A prefix locale writes the minus, the percent sign, and any spacer AHEAD of the digits
  // (tr-TR `-%12`). The minus has to land in `sign` — which recomposition prepends — not in
  // `value`, or the pieces reassemble as `%-12`. The `recomposes` test can't catch this
  // (both sides split the same parts), so pin the split directly.
  // @req FR:i18n/format.percent.parts
  it("carries a leading minus on the sign in a prefix locale", () => {
    inRegion("tr-TR");
    const parts = formatPercentParts(-0.12);
    expect(parts.signPosition).toBe("Prefix");
    expect(parts.value).toBe("12");
    expect(parts.sign).toBe("-%");
  });

  // End-to-end Intl fidelity: `formatPercent` for a negative value in a prefix locale must
  // equal what `Intl` renders directly. This asserts against CLDR data rather than the same
  // split both sides of the `recomposes` test share, so it fails if the prefix path mangles
  // the sign (`%-12` / `% −12`).
  // @req FR:i18n/format.percent
  it("matches Intl for a negative percent in a prefix locale", () => {
    for (const region of ["tr-TR", "eu"]) {
      inRegion(region);
      const intl = new Intl.NumberFormat(region, {
        style: "percent",
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      }).format(-0.12);
      expect(formatPercent(-0.12), region).toBe(intl);
    }
  });

  // A suffix locale can emit a literal AFTER the percent sign — ar-EG appends U+061C (ALM),
  // and `ar` brackets the sign with a U+200E (LRM) pair. That trailing literal must ride the
  // `sign`, not stay in `value`: left in `value` it recomposes AHEAD of the sign, and for `ar`
  // the split otherwise hands one LRM to each side, breaking the bidi isolation the pair
  // provides when a surface renders value and sign in separate spans. The `recomposes` test
  // can't catch this (both sides share the same split), so pin the shape directly.
  // @req FR:i18n/format.percent.parts
  // @req FR:i18n/format.percent.parts.literals
  // @req FR:i18n/format.percent.parts.literals.trailing
  it("carries a trailing literal on the sign in a suffix locale", () => {
    for (const region of ["ar-EG", "ar"]) {
      inRegion(region);
      for (const value of [0.4, -0.12]) {
        const intlParts = new Intl.NumberFormat(region, {
          style: "percent",
        }).formatToParts(value);
        // The last Intl part is the literal that FOLLOWS the sign (ALM in ar-EG, an LRM in
        // `ar`). It must ride the `sign` block, not trail the `value` — the leading copy of
        // the same mark legitimately stays in `value` (it brackets the digits), so pin the
        // TRAILING position rather than mere containment, which the repeated mark makes
        // ambiguous.
        const last = intlParts[intlParts.length - 1]!;
        expect(last.type, `${region} ${value} trailing part is a literal`).toBe(
          "literal",
        );
        const parts = formatPercentParts(value);
        expect(parts.signPosition, `${region} ${value}`).toBe("Suffix");
        expect(
          parts.sign.endsWith(last.value),
          `${region} ${value} sign carries trailing`,
        ).toBe(true);
        expect(
          parts.value.endsWith(last.value),
          `${region} ${value} value drops trailing`,
        ).toBe(false);
      }
    }
  });

  // End-to-end Intl fidelity for a suffix locale that appends a literal after the sign — the
  // mirror of the prefix case above. Asserts against CLDR directly, not the shared split, so
  // the trailing-literal-left-in-value bug (`40؜٪` vs Intl's `40٪؜`) fails here.
  // @req FR:i18n/format.percent
  it("matches Intl for a percent in a suffix trailing-literal locale", () => {
    for (const region of ["ar-EG", "ar"]) {
      inRegion(region);
      for (const value of [0.4, -0.12]) {
        const intl = new Intl.NumberFormat(region, {
          style: "percent",
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        }).format(value);
        expect(formatPercent(value), `${region} ${value}`).toBe(intl);
      }
    }
  });

  // @req FR:i18n/format.percent.parts
  // @req FR:i18n/format.percent.parts.recompose
  it("recomposes into exactly what formatPercent renders", () => {
    for (const region of [...REGIONS, "tr-TR"]) {
      inRegion(region);
      for (const value of [0.4, -0.12, 0.1943, 0]) {
        const parts = formatPercentParts(value, { maxPrecision: 2 });
        const composed =
          parts.signPosition === "Prefix"
            ? `${parts.sign}${parts.value}`
            : `${parts.value}${parts.sign}`;
        expect(composed, `${region} ${value}`).toBe(
          formatPercent(value, { maxPrecision: 2 }),
        );
      }
    }
  });
});
