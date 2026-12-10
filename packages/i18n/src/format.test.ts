import { describe, it, expect, beforeEach } from "vitest";
import { loadConfig } from "./test/config";
import { initI18n } from "./i18n";
import { resetActiveI18n } from "./activeI18n";
import {
  formatNumber,
  formatCurrency,
  formatPercent,
  formatDate,
  formatElapsed,
  currencyFractionDigits,
  _resetRegionCacheForTests,
} from "./format";

beforeEach(() => {
  loadConfig({ "i18n.region": "en-US" });
  resetActiveI18n();
});

describe("region resolution", () => {
  // @req FR:i18n/format.region
  // @req FR:i18n/format.region.default
  it("falls back to en-US when i18n.region is unset", () => {
    loadConfig({});
    // de-DE would group as "1.234.567"; the en-US fallback groups with commas.
    expect(formatNumber(12345)).toBe("12,345");
  });
});

describe("formatter interface", () => {
  // @req FR:i18n/format.@function.date
  it("exposes formatDate with its documented signature", () => {
    expect(typeof formatDate(new Date())).toBe("string");
    expect(
      typeof formatDate(
        { start: new Date(), end: new Date() },
        { fiscal: true },
      ),
    ).toBe("string");
  });

  // @req FR:i18n/format.@function.number
  it("exposes formatNumber with its documented signature", () => {
    expect(typeof formatNumber(1, { precision: 2 })).toBe("string");
  });

  // @req FR:i18n/format.@function.currency
  it("exposes formatCurrency with its documented signature", () => {
    expect(typeof formatCurrency(1, "USD", { precision: 2 })).toBe("string");
  });

  // @req FR:i18n/format.@function.currency-fraction-digits
  it("exposes currencyFractionDigits with its documented signature", () => {
    expect(typeof currencyFractionDigits("USD")).toBe("number");
  });

  // @req FR:i18n/format.@function.percent
  it("exposes formatPercent with its documented signature", () => {
    expect(typeof formatPercent(0.4, { precision: 1 })).toBe("string");
  });
});

describe("formatPercent", () => {
  // @req FR:i18n/format.percent
  // @req FR:i18n/format.percent.precision
  it("formats a fraction as a whole percent by default", () => {
    expect(formatPercent(0.4)).toBe("40%");
    expect(formatPercent(1)).toBe("100%");
    expect(formatPercent(0)).toBe("0%");
  });

  // @req FR:i18n/format.percent
  it("rounds to whole percents rather than truncating", () => {
    expect(formatPercent(0.396)).toBe("40%");
  });

  // @req FR:i18n/format.percent
  // @req FR:i18n/format.percent.precision
  it("renders exactly `precision` decimals when supplied", () => {
    expect(formatPercent(0.396, { precision: 1 })).toBe("39.6%");
    expect(formatPercent(0.4, { precision: 2 })).toBe("40.00%");
  });

  // @req FR:i18n/format.percent
  it("formats a negative share with the locale sign", () => {
    expect(formatPercent(-0.12)).toBe("-12%");
  });

  // @req FR:i18n/format.percent
  it("places the percent sign per the regional locale, not a hardcoded suffix", () => {
    // tr-TR renders the percent sign BEFORE the number ("%40") — the exact case a
    // hand-assembled `${n}%` gets wrong.
    loadConfig({ "i18n.region": "tr-TR" });
    expect(formatPercent(0.4)).toBe("%40");
  });
});

// A difference of two equal sums leaves floating-point residue (-8.8e-13); it is zero,
// not a sub-cent loss, and no rounded figure ever carries a sign it does not show.
describe("float noise and negative zero", () => {
  // @req FR:i18n/format.number.noise
  it("formats floating-point residue as zero", () => {
    expect(formatCurrency(-8.8e-13, "USD")).toBe("$0");
    expect(formatNumber(-8.8e-13)).toBe("0");
    expect(formatPercent(-1.25e-14)).toBe("0%");
    // A real sub-cent amount keeps its marker.
    expect(formatCurrency(-0.004, "USD")).toBe("-<$0.01");
  });

  // @req FR:i18n/format.number.negative-zero
  it("drops the sign from a negative value that rounds to zero", () => {
    expect(formatPercent(-0.001)).toBe("0%");
    expect(formatPercent(-0.00001, { precision: 2 })).toBe("0.00%");
    expect(formatNumber(-0.001, { precision: 2 })).toBe("0.00");
    expect(formatCurrency(-0.001, "USD", { precision: 2 })).toBe("$0.00");
    expect(formatPercent(-0.5)).toBe("-50%");
  });
});

describe("formatNumber", () => {
  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.ranges.exact
  // @req FR:i18n/format.number.ranges.bare
  it("formats values below 1,000 with up to 2 decimals", () => {
    expect(formatNumber(12.5)).toBe("12.5");
    expect(formatNumber(123.45)).toBe("123.45");
    expect(formatNumber(999.99)).toBe("999.99");
  });

  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.ranges.grouped
  it("formats values below 100,000 grouped with no decimals", () => {
    expect(formatNumber(12345)).toBe("12,345");
    expect(formatNumber(99999)).toBe("99,999");
  });

  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.ranges.k-1dp
  it("formats thousands with a K suffix", () => {
    expect(formatNumber(123456)).toBe("123.5K");
    expect(formatNumber(999499)).toBe("999.5K");
  });

  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.ranges.m-2dp
  // @req FR:i18n/format.number.ranges.m-1dp
  // @req FR:i18n/format.number.ranges.b-2dp
  // @req FR:i18n/format.number.ranges.b-1dp
  // @req FR:i18n/format.number.ranges.t-2dp
  // @req FR:i18n/format.number.ranges.t-1dp
  // @req FR:i18n/format.number.ranges.q-2dp
  // @req FR:i18n/format.number.ranges.q-1dp
  it("formats millions with M, billions with B, trillions with T, quadrillions with Q", () => {
    expect(formatNumber(1234567)).toBe("1.23M");
    expect(formatNumber(12345678)).toBe("12.3M");
    expect(formatNumber(1234567890)).toBe("1.23B");
    expect(formatNumber(12345678901)).toBe("12.3B");
    expect(formatNumber(1234567890123)).toBe("1.23T");
    expect(formatNumber(12345678901234)).toBe("12.3T");
    expect(formatNumber(1.234e15)).toBe("1.23Q");
    expect(formatNumber(1.234e16)).toBe("12.3Q");
  });

  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.budget
  it("keeps every rendered value within 5 digits (separators, decimal point, sign excluded)", () => {
    for (const v of [999.99, 99999, 999499, 9999999, 999999999]) {
      const digits = formatNumber(v).replace(/[^0-9]/g, "").length;
      expect(digits).toBeLessThanOrEqual(5);
    }
  });

  // @req FR:i18n/format.number.ranges
  it("clamps values at or beyond the largest range to the Q suffix", () => {
    expect(formatNumber(1e18)).toBe("1,000Q");
  });

  // @req FR:i18n/format.number.rounding
  it("rounds before range selection and promotes to the higher range", () => {
    expect(formatNumber(99999.6)).toBe("100K");
    expect(formatNumber(999950)).toBe("1M");
  });

  // @req FR:i18n/format.number.sign
  it("renders the negative sign outside the width budget", () => {
    expect(formatNumber(-12345)).toBe("-12,345");
    expect(formatNumber(-1234567)).toBe("-1.23M");
  });

  // @req FR:i18n/format.number.small
  it("renders values between 0 and 0.01 as <0.01", () => {
    expect(formatNumber(0.001)).toBe("<0.01");
    expect(formatNumber(0.009)).toBe("<0.01");
  });

  // @req FR:i18n/format.number.decimals
  it("omits decimals that would render as .0 or .00", () => {
    expect(formatNumber(12.0)).toBe("12");
    expect(formatNumber(1000000)).toBe("1M");
    expect(formatNumber(0)).toBe("0");
  });

  // @req FR:i18n/format.number.precise
  it("renders exactly the requested precision and bypasses the compact rule", () => {
    expect(formatNumber(1.2345, { precision: 4 })).toBe("1.2345");
    expect(formatNumber(0.001, { precision: 4 })).toBe("0.0010");
  });
});

describe("formatCurrency", () => {
  // @req FR:i18n/format.currency
  it("formats a currency value using compact rules with a currency symbol", () => {
    expect(formatCurrency(1234567, "USD")).toBe("$1.23M");
  });

  // @req FR:i18n/format.currency.decimals
  // @req FR:i18n/format.currency.decimals.own-count
  it("pads a partial fraction to the currency minor-unit digit count", () => {
    expect(formatCurrency(12.5, "USD")).toBe("$12.50");
    expect(formatCurrency(2.2, "USD")).toBe("$2.20");
    // The pad is the currency's OWN minor-unit width, not a hardcoded 2 — a 3-minor-unit
    // currency (BHD) pads to 3. The 5-digit budget still holds: `12.500` is 5 digits.
    // (Symbol/space vary by locale, so pin the numeric run.)
    expect(formatCurrency(12.5, "BHD")).toContain("12.500");
  });

  // @req FR:i18n/format.currency.decimals
  // @req FR:i18n/format.currency.decimals.whole
  it("keeps a full-precision fraction and omits a whole amount fraction", () => {
    expect(formatCurrency(123.45, "USD")).toBe("$123.45");
    // Whole amounts drop the fraction per FR:format.number.decimals — no ".00".
    expect(formatCurrency(2, "USD")).toBe("$2");
  });

  // @req FR:i18n/format.currency.decimals
  // @req FR:i18n/format.currency.decimals.compact-only
  // @req FR:i18n/format.number.ranges.shared
  it("does not pad suffixed magnitudes — those decimals are magnitude precision", () => {
    expect(formatCurrency(1500000, "USD")).toBe("$1.5M");
    expect(formatCurrency(123456, "USD")).toBe("$123.5K");
  });

  // @req FR:i18n/format.currency.decimals
  // @req FR:i18n/format.currency.decimals.compact-only
  // @req FR:i18n/format.number.ranges.shared
  it("stays compact with no cents in the grouped range — never the full amount", () => {
    // The `< 100,000` range shows no decimals; minor-unit padding MUST NOT
    // reintroduce cents here (regression: `$41,871.08` leaked the full amount
    // into the compact KPI headline, which should read `$41,871`).
    expect(formatCurrency(41871.08, "USD")).toBe("$41,871");
    expect(formatCurrency(1200.4, "USD")).toBe("$1,200");
  });

  // @req FR:i18n/format.currency.minor-unit
  it("omits decimals for currencies without a minor unit", () => {
    expect(formatCurrency(123.45, "JPY")).toBe("¥123");
  });

  // @req FR:i18n/format.currency.minor-unit
  // @req FR:i18n/format.currency.minor-unit.no-marker
  it("rounds a no-minor-unit currency to the whole unit and never marks it", () => {
    // A no-minor-unit currency has no sub-unit threshold to fall below, so it never takes
    // the `<` marker — it rounds to the whole unit like any other number. It does NOT floor
    // to `0` below the minor unit: that would render ¥0.9 as ¥0, silently showing a real
    // nonzero cost as zero, which is exactly what the marker exists to prevent.
    expect(formatCurrency(0.004, "JPY")).toBe("¥0");
    expect(formatCurrency(0.4, "JPY")).toBe("¥0");
    expect(formatCurrency(0.5, "JPY")).toBe("¥1");
    expect(formatCurrency(0.9, "JPY")).toBe("¥1");
    expect(formatCurrency(0.004, "JPY")).not.toContain("<");
    expect(formatCurrency(0.9, "JPY")).not.toContain("<");
  });

  // @req FR:i18n/format.number.precise
  it("honors an explicit precision option for currency", () => {
    expect(formatCurrency(1.2345, "USD", { precision: 4 })).toBe("$1.2345");
  });

  // @req FR:i18n/format.currency
  it("places the negative sign before the currency symbol per locale", () => {
    expect(formatCurrency(-1234567, "USD")).toBe("-$1.23M");
    expect(formatCurrency(-12.5, "USD")).toBe("-$12.50");
  });

  // @req FR:i18n/format.currency.small
  // @req FR:i18n/format.currency.small.placement
  it("marks a sub-minor-unit magnitude with < before the whole currency value", () => {
    // The marker bounds the VALUE, so it precedes the currency symbol. It must never
    // land between the symbol and the digits (`$<0.01`), which is what substituting it
    // into Intl's numeric slot produces.
    expect(formatCurrency(0.003, "USD")).toBe("<$0.01");
    expect(formatCurrency(0.009, "USD")).toBe("<$0.01");
    // At exactly the minor unit the normal cents path resumes — no marker.
    expect(formatCurrency(0.01, "USD")).toBe("$0.01");
  });

  // @req FR:i18n/format.currency.small
  it("keeps the marker outside a symbol-suffix locale layout", () => {
    loadConfig({ "i18n.region": "de-DE" });
    // de-DE writes the symbol last (`0,01 €` — with a NBSP before the symbol), so the marker
    // still leads the value. The threshold's decimal comma proves it renders through Intl
    // rather than as a hardcoded `0.01` literal.
    expect(formatCurrency(0.003, "EUR")).toBe("<0,01\u00A0€");
  });

  // @req FR:i18n/format.currency.small
  it("uses the currency's own minor unit as the threshold, not a hardcoded 0.01", () => {
    // BHD has 3 minor digits, so its minor unit is 0.001 — 0.006 is a REPRESENTABLE
    // amount and must render as a value, never as a marker. (Regression: the shared
    // compact path hardcoded a 0.01 floor and marked this as `BHD <0.01`.)
    // 0.006, not 0.005: 0.005's binary representation happens to round UP, so the old
    // 2-decimal-cap assertion passed for the wrong reason and wasn't load-bearing.
    expect(formatCurrency(0.006, "BHD")).toBe("BHD\u00A00.006");
    expect(formatCurrency(0.006, "BHD")).not.toContain("<");
    // Below its own minor unit, BHD does get the marker — at 3 digits.
    expect(formatCurrency(0.0004, "BHD")).toBe("<BHD\u00A00.001");
  });

  // @req FR:i18n/format.currency.decimals
  // @req FR:i18n/format.currency.small
  it("renders a 3-minor-digit currency at its own precision, with no silent zero", () => {
    // The dead zone: values in [0.001, 0.005) cleared the marker threshold, then a hardcoded
    // 2-decimal cap rounded them to `0.00` and dropped the fraction — so `BHD 0.003` rendered
    // as a bare `BHD 0` while the SMALLER `BHD 0.0004` rendered visibly as `<BHD 0.001`.
    // Non-monotonic, and a real nonzero cost shown as zero. The exact-value range now renders
    // at the currency's own minor-unit precision, so the whole range is truthful.
    expect(formatCurrency(0.001, "BHD")).toContain("0.001");
    expect(formatCurrency(0.003, "BHD")).toContain("0.003");
    expect(formatCurrency(0.0049, "BHD")).toContain("0.005");
    // Nothing between the minor unit and a visibly-nonzero render collapses to a bare zero.
    for (const v of [0.001, 0.002, 0.003, 0.004, 0.0049]) {
      expect(formatCurrency(v, "BHD")).not.toMatch(/^BHD.0$/);
      expect(formatCurrency(v, "BHD")).not.toContain("<");
    }
  });

  // @req FR:i18n/format.number
  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.ranges.exact
  it("holds the 5-digit budget by dropping BHD decimals a decade earlier than USD", () => {
    // The budget is 5 significant DIGITS — separators are free (`41,871` is 6 characters but
    // 5 digits). A 3-minor-digit currency therefore keeps decimals only below 100, where
    // `99.999` is exactly 5 digits; at 100 the decimals must go or the render would hit 6.
    expect(formatCurrency(42.5, "BHD")).toContain("42.500");
    expect(formatCurrency(99.999, "BHD")).toContain("99.999"); // budget edge — 5 digits
    expect(formatCurrency(100, "BHD")).toContain("100"); // cutover — decimals dropped
    expect(formatCurrency(100, "BHD")).not.toContain("100.");
    expect(formatCurrency(123.456, "BHD")).toContain("123");
    expect(formatCurrency(123.456, "BHD")).not.toContain("123.");
    // USD (2 minor digits) keeps its own decade: decimals through 999.99, none at 1,000.
    expect(formatCurrency(999.99, "USD")).toBe("$999.99");
    expect(formatCurrency(1000, "USD")).toBe("$1,000");
  });

  // @req FR:i18n/format.number
  // @req FR:i18n/format.currency.decimals
  // @req FR:i18n/format.number.ranges.exact
  it("holds the 5-digit budget for a 4-minor-digit currency", () => {
    // CLF has 4 minor digits, so its decimals survive only below 10 (`9.9999` = 5 digits).
    // The cutover is derived from currencyFractionDigits, not a per-currency table.
    expect(currencyFractionDigits("CLF")).toBe(4);
    expect(formatCurrency(9.9999, "CLF")).toContain("9.9999"); // budget edge — 5 digits
    expect(formatCurrency(10, "CLF")).toContain("10"); // cutover — decimals dropped
    expect(formatCurrency(10, "CLF")).not.toContain("10.");
    expect(formatCurrency(0.0002, "CLF")).toContain("0.0002");
    expect(formatCurrency(0.00004, "CLF")).toContain("<"); // marker at its own minor unit
    expect(formatCurrency(0.00004, "CLF")).toContain("0.0001");
  });

  // @req FR:i18n/format.number
  // @req FR:i18n/format.number.budget
  it("keeps every currency render within the 5-digit budget", () => {
    // The budget is the invariant the per-currency cutover exists to protect. Sweep the
    // exact-value range and the decade around each currency's cutover.
    for (const currency of ["JPY", "USD", "BHD", "CLF"]) {
      for (const v of [
        0.5, 9.9999, 42.5, 99.999, 100, 123.456, 999.99, 1000, 41871,
      ]) {
        const digits = formatCurrency(v, currency).replace(
          /[^0-9]/g,
          "",
        ).length;
        expect(digits, `${currency} ${v}`).toBeLessThanOrEqual(5);
      }
    }
  });

  // @req FR:i18n/format.currency.small
  // @req FR:i18n/format.currency.small.sign
  // @req FR:i18n/format.number.sign
  it("keeps the negative sign outside the marker", () => {
    // The marker bounds MAGNITUDE ("smaller than a cent"), so the comparator does not
    // flip with the sign; the sign stays outermost per FR:format.number.sign.
    expect(formatCurrency(-0.003, "USD")).toBe("-<$0.01");
    expect(formatNumber(-0.003)).toBe("-<0.01");
  });

  // @req FR:i18n/format.number.sign
  // @req FR:i18n/format.currency.small
  // @req FR:i18n/format.number.sign.locale
  // @req FR:i18n/format.currency.small.sign.character
  it("uses the locale's own minus character, not an ASCII hyphen", () => {
    // sv-SE writes U+2212 MINUS SIGN, not U+002D HYPHEN-MINUS. Every negative here is
    // assembled by hand (the formatters render the MAGNITUDE and prepend the sign), so an
    // ASCII hyphen would diverge from Intl's own negatives within the same column.
    loadConfig({ "i18n.region": "sv-SE" });
    // Sanity: this locale really does use U+2212, so the assertions below are load-bearing.
    expect(new Intl.NumberFormat("sv-SE").format(-1)).toContain("−");

    expect(formatNumber(-42.5)).toBe("−42,5");
    expect(formatNumber(-0.003)).toBe("−<0,01");
    expect(formatCurrency(-0.003, "SEK")).toBe("−<0,01 kr");
  });

  // @req FR:i18n/format.currency.isolate
  it("isolates the compact digits and suffix as one left-to-right run when the language is right-to-left", async () => {
    // A Latin `K` is strong LTR: left bare beside Arabic digits it pulls the neutral `$` to
    // the far side of the value when painted (`$٣٤٢٫٨K US`).
    loadConfig({ "i18n.region": "ar-SA", "i18n.lang": "ar" });
    await initI18n({ en: {}, loadLanguage: async () => ({}) });
    const value = formatCurrency(342800, "USD");
    expect(value).toContain("\u2066٣٤٢٫٨K\u2069");
    expect(value.replace(/[\u2066\u2069]/g, "")).toBe(
      new Intl.NumberFormat("ar-SA", { style: "currency", currency: "USD" })
        .format(1)
        .replace(/[\u0660-\u0669\u066B\u066C]+/, "٣٤٢٫٨K"),
    );
  });

  // @req FR:i18n/format.currency.isolate
  it("adds no isolation marks in a left-to-right region", () => {
    expect(formatCurrency(342800, "USD")).toBe("$342.8K");
  });

  // @req FR:i18n/format.currency.isolate
  it("follows the language, not the region", async () => {
    loadConfig({ "i18n.region": "ar-SA", "i18n.lang": "en" });
    await initI18n({ en: {} });
    expect(formatCurrency(342800, "USD")).not.toMatch(/[⁦⁩]/);
  });
});

describe("currencyFractionDigits", () => {
  // @req FR:i18n/format.currency.fraction-digits
  it("returns the natural minor-unit digit count per currency", () => {
    expect(currencyFractionDigits("USD")).toBe(2);
    expect(currencyFractionDigits("JPY")).toBe(0);
    expect(currencyFractionDigits("BHD")).toBe(3);
  });

  // @req FR:i18n/format.currency.fraction-digits
  it("drives full, exact (non-compact) currency rendering via precision", () => {
    expect(
      formatCurrency(5268.73, "USD", {
        precision: currencyFractionDigits("USD"),
      }),
    ).toBe("$5,268.73");
    expect(
      formatCurrency(234567, "JPY", {
        precision: currencyFractionDigits("JPY"),
      }),
    ).toBe("¥234,567");
  });
});

describe("formatDate", () => {
  const thisYear = new Date().getFullYear();

  // Intl range formatting uses CLDR punctuation: narrow/thin spaces and an en-dash.
  // Normalize to ASCII so assertions pin structure, not CLDR glyph choices.
  const norm = (str: string): string =>
    str.replace(/[\u202f\u2009]/g, " ").replace(/\u2013/g, "-");

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.day
  it("formats a single day in the current year without a year", () => {
    expect(formatDate(new Date(thisYear, 2, 5))).toBe("Mar 5");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.day
  it("formats a single day in another year with the year", () => {
    expect(formatDate(new Date(2020, 2, 5))).toBe("Mar 5, 2020");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.day-span
  it("formats a day span within one month", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 2, 5),
          end: new Date(thisYear, 2, 9),
        }),
      ),
    ).toBe("Mar 5 - 9");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.day-span-months
  it("formats a day span across months", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 2, 28),
          end: new Date(thisYear, 3, 3),
        }),
      ),
    ).toBe("Mar 28 - Apr 3");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.month
  it("formats one full month", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 2, 1),
          end: new Date(thisYear, 2, 31),
        }),
      ),
    ).toBe("Mar");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.quarter
  it("formats one full quarter", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 0, 1),
          end: new Date(thisYear, 2, 31),
        }),
      ),
    ).toBe("Q1");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.year
  it("formats one full year", () => {
    expect(
      norm(
        formatDate({
          start: new Date(2020, 0, 1),
          end: new Date(2020, 11, 31),
        }),
      ),
    ).toBe("2020");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.year-span
  it("formats a full-year span", () => {
    expect(
      norm(
        formatDate({
          start: new Date(2020, 0, 1),
          end: new Date(2022, 11, 31),
        }),
      ),
    ).toBe("2020-2022");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.month
  // @req FR:i18n/format.date.compact.quarter
  it("shows the year for a single full month or quarter outside the current year", () => {
    expect(
      norm(
        formatDate({ start: new Date(2020, 2, 1), end: new Date(2020, 2, 31) }),
      ),
    ).toBe("Mar 2020");
    expect(
      norm(
        formatDate({ start: new Date(2020, 0, 1), end: new Date(2020, 2, 31) }),
      ),
    ).toBe("Q1 2020");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.month-span
  // @req FR:i18n/format.date.compact.quarter-span
  it("formats full-month and full-quarter spans within and across years", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 2, 1),
          end: new Date(thisYear, 4, 31),
        }),
      ),
    ).toBe("Mar - May");
    expect(
      norm(
        formatDate({ start: new Date(2020, 2, 1), end: new Date(2020, 4, 31) }),
      ),
    ).toBe("Mar - May 2020");
    expect(
      norm(
        formatDate({
          start: new Date(2020, 10, 1),
          end: new Date(2021, 1, 28),
        }),
      ),
    ).toBe("Nov 2020 - Feb 2021");
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 0, 1),
          end: new Date(thisYear, 5, 30),
        }),
      ),
    ).toBe("Q1-Q2");
    expect(
      norm(
        formatDate({ start: new Date(2020, 0, 1), end: new Date(2020, 5, 30) }),
      ),
    ).toBe("Q1-Q2 2020");
    expect(
      norm(
        formatDate({ start: new Date(2020, 9, 1), end: new Date(2021, 2, 31) }),
      ),
    ).toBe("Q4 2020-Q1 2021");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.day-span
  // @req FR:i18n/format.date.compact.day-span-months
  // @req FR:i18n/format.date.compact.day-span-year
  it("formats day spans within a month, across months, and across years", () => {
    expect(
      norm(
        formatDate({ start: new Date(2020, 2, 5), end: new Date(2020, 2, 9) }),
      ),
    ).toBe("Mar 5 - 9, 2020");
    expect(
      norm(
        formatDate({ start: new Date(2020, 2, 28), end: new Date(2020, 3, 3) }),
      ),
    ).toBe("Mar 28 - Apr 3, 2020");
    expect(
      norm(
        formatDate({
          start: new Date(2020, 11, 28),
          end: new Date(2021, 0, 3),
        }),
      ),
    ).toBe("Dec 28, 2020 - Jan 3, 2021");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.compact.day
  it("collapses a range whose start and end are the same day", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 2, 15),
          end: new Date(thisYear, 2, 15),
        }),
      ),
    ).toBe("Mar 15");
    expect(
      norm(
        formatDate({
          start: new Date(2020, 2, 15),
          end: new Date(2020, 2, 15),
        }),
      ),
    ).toBe("Mar 15, 2020");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.inverted
  it("normalizes an inverted range so the earlier date is treated as the start", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 2, 9),
          end: new Date(thisYear, 2, 5),
        }),
      ),
    ).toBe("Mar 5 - 9");
  });

  // @req FR:i18n/format.date.fiscal
  // @req FR:i18n/format.date.fiscal.start
  // @req FR:i18n/format.date.fiscal.quarter
  it("treats a January fiscal start as aligned to the calendar year", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 1 });
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 0, 1), end: new Date(2024, 2, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("Q1 FY24");
  });

  // @req FR:i18n/format.date.fiscal
  // @req FR:i18n/format.date.fiscal.start
  // @req FR:i18n/format.date.fiscal.quarter-span
  it("formats a multi-quarter fiscal span within one fiscal year", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // FY starts July; Jul 1 2024 - Mar 31 2025 spans FQ1-FQ3 of FY25.
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 6, 1), end: new Date(2025, 2, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("Q1-Q3 FY25");
  });

  // @req FR:i18n/format.date.fiscal
  it("falls back to calendar formatting when a range does not align to fiscal periods", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // Partial month — not a whole fiscal period; must fall through to calendar.
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 6, 5), end: new Date(2024, 6, 20) },
          { fiscal: true },
        ),
      ),
    ).toBe("Jul 5 - 20, 2024");
  });

  // @req FR:i18n/format.date.fiscal
  it("falls back to calendar formatting for whole months that do not form a fiscal quarter", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // Jul-Aug 2024: two whole months, but not aligned to a fiscal quarter boundary.
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 6, 1), end: new Date(2024, 7, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("Jul - Aug 2024");
  });

  // @req FR:i18n/format.date.fiscal
  // @req FR:i18n/format.date.fiscal.start
  // @req FR:i18n/format.date.fiscal.quarter
  it("formats fiscal quarters when fiscal is requested and i18n.fiscalStart is set", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // Fiscal year starts July; Jul 1 - Sep 30 is FQ1.
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 6, 1), end: new Date(2024, 8, 30) },
          { fiscal: true },
        ),
      ),
    ).toBe("Q1 FY25");
  });

  // @req FR:i18n/format.date.fiscal
  // @req FR:i18n/format.date.fiscal.unset
  it("falls back to calendar formatting when fiscal is requested but fiscalStart is unset", () => {
    loadConfig({ "i18n.region": "en-US" });
    expect(
      norm(
        formatDate(
          { start: new Date(thisYear, 0, 1), end: new Date(thisYear, 2, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("Q1");
  });

  describe("style: 'full'", () => {
    // @req FR:i18n/format.date.full
    it("renders a full month name and the year for a single day in the current year", () => {
      expect(formatDate(new Date(thisYear, 4, 28), { style: "full" })).toBe(
        `May 28, ${thisYear}`,
      );
    });

    // @req FR:i18n/format.date.full
    it("renders a full month name and the year for a single day in another year", () => {
      expect(formatDate(new Date(2020, 2, 5), { style: "full" })).toBe(
        "March 5, 2020",
      );
    });

    // @req FR:i18n/format.date.full
    it("renders a full-name day span within one month with the year", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 2, 5), end: new Date(thisYear, 2, 9) },
            { style: "full" },
          ),
        ),
      ).toBe(`March 5 - 9, ${thisYear}`);
    });

    // @req FR:i18n/format.date.full
    it("renders a full month period with the year", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 2, 1), end: new Date(thisYear, 2, 31) },
            { style: "full" },
          ),
        ),
      ).toBe(`March ${thisYear}`);
    });

    // @req FR:i18n/format.date.full
    it("renders a full-month span with the year", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 2, 1), end: new Date(thisYear, 4, 31) },
            { style: "full" },
          ),
        ),
      ).toBe(`March - May ${thisYear}`);
    });

    // @req FR:i18n/format.date.full
    it("keeps the bare-year form for a full calendar year", () => {
      expect(
        norm(
          formatDate(
            {
              start: new Date(thisYear, 0, 1),
              end: new Date(thisYear, 11, 31),
            },
            { style: "full" },
          ),
        ),
      ).toBe(`${thisYear}`);
    });

    // @req FR:i18n/format.date.full
    it("keeps the Q# value but forces the year for a full quarter in the current year", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 0, 1), end: new Date(thisYear, 2, 31) },
            { style: "full" },
          ),
        ),
      ).toBe(`Q1 ${thisYear}`);
    });
  });

  describe("periodYear", () => {
    // @req FR:i18n/format.date.period-year
    // @req FR:i18n/format.date.period-year.scope
    it("shows the year on a current-year full month, keeping the SHORT month name", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 6, 1), end: new Date(thisYear, 6, 31) },
            { periodYear: true },
          ),
        ),
      ).toBe(`Jul ${thisYear}`);
    });

    // @req FR:i18n/format.date.period-year
    // @req FR:i18n/format.date.period-year.scope
    it("shows the year on a current-year full-month span", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 2, 1), end: new Date(thisYear, 4, 31) },
            { periodYear: true },
          ),
        ),
      ).toBe(`Mar - May ${thisYear}`);
    });

    // @req FR:i18n/format.date.period-year
    // @req FR:i18n/format.date.period-year.scope
    it("shows the year on a current-year full quarter", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 6, 1), end: new Date(thisYear, 8, 30) },
            { periodYear: true },
          ),
        ),
      ).toBe(`Q3 ${thisYear}`);
    });

    // @req FR:i18n/format.date.period-year
    // @req FR:i18n/format.date.period-year.scope
    it("shows the year on a current-year full-quarter span", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 0, 1), end: new Date(thisYear, 5, 30) },
            { periodYear: true },
          ),
        ),
      ).toBe(`Q1-Q2 ${thisYear}`);
    });

    // @req FR:i18n/format.date.period-year
    // @req FR:i18n/format.date.period-year.scope
    it("keeps the bare-year form for a full calendar year (already names its period)", () => {
      expect(
        norm(
          formatDate(
            {
              start: new Date(thisYear, 0, 1),
              end: new Date(thisYear, 11, 31),
            },
            { periodYear: true },
          ),
        ),
      ).toBe(`${thisYear}`);
    });

    // @req FR:i18n/format.date.period-year.day-spans
    it("leaves a day span unchanged — a partial range already carries its own context", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 6, 1), end: new Date(thisYear, 6, 13) },
            { periodYear: true },
          ),
        ),
      ).toBe("Jul 1 - 13");
    });

    // @req FR:i18n/format.date.period-year.day-spans
    it("leaves a single day unchanged", () => {
      expect(formatDate(new Date(thisYear, 6, 13), { periodYear: true })).toBe(
        "Jul 13",
      );
    });

    // @req FR:i18n/format.date.period-year.fiscal
    it("leaves a fiscal period unchanged — FY## already names the period", () => {
      loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
      expect(
        norm(
          formatDate(
            { start: new Date(2024, 6, 1), end: new Date(2024, 8, 30) },
            { fiscal: true, periodYear: true },
          ),
        ),
      ).toBe("Q1 FY25");
    });

    // @req FR:i18n/format.date.period-year
    it("is a no-op when the period already falls outside the current year", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(2020, 6, 1), end: new Date(2020, 6, 31) },
            { periodYear: true },
          ),
        ),
      ).toBe(
        norm(
          formatDate({
            start: new Date(2020, 6, 1),
            end: new Date(2020, 6, 31),
          }),
        ),
      );
    });

    // @req FR:i18n/format.date.period-year.default
    it("defaults to off — an unset option leaves every label identical to compact", () => {
      expect(
        norm(
          formatDate(
            { start: new Date(thisYear, 6, 1), end: new Date(thisYear, 6, 31) },
            {},
          ),
        ),
      ).toBe("Jul");
    });
  });

  describe("now", () => {
    // These assertions format in UTC, so the "system clock's year" they contrast against
    // must be read in UTC too — on Dec 31 in a zone behind UTC the local year is already
    // a year behind, which would flip the expectation.
    const utcYear = new Date().getUTCFullYear();

    // A caller that resolved its window against an injected clock formats against the
    // SAME clock, so the year is elided (or not) on that clock's terms. Without this the
    // year-elision decision comes from the system clock while every other decision comes
    // from `now` — half the label on one clock, half on another, and a caller's test
    // silently changes meaning at midnight on New Year's Eve.
    // @req FR:i18n/format.date.now
    it("elides the year for a date in the SUPPLIED now’s year, not the system clock’s", () => {
      // 2020 is not the system clock's year, so without `now` this would show it.
      expect(
        norm(
          formatDate(
            {
              start: new Date(Date.UTC(2020, 6, 1)),
              end: new Date(Date.UTC(2020, 6, 31)),
            },
            { timeZone: "UTC", now: new Date(Date.UTC(2020, 2, 4)) },
          ),
        ),
      ).toBe("Jul");
    });

    // @req FR:i18n/format.date.now
    it("shows the year for a date OUTSIDE the supplied now’s year, even when it is the system clock’s", () => {
      // The formatted range is in the system clock's own year, so the system-clock rule
      // would elide it; the supplied `now` is a different year, so it must be shown.
      const start = new Date(Date.UTC(utcYear, 6, 1));
      const end = new Date(Date.UTC(utcYear, 6, 31));
      expect(
        norm(
          formatDate(
            { start, end },
            { timeZone: "UTC", now: new Date(Date.UTC(utcYear - 3, 2, 4)) },
          ),
        ),
      ).toBe(`Jul ${utcYear}`);
    });

    // @req FR:i18n/format.date.now
    it("falls back to the system clock when now is omitted", () => {
      expect(
        norm(
          formatDate(
            {
              start: new Date(Date.UTC(utcYear, 6, 1)),
              end: new Date(Date.UTC(utcYear, 6, 31)),
            },
            { timeZone: "UTC" },
          ),
        ),
      ).toBe("Jul");
    });

    // @req FR:i18n/format.date.now
    it("applies to a SINGLE date as well as a range", () => {
      expect(
        norm(
          formatDate(new Date(Date.UTC(2020, 6, 13)), {
            timeZone: "UTC",
            now: new Date(Date.UTC(2020, 2, 4)),
          }),
        ),
      ).toBe("Jul 13");
    });
  });

  // @req FR:i18n/format.date.timezone
  it("defaults to UTC when timeZone is omitted, never the runtime local zone", () => {
    // 2026-08-02T00:00:00Z must read Aug 2 with NO timeZone option — an omitted zone
    // must never silently fall back to the runtime's local offset and shift the day.
    const utcMidnight = new Date("2026-08-02T00:00:00Z");
    expect(formatDate(utcMidnight, { style: "full" })).toBe("August 2, 2026");
  });

  // @req FR:i18n/format.date.timezone
  // @req FR:i18n/format.date.timezone.local
  it("opts into the runtime's local zone only via timeZone: 'local', not by omission", () => {
    // 'local' must resolve identically to the pre-flip default (the runtime's own zone via
    // Date getters) — distinct from BOTH an omitted timeZone (now UTC) and an explicit IANA
    // zone. Assert it against the Date getters directly so the assertion holds under any TZ
    // the suite happens to run in, rather than hardcoding an expected calendar day.
    const someInstant = new Date("2026-08-02T09:30:00Z");
    const localDay = someInstant.getDate();
    const out = formatDate(someInstant, { timeZone: "local" });
    expect(out).toContain(String(localDay));
  });

  // @req FR:i18n/format.date.timezone
  it("resolves the day field in the supplied time zone (cross-zone day shift)", () => {
    // 02:00 UTC on May 28 is still May 27 in any America zone (UTC-04 or earlier).
    // The day must shift to 27 in America/New_York and stay 28 in UTC.
    const earlyMorningUTC = new Date(Date.UTC(2020, 4, 28, 2));
    expect(
      formatDate(earlyMorningUTC, { style: "full", timeZone: "UTC" }),
    ).toBe("May 28, 2020");
    expect(
      formatDate(earlyMorningUTC, {
        style: "full",
        timeZone: "America/New_York",
      }),
    ).toBe("May 27, 2020");
  });

  // @req FR:i18n/format.date.timezone
  it("resolves the month and year fields in the supplied time zone (cross-zone year-end boundary)", () => {
    // 02:00 UTC on Jan 1, 2021 is Dec 31, 2020 in America/New_York. Year detection,
    // month detection, and the show-year rule must all agree with the supplied zone.
    const newYearUTC = new Date(Date.UTC(2021, 0, 1, 2));
    expect(formatDate(newYearUTC, { style: "full", timeZone: "UTC" })).toBe(
      "January 1, 2021",
    );
    expect(
      formatDate(newYearUTC, { style: "full", timeZone: "America/New_York" }),
    ).toBe("December 31, 2020");
  });

  // @req FR:i18n/format.date.timezone
  it("resolves whole-month boundary detection in the supplied time zone", () => {
    // 05:00 UTC Jan 1 is 00:00 EST Jan 1 — the first instant of January in NY.
    // 04:59 UTC Feb 1 is 23:59 EST Jan 31 — the last instant of January in NY.
    // In UTC these are NOT month-aligned; in America/New_York they ARE the whole of January.
    const start = new Date(Date.UTC(2024, 0, 1, 5));
    const end = new Date(Date.UTC(2024, 1, 1, 4, 59));
    // UTC zone: not whole-month → day-precision range
    expect(
      formatDate({ start, end }, { style: "full", timeZone: "UTC" }),
    ).toMatch(/Jan(uary)? 1.*Feb(ruary)? 1/);
    // America/New_York: zone-aware boundary detection sees the whole month and collapses
    expect(
      formatDate(
        { start, end },
        { style: "full", timeZone: "America/New_York" },
      ),
    ).toBe("January 2024");
  });

  // @req FR:i18n/format.date
  // @req FR:i18n/format.date.compact.month-span
  // @req FR:i18n/format.date.compact.quarter-span
  it("formats full-month and full-quarter spans within and across years", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 2, 1),
          end: new Date(thisYear, 4, 31),
        }),
      ),
    ).toBe("Mar - May");
    expect(
      norm(
        formatDate({ start: new Date(2020, 2, 1), end: new Date(2020, 4, 31) }),
      ),
    ).toBe("Mar - May 2020");
    expect(
      norm(
        formatDate({
          start: new Date(2020, 10, 1),
          end: new Date(2021, 1, 28),
        }),
      ),
    ).toBe("Nov 2020 - Feb 2021");
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 0, 1),
          end: new Date(thisYear, 5, 30),
        }),
      ),
    ).toBe("Q1-Q2");
    expect(
      norm(
        formatDate({ start: new Date(2020, 0, 1), end: new Date(2020, 5, 30) }),
      ),
    ).toBe("Q1-Q2 2020");
    expect(
      norm(
        formatDate({ start: new Date(2020, 9, 1), end: new Date(2021, 2, 31) }),
      ),
    ).toBe("Q4 2020-Q1 2021");
  });

  // @req FR:i18n/format.date
  // @req FR:i18n/format.date.compact.day-span
  // @req FR:i18n/format.date.compact.day-span-months
  // @req FR:i18n/format.date.compact.day-span-year
  it("formats day spans within a month, across months, and across years", () => {
    expect(
      norm(
        formatDate({ start: new Date(2020, 2, 5), end: new Date(2020, 2, 9) }),
      ),
    ).toBe("Mar 5 - 9, 2020");
    expect(
      norm(
        formatDate({ start: new Date(2020, 2, 28), end: new Date(2020, 3, 3) }),
      ),
    ).toBe("Mar 28 - Apr 3, 2020");
    expect(
      norm(
        formatDate({
          start: new Date(2020, 11, 28),
          end: new Date(2021, 0, 3),
        }),
      ),
    ).toBe("Dec 28, 2020 - Jan 3, 2021");
  });

  // @req FR:i18n/format.date
  // @req FR:i18n/format.date.compact.day
  it("collapses a range whose start and end are the same day", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 2, 15),
          end: new Date(thisYear, 2, 15),
        }),
      ),
    ).toBe("Mar 15");
    expect(
      norm(
        formatDate({
          start: new Date(2020, 2, 15),
          end: new Date(2020, 2, 15),
        }),
      ),
    ).toBe("Mar 15, 2020");
  });

  // @req FR:i18n/format.date
  // @req FR:i18n/format.date.inverted
  it("normalizes an inverted range so the earlier date is treated as the start", () => {
    expect(
      norm(
        formatDate({
          start: new Date(thisYear, 2, 9),
          end: new Date(thisYear, 2, 5),
        }),
      ),
    ).toBe("Mar 5 - 9");
  });

  // @req FR:i18n/format.date.fiscal
  // @req FR:i18n/format.date.fiscal.start
  // @req FR:i18n/format.date.fiscal.quarter
  it("treats a January fiscal start as aligned to the calendar year", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 1 });
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 0, 1), end: new Date(2024, 2, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("Q1 FY24");
  });

  // @req FR:i18n/format.date.fiscal
  // @req FR:i18n/format.date.fiscal.start
  // @req FR:i18n/format.date.fiscal.quarter-span
  it("formats a multi-quarter fiscal span within one fiscal year", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // FY starts July; Jul 1 2024 - Mar 31 2025 spans FQ1-FQ3 of FY25.
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 6, 1), end: new Date(2025, 2, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("Q1-Q3 FY25");
  });

  // @req FR:i18n/format.date.fiscal
  it("falls back to calendar formatting when a range does not align to fiscal periods", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // Partial month — not a whole fiscal period; must fall through to calendar.
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 6, 5), end: new Date(2024, 6, 20) },
          { fiscal: true },
        ),
      ),
    ).toBe("Jul 5 - 20, 2024");
  });

  // @req FR:i18n/format.date.fiscal
  it("falls back to calendar formatting for whole months that do not form a fiscal quarter", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // Jul-Aug 2024: two whole months, but not aligned to a fiscal quarter boundary.
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 6, 1), end: new Date(2024, 7, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("Jul - Aug 2024");
  });

  // @req FR:i18n/format.date.fiscal
  // @req FR:i18n/format.date.fiscal.start
  // @req FR:i18n/format.date.fiscal.quarter
  it("formats fiscal quarters when fiscal is requested and i18n.fiscalStart is set", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // Fiscal year starts July; Jul 1 - Sep 30 is FQ1.
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 6, 1), end: new Date(2024, 8, 30) },
          { fiscal: true },
        ),
      ),
    ).toBe("Q1 FY25");
  });

  // @req FR:i18n/format.date.fiscal
  // @req FR:i18n/format.date.fiscal.start
  // @req FR:i18n/format.date.fiscal.year
  it("collapses a full fiscal-year span to FY## rather than FQ1-FQ4 FY##", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 2 });
    // FY starts Feb; Feb 1 2026 - Jan 31 2027 spans the full FY27.
    expect(
      norm(
        formatDate(
          { start: new Date(2026, 1, 1), end: new Date(2027, 0, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("FY27");
  });

  // @req FR:i18n/format.date.fiscal
  it("formats a multi-quarter fiscal span crossing a fiscal-year boundary", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // FY starts July. Apr 1 2025 (Q4 FY25) - Mar 31 2026 (Q3 FY26): 4 trailing
    // fiscal quarters ("Last 4 fiscal quarters") straddling the FY25/FY26 boundary.
    expect(
      norm(
        formatDate(
          { start: new Date(2025, 3, 1), end: new Date(2026, 2, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("Q4 FY25-Q3 FY26");
  });

  // @req FR:i18n/format.date.fiscal
  it("collapses a Q1-to-Q4 span crossing fiscal years to FY##-FY##", () => {
    loadConfig({ "i18n.region": "en-US", "i18n.fiscalStart": 7 });
    // FY starts July. Jul 1 2024 (Q1 FY25) - Jun 30 2026 (Q4 FY26): two full
    // consecutive fiscal years.
    expect(
      norm(
        formatDate(
          { start: new Date(2024, 6, 1), end: new Date(2026, 5, 30) },
          { fiscal: true },
        ),
      ),
    ).toBe("FY25-FY26");
  });

  // @req FR:i18n/format.date.fiscal
  it("falls back to calendar formatting when fiscal is requested but fiscalStart is unset", () => {
    loadConfig({ "i18n.region": "en-US" });
    expect(
      norm(
        formatDate(
          { start: new Date(thisYear, 0, 1), end: new Date(thisYear, 2, 31) },
          { fiscal: true },
        ),
      ),
    ).toBe("Q1");
  });
});

// @req FR:i18n/format.@function.elapsed
// @req FR:i18n/format.elapsed
describe("formatElapsed", () => {
  const now = new Date("2026-09-25T12:00:00Z");
  const ago = (ms: number): string =>
    formatElapsed(new Date(now.getTime() - ms), { now });

  it("names the largest whole unit, from seconds up to weeks", () => {
    expect(ago(45_000)).toBe("45s");
    expect(ago(2 * 60_000)).toBe("2m");
    expect(ago(3 * 3_600_000)).toBe("3h");
    expect(ago(4 * 86_400_000)).toBe("4d");
    expect(ago(5 * 7 * 86_400_000)).toBe("5w");
  });

  // A unit boundary must round DOWN — 119 seconds is "1m", never "2m".
  it("floors to the unit rather than rounding up to the next one", () => {
    expect(ago(119_000)).toBe("1m");
    expect(ago(59_000)).toBe("59s");
  });

  // @req FR:i18n/format.elapsed.floor
  it("reads as zero seconds for an instant that has not elapsed yet", () => {
    expect(ago(0)).toBe("0s");
    // A device clock correction can put the stamp in the future; never negative.
    expect(ago(-5_000)).toBe("0s");
  });

  // @req FR:i18n/format.elapsed.units
  it("takes the abbreviation from the locale, not a hardcoded letter", () => {
    loadConfig({ "i18n.region": "de-DE" });
    _resetRegionCacheForTests();
    // German narrows minutes to "Min." — the point is that it is NOT the English "m".
    expect(ago(2 * 60_000)).not.toBe("2m");
    expect(ago(2 * 60_000)).toContain("2");
  });

  // Nothing pinned the clock: the default `now` is the real one, so a stamp taken
  // moments ago still reads in seconds.
  it("measures against the current time when none is supplied", () => {
    expect(formatElapsed(new Date())).toBe("0s");
  });
});
