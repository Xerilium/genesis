import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { FrozenClock } from "../test/frozen-clock.js";
import { EMPTY_CELL_LABEL_EN } from "./format.js";
import { FIXTURE_YEAR, TestI18n } from "./test/test-i18n.js";

FrozenClock.freeze(FIXTURE_YEAR);

let t: TestI18n;

beforeEach(() => {
  t = TestI18n.create({ "i18n.region": "en-US" });
});

describe("region resolution", () => {
  // @req FR:i18n/format.region
  it("falls back to en-US when i18n.region is unset", () => {
    t.load({});
    // de-DE would group as "1.234.567"; the en-US fallback groups with commas.
    expect(t.format.formatNumber(12345)).toBe("12,345");
  });
});

describe("formatter interface", () => {
  // @req FR:i18n/format.@api.date
  it("exposes formatDate with its documented signature", () => {
    expect(typeof t.format.formatDate(new Date())).toBe("string");
    expect(
      typeof t.format.formatDate({ start: new Date(), end: new Date() }),
    ).toBe("string");
  });

  // @req FR:i18n/format.@api.number
  it("exposes formatNumber with its documented signature", () => {
    expect(typeof t.format.formatNumber(1, { precision: 2 })).toBe("string");
  });

  // @req FR:i18n/format.number.non-finite
  it("shows the empty-cell dash for a non-finite value, with no symbol or suffix", () => {
    expect(EMPTY_CELL_LABEL_EN).toBe("--");
    for (const value of [NaN, Infinity, -Infinity]) {
      expect(t.format.formatNumber(value)).toBe("--");
      expect(t.format.formatNumber(value, { precision: 2 })).toBe("--");
    }
  });

  /**
   * @req FR:i18n/format.number.non-finite
   */
  it("shows the language's own empty-cell placeholder for a non-finite value", async () => {
    await t.i18n.init({ en: { Common: { emptyCell: "—" } } });
    expect(t.format.formatNumber(NaN)).toBe("—");
    expect(t.format.formatPercent(-Infinity)).toBe("—");
  });

  // @req FR:i18n/format.@api.percent
  it("exposes formatPercent with its documented signature", () => {
    expect(typeof t.format.formatPercent(0.4, { precision: 1 })).toBe("string");
  });
});

describe("formatPercent", () => {
  // @req FR:i18n/format.percent
  // @req FR:i18n/format.percent.precision
  it("formats a fraction as a whole percent by default", () => {
    expect(t.format.formatPercent(0.4)).toBe("40%");
    expect(t.format.formatPercent(1)).toBe("100%");
    expect(t.format.formatPercent(0)).toBe("0%");
  });

  // @req FR:i18n/format.percent
  it("rounds to whole percents rather than truncating", () => {
    expect(t.format.formatPercent(0.396)).toBe("40%");
  });

  // @req FR:i18n/format.percent
  // @req FR:i18n/format.percent.precision
  it("renders exactly `precision` decimals when supplied", () => {
    expect(t.format.formatPercent(0.396, { precision: 1 })).toBe("39.6%");
    expect(t.format.formatPercent(0.4, { precision: 2 })).toBe("40.00%");
  });

  // @req FR:i18n/format.percent
  it("formats a negative share with the locale sign", () => {
    expect(t.format.formatPercent(-0.12)).toBe("-12%");
  });

  // @req FR:i18n/format.percent
  it("places the percent sign per the regional locale, not a hardcoded suffix", () => {
    // tr-TR renders the percent sign BEFORE the number ("%40") — the exact case a
    // hand-assembled `${n}%` gets wrong.
    t.load({ "i18n.region": "tr-TR" });
    expect(t.format.formatPercent(0.4)).toBe("%40");
  });

  /**
   * @req FR:i18n/format.number.non-finite
   */
  it("shows the empty-cell dash for a non-finite share, with no percent sign", () => {
    const dash = { value: "--", sign: "", signPosition: "Suffix" };
    expect(t.format.formatPercent(NaN)).toBe("--");
    expect(t.format.formatPercent(Infinity)).toBe("--");
    expect(t.format.formatPercentParts(-Infinity)).toEqual(dash);
    t.load({ "i18n.region": "tr-TR" });
    expect(t.format.formatPercentParts(NaN)).toEqual(dash);
    expect(t.format.formatPercent(Infinity)).toBe("--");
  });
});

// A difference of two equal sums leaves floating-point residue (-8.8e-13); it is zero,
// not a sub-cent loss, and no rounded figure ever carries a sign it does not show.
describe("float noise and negative zero", () => {
  // @req FR:i18n/format.number.noise
  it("formats floating-point residue as zero", () => {
    expect(t.format.formatNumber(-8.8e-13)).toBe("0");
    expect(t.format.formatPercent(-1.25e-14)).toBe("0%");
  });

  // @req FR:i18n/format.number.negative-zero
  it("drops the sign from a negative value that rounds to zero", () => {
    expect(t.format.formatPercent(-0.001)).toBe("0%");
    expect(t.format.formatPercent(-0.00001, { precision: 2 })).toBe("0.00%");
    expect(t.format.formatNumber(-0.001, { precision: 2 })).toBe("0.00");
    expect(t.format.formatPercent(-0.5)).toBe("-50%");
  });
});

describe("formatNumber", () => {
  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.ranges.small
  it("formats values below 1,000 with up to 2 decimals", () => {
    expect(t.format.formatNumber(12.5)).toBe("12.5");
    expect(t.format.formatNumber(123.45)).toBe("123.45");
    expect(t.format.formatNumber(999.99)).toBe("999.99");
  });

  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.ranges.grouped
  it("formats values below 100,000 grouped with no decimals", () => {
    expect(t.format.formatNumber(12345)).toBe("12,345");
    expect(t.format.formatNumber(99999)).toBe("99,999");
  });

  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.ranges.compact
  it("formats thousands with a K suffix", () => {
    expect(t.format.formatNumber(123456)).toBe("123.5K");
    expect(t.format.formatNumber(999499)).toBe("999.5K");
  });

  // @req FR:i18n/format.number.ranges
  // @req FR:i18n/format.number.ranges.compact
  it("formats millions with M, billions with B, trillions with T, quadrillions with Q", () => {
    expect(t.format.formatNumber(1234567)).toBe("1.23M");
    expect(t.format.formatNumber(12345678)).toBe("12.3M");
    expect(t.format.formatNumber(1234567890)).toBe("1.23B");
    expect(t.format.formatNumber(12345678901)).toBe("12.3B");
    expect(t.format.formatNumber(1234567890123)).toBe("1.23T");
    expect(t.format.formatNumber(12345678901234)).toBe("12.3T");
    expect(t.format.formatNumber(1.234e15)).toBe("1.23Q");
    expect(t.format.formatNumber(1.234e16)).toBe("12.3Q");
  });

  // @req FR:i18n/format.number.ranges
  it("keeps every rendered value within 5 digits (separators, decimal point, sign excluded)", () => {
    for (const v of [999.99, 99999, 999499, 9999999, 999999999]) {
      const digits = t.format.formatNumber(v).replace(/[^0-9]/g, "").length;
      expect(digits).toBeLessThanOrEqual(5);
    }
  });

  // @req FR:i18n/format.number.ranges
  it("clamps values at or beyond the largest range to the Q suffix", () => {
    expect(t.format.formatNumber(1e18)).toBe("1,000Q");
  });

  // @req FR:i18n/format.number.rounding
  it("rounds before range selection and promotes to the higher range", () => {
    expect(t.format.formatNumber(99999.6)).toBe("100K");
    expect(t.format.formatNumber(999950)).toBe("1M");
  });

  // @req FR:i18n/format.number.sign
  it("renders the negative sign outside the width budget", () => {
    expect(t.format.formatNumber(-12345)).toBe("-12,345");
    expect(t.format.formatNumber(-1234567)).toBe("-1.23M");
  });

  // @req FR:i18n/format.number.small
  it("renders values between 0 and 0.01 as <0.01", () => {
    expect(t.format.formatNumber(0.001)).toBe("<0.01");
    expect(t.format.formatNumber(0.009)).toBe("<0.01");
  });

  // @req FR:i18n/format.number.decimals
  it("omits decimals that would render as .0 or .00", () => {
    expect(t.format.formatNumber(12.0)).toBe("12");
    expect(t.format.formatNumber(1000000)).toBe("1M");
    expect(t.format.formatNumber(0)).toBe("0");
  });

  // @req FR:i18n/format.number.precise
  // @req FR:i18n/format.number.precise.no-compact
  it("renders exactly the requested precision and bypasses the compact rule", () => {
    expect(t.format.formatNumber(1.2345, { precision: 4 })).toBe("1.2345");
    expect(t.format.formatNumber(0.001, { precision: 4 })).toBe("0.0010");
  });
});

describe("formatDate", () => {
  const thisYear = FIXTURE_YEAR;

  // Intl range formatting uses CLDR punctuation: narrow/thin spaces and an en-dash.
  // Normalize to ASCII so assertions pin structure, not CLDR glyph choices.
  const norm = (str: string): string =>
    str.replace(/[\u202f\u2009]/g, " ").replace(/\u2013/g, "-");

  // @req FR:i18n/format.date.compact
  it("formats a single day in the current year without a year", () => {
    expect(t.format.formatDate(new Date(Date.UTC(thisYear, 2, 5)))).toBe(
      "Mar 5",
    );
  });

  // @req FR:i18n/format.date.compact
  it("formats a single day in another year with the year", () => {
    expect(t.format.formatDate(new Date(Date.UTC(2020, 2, 5)))).toBe(
      "Mar 5, 2020",
    );
  });

  // @req FR:i18n/format.date.compact
  it("formats a day span within one month", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 2, 5)),
          end: new Date(Date.UTC(thisYear, 2, 9)),
        }),
      ),
    ).toBe("Mar 5 - 9");
  });

  // @req FR:i18n/format.date.compact
  it("formats a day span across months", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 2, 28)),
          end: new Date(Date.UTC(thisYear, 3, 3)),
        }),
      ),
    ).toBe("Mar 28 - Apr 3");
  });

  // @req FR:i18n/format.date.compact
  it("formats one full month", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 2, 1)),
          end: new Date(Date.UTC(thisYear, 2, 31)),
        }),
      ),
    ).toBe("Mar");
  });

  // @req FR:i18n/format.date.compact
  it("formats one full quarter", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 0, 1)),
          end: new Date(Date.UTC(thisYear, 2, 31)),
        }),
      ),
    ).toBe("Q1");
  });

  // @req FR:i18n/format.date.compact
  it("formats one full year", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 0, 1)),
          end: new Date(Date.UTC(2020, 11, 31)),
        }),
      ),
    ).toBe("2020");
  });

  // @req FR:i18n/format.date.compact
  it("formats a full-year span", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 0, 1)),
          end: new Date(Date.UTC(2022, 11, 31)),
        }),
      ),
    ).toBe("2020-2022");
  });

  // @req FR:i18n/format.date.compact
  it("shows the year for a single full month or quarter outside the current year", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 2, 1)),
          end: new Date(Date.UTC(2020, 2, 31)),
        }),
      ),
    ).toBe("Mar 2020");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 0, 1)),
          end: new Date(Date.UTC(2020, 2, 31)),
        }),
      ),
    ).toBe("Q1 2020");
  });

  // @req FR:i18n/format.date.compact
  it("formats full-month and full-quarter spans within and across years", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 2, 1)),
          end: new Date(Date.UTC(thisYear, 4, 31)),
        }),
      ),
    ).toBe("Mar - May");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 2, 1)),
          end: new Date(Date.UTC(2020, 4, 31)),
        }),
      ),
    ).toBe("Mar - May 2020");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 10, 1)),
          end: new Date(Date.UTC(2021, 1, 28)),
        }),
      ),
    ).toBe("Nov 2020 - Feb 2021");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 0, 1)),
          end: new Date(Date.UTC(thisYear, 5, 30)),
        }),
      ),
    ).toBe("Q1-Q2");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 0, 1)),
          end: new Date(Date.UTC(2020, 5, 30)),
        }),
      ),
    ).toBe("Q1-Q2 2020");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 9, 1)),
          end: new Date(Date.UTC(2021, 2, 31)),
        }),
      ),
    ).toBe("Q4 2020-Q1 2021");
  });

  // @req FR:i18n/format.date.compact
  it("formats day spans within a month, across months, and across years", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 2, 5)),
          end: new Date(Date.UTC(2020, 2, 9)),
        }),
      ),
    ).toBe("Mar 5 - 9, 2020");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 2, 28)),
          end: new Date(Date.UTC(2020, 3, 3)),
        }),
      ),
    ).toBe("Mar 28 - Apr 3, 2020");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 11, 28)),
          end: new Date(Date.UTC(2021, 0, 3)),
        }),
      ),
    ).toBe("Dec 28, 2020 - Jan 3, 2021");
  });

  // @req FR:i18n/format.date.compact
  it("collapses a range whose start and end are the same day", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 2, 15)),
          end: new Date(Date.UTC(thisYear, 2, 15)),
        }),
      ),
    ).toBe("Mar 15");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 2, 15)),
          end: new Date(Date.UTC(2020, 2, 15)),
        }),
      ),
    ).toBe("Mar 15, 2020");
  });

  // @req FR:i18n/format.date.compact
  // @req FR:i18n/format.date.inverted
  it("normalizes an inverted range so the earlier date is treated as the start", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 2, 9)),
          end: new Date(Date.UTC(thisYear, 2, 5)),
        }),
      ),
    ).toBe("Mar 5 - 9");
  });

  describe("style: 'full'", () => {
    // @req FR:i18n/format.date.full
    it("renders a full month name and the year for a single day in the current year", () => {
      expect(
        t.format.formatDate(new Date(Date.UTC(thisYear, 4, 28)), {
          style: "full",
        }),
      ).toBe(`May 28, ${thisYear}`);
    });

    // @req FR:i18n/format.date.full
    it("renders a full month name and the year for a single day in another year", () => {
      expect(
        t.format.formatDate(new Date(Date.UTC(2020, 2, 5)), { style: "full" }),
      ).toBe("March 5, 2020");
    });

    // @req FR:i18n/format.date.full
    it("renders a full-name day span within one month with the year", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 2, 5)),
              end: new Date(Date.UTC(thisYear, 2, 9)),
            },
            { style: "full" },
          ),
        ),
      ).toBe(`March 5 - 9, ${thisYear}`);
    });

    // @req FR:i18n/format.date.full
    it("renders a full month period with the year", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 2, 1)),
              end: new Date(Date.UTC(thisYear, 2, 31)),
            },
            { style: "full" },
          ),
        ),
      ).toBe(`March ${thisYear}`);
    });

    // @req FR:i18n/format.date.full
    it("renders a full-month span with the year", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 2, 1)),
              end: new Date(Date.UTC(thisYear, 4, 31)),
            },
            { style: "full" },
          ),
        ),
      ).toBe(`March - May ${thisYear}`);
    });

    // @req FR:i18n/format.date.full
    it("keeps the bare-year form for a full calendar year", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 0, 1)),
              end: new Date(Date.UTC(thisYear, 11, 31)),
            },
            { style: "full" },
          ),
        ),
      ).toBe(`${thisYear}`);
    });

    // @req FR:i18n/format.date.full
    it("keeps the Q# marker but forces the year for a full quarter in the current year", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 0, 1)),
              end: new Date(Date.UTC(thisYear, 2, 31)),
            },
            { style: "full" },
          ),
        ),
      ).toBe(`Q1 ${thisYear}`);
    });
  });

  describe("periodYear", () => {
    // @req FR:i18n/format.date.period-year
    it("shows the year on a current-year full month, keeping the SHORT month name", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 6, 1)),
              end: new Date(Date.UTC(thisYear, 6, 31)),
            },
            { periodYear: true },
          ),
        ),
      ).toBe(`Jul ${thisYear}`);
    });

    // @req FR:i18n/format.date.period-year
    it("shows the year on a current-year full-month span", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 2, 1)),
              end: new Date(Date.UTC(thisYear, 4, 31)),
            },
            { periodYear: true },
          ),
        ),
      ).toBe(`Mar - May ${thisYear}`);
    });

    // @req FR:i18n/format.date.period-year
    it("shows the year on a current-year full quarter", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 6, 1)),
              end: new Date(Date.UTC(thisYear, 8, 30)),
            },
            { periodYear: true },
          ),
        ),
      ).toBe(`Q3 ${thisYear}`);
    });

    // @req FR:i18n/format.date.period-year
    it("shows the year on a current-year full-quarter span", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 0, 1)),
              end: new Date(Date.UTC(thisYear, 5, 30)),
            },
            { periodYear: true },
          ),
        ),
      ).toBe(`Q1-Q2 ${thisYear}`);
    });

    // @req FR:i18n/format.date.period-year
    it("keeps the bare-year form for a full calendar year (already names its period)", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 0, 1)),
              end: new Date(Date.UTC(thisYear, 11, 31)),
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
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 6, 1)),
              end: new Date(Date.UTC(thisYear, 6, 13)),
            },
            { periodYear: true },
          ),
        ),
      ).toBe("Jul 1 - 13");
    });

    // @req FR:i18n/format.date.period-year.day-spans
    it("leaves a single day unchanged", () => {
      expect(
        t.format.formatDate(new Date(Date.UTC(thisYear, 6, 13)), {
          periodYear: true,
        }),
      ).toBe("Jul 13");
    });

    // @req FR:i18n/format.date.period-year
    it("is a no-op when the period already falls outside the current year", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(2020, 6, 1)),
              end: new Date(Date.UTC(2020, 6, 31)),
            },
            { periodYear: true },
          ),
        ),
      ).toBe(
        norm(
          t.format.formatDate({
            start: new Date(Date.UTC(2020, 6, 1)),
            end: new Date(Date.UTC(2020, 6, 31)),
          }),
        ),
      );
    });

    // @req FR:i18n/format.date.period-year.default
    it("defaults to off — an unset option leaves every label identical to compact", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 6, 1)),
              end: new Date(Date.UTC(thisYear, 6, 31)),
            },
            {},
          ),
        ),
      ).toBe("Jul");
    });
  });

  describe("now", () => {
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
          t.format.formatDate(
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
      const start = new Date(Date.UTC(thisYear, 6, 1));
      const end = new Date(Date.UTC(thisYear, 6, 31));
      expect(
        norm(
          t.format.formatDate(
            { start, end },
            { timeZone: "UTC", now: new Date(Date.UTC(thisYear - 3, 2, 4)) },
          ),
        ),
      ).toBe(`Jul ${thisYear}`);
    });

    // @req FR:i18n/format.date.now
    it("falls back to the system clock when now is omitted", () => {
      expect(
        norm(
          t.format.formatDate(
            {
              start: new Date(Date.UTC(thisYear, 6, 1)),
              end: new Date(Date.UTC(thisYear, 6, 31)),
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
          t.format.formatDate(new Date(Date.UTC(2020, 6, 13)), {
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
    expect(t.format.formatDate(utcMidnight, { style: "full" })).toBe(
      "August 2, 2026",
    );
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
    const out = t.format.formatDate(someInstant, { timeZone: "local" });
    expect(out).toContain(String(localDay));
  });

  // @req FR:i18n/format.date.timezone
  it("resolves the day field in the supplied time zone (cross-zone day shift)", () => {
    // 02:00 UTC on May 28 is still May 27 in any America zone (UTC-04 or earlier).
    // The day must shift to 27 in America/New_York and stay 28 in UTC.
    const earlyMorningUTC = new Date(Date.UTC(2020, 4, 28, 2));
    expect(
      t.format.formatDate(earlyMorningUTC, { style: "full", timeZone: "UTC" }),
    ).toBe("May 28, 2020");
    expect(
      t.format.formatDate(earlyMorningUTC, {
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
    expect(
      t.format.formatDate(newYearUTC, { style: "full", timeZone: "UTC" }),
    ).toBe("January 1, 2021");
    expect(
      t.format.formatDate(newYearUTC, {
        style: "full",
        timeZone: "America/New_York",
      }),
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
      t.format.formatDate({ start, end }, { style: "full", timeZone: "UTC" }),
    ).toMatch(/Jan(uary)? 1.*Feb(ruary)? 1/);
    // America/New_York: zone-aware boundary detection sees the whole month and collapses
    expect(
      t.format.formatDate(
        { start, end },
        { style: "full", timeZone: "America/New_York" },
      ),
    ).toBe("January 2024");
  });

  // @req FR:i18n/format.date
  it("formats full-month and full-quarter spans within and across years", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 2, 1)),
          end: new Date(Date.UTC(thisYear, 4, 31)),
        }),
      ),
    ).toBe("Mar - May");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 2, 1)),
          end: new Date(Date.UTC(2020, 4, 31)),
        }),
      ),
    ).toBe("Mar - May 2020");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 10, 1)),
          end: new Date(Date.UTC(2021, 1, 28)),
        }),
      ),
    ).toBe("Nov 2020 - Feb 2021");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 0, 1)),
          end: new Date(Date.UTC(thisYear, 5, 30)),
        }),
      ),
    ).toBe("Q1-Q2");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 0, 1)),
          end: new Date(Date.UTC(2020, 5, 30)),
        }),
      ),
    ).toBe("Q1-Q2 2020");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 9, 1)),
          end: new Date(Date.UTC(2021, 2, 31)),
        }),
      ),
    ).toBe("Q4 2020-Q1 2021");
  });

  // @req FR:i18n/format.date
  it("formats day spans within a month, across months, and across years", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 2, 5)),
          end: new Date(Date.UTC(2020, 2, 9)),
        }),
      ),
    ).toBe("Mar 5 - 9, 2020");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 2, 28)),
          end: new Date(Date.UTC(2020, 3, 3)),
        }),
      ),
    ).toBe("Mar 28 - Apr 3, 2020");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 11, 28)),
          end: new Date(Date.UTC(2021, 0, 3)),
        }),
      ),
    ).toBe("Dec 28, 2020 - Jan 3, 2021");
  });

  // @req FR:i18n/format.date
  it("collapses a range whose start and end are the same day", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 2, 15)),
          end: new Date(Date.UTC(thisYear, 2, 15)),
        }),
      ),
    ).toBe("Mar 15");
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(2020, 2, 15)),
          end: new Date(Date.UTC(2020, 2, 15)),
        }),
      ),
    ).toBe("Mar 15, 2020");
  });

  // @req FR:i18n/format.date
  // @req FR:i18n/format.date.inverted
  it("normalizes an inverted range so the earlier date is treated as the start", () => {
    expect(
      norm(
        t.format.formatDate({
          start: new Date(Date.UTC(thisYear, 2, 9)),
          end: new Date(Date.UTC(thisYear, 2, 5)),
        }),
      ),
    ).toBe("Mar 5 - 9");
  });

  // @req FR:i18n/format.date.digits
  it("renders year and quarter numbers in the region's own digits", () => {
    t.load({ "i18n.region": "ar-EG" });
    const utc = (y: number, m: number, d: number): Date =>
      new Date(Date.UTC(y, m, d));
    expect(
      t.format.formatDate({ start: utc(2026, 0, 1), end: utc(2026, 11, 31) }),
    ).toBe("٢٠٢٦");
    expect(
      t.format.formatDate({ start: utc(2025, 0, 1), end: utc(2026, 11, 31) }),
    ).toBe("٢٠٢٥-٢٠٢٦");
    expect(
      t.format.formatDate({ start: utc(2020, 3, 1), end: utc(2020, 5, 30) }),
    ).toBe("Q٢ ٢٠٢٠");
  });
});

describe("formatElapsed", () => {
  const now = new Date("2026-09-25T12:00:00Z");
  const ago = (ms: number): string =>
    t.format.formatElapsed(new Date(now.getTime() - ms), { now });

  // @req FR:i18n/format.@api.elapsed
  // @req FR:i18n/format.elapsed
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
    t.load({ "i18n.region": "de-DE" });
    // German narrows minutes to "Min." — the point is that it is NOT the English "m".
    expect(ago(2 * 60_000)).not.toBe("2m");
    expect(ago(2 * 60_000)).toContain("2");
  });

  // Nothing pinned the clock: the default `now` is the real one, so a stamp taken
  // moments ago still reads in seconds.
  // @req FR:i18n/format.elapsed.now
  it("measures against the current time when none is supplied", () => {
    expect(t.format.formatElapsed(new Date())).toBe("0s");
  });
});

describe("formatTime", () => {
  const at = new Date("2026-09-25T14:05:09Z");

  // @req FR:i18n/format.@api.time
  // @req FR:i18n/format.time
  it("renders hours and minutes in the configured region", () => {
    expect(t.format.formatTime(at, { timeZone: "UTC" })).toBe("2:05 PM UTC");
    t.load({ "i18n.region": "de-DE" });
    expect(t.format.formatTime(at)).toBe("14:05 UTC");
  });

  // @req FR:i18n/format.time
  it("follows the region's own pattern for a single-digit hour", () => {
    const morning = new Date("2026-09-25T09:05:09Z");
    expect(t.format.formatTime(morning)).toBe("9:05 AM UTC");
    t.load({ "i18n.region": "de-DE" });
    expect(t.format.formatTime(morning)).toBe("09:05 UTC");
    expect(t.format.formatTime(morning, { withSeconds: true })).toBe(
      "09:05:09 UTC",
    );
  });

  // @req FR:i18n/format.time
  it("adds seconds only when asked", () => {
    expect(t.format.formatTime(at, { withSeconds: true })).toBe(
      "2:05:09 PM UTC",
    );
  });

  // @req FR:i18n/format.time.timezone
  it("resolves in UTC by default and in the supplied zone otherwise", () => {
    expect(t.format.formatTime(at, { timeZone: "America/New_York" })).toBe(
      "10:05 AM EDT",
    );
    const local = at.toLocaleTimeString("en-US", { timeStyle: "short" });
    expect(t.format.formatTime(at, { timeZone: "local" })).toBe(local);
  });

  // @req FR:i18n/format.time.zone-marker
  it("labels every non-local time with its zone and leaves local unlabeled", () => {
    expect(t.format.formatTime(at)).toMatch(/ UTC$/);
    expect(t.format.formatTime(at, { timeZone: "local" })).not.toMatch(
      /UTC|GMT/,
    );
  });
});

describe("formatDate — Mmm month names", () => {
  const sep = new Date(Date.UTC(2025, 8, 1));
  const jul = new Date(Date.UTC(2025, 6, 1));
  const at = (region: string, d: Date) => {
    t.load({ "i18n.region": region });
    return t.format.formatDate({
      start: d,
      end: new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)),
    });
  };
  afterEach(() => t.load({ "i18n.region": "en-US" }));

  // @req FR:i18n/format.date.mmm
  it("cuts a longer short name to three characters with no period", () => {
    expect(at("de-DE", sep)).toBe("Sep 2025");
    expect(at("en-GB", sep)).toBe("Sep 2025");
    expect(at("es-ES", sep)).toMatch(/^sep\b/);
  });

  // @req FR:i18n/format.date.mmm
  it("leaves a name already three characters or fewer", () => {
    expect(at("ja-JP", sep)).toContain("9月");
    expect(at("en-US", jul)).toBe("Jul 2025");
  });

  // @req FR:i18n/format.date.mmm.native
  it("keeps French's own names, where June and July would both read 'jui'", () => {
    expect(at("fr-FR", jul)).toContain("juil.");
  });

  // @req FR:i18n/format.date.mmm.native
  it("keeps Arabic month names whole", () => {
    expect(at("ar-EG", sep)).toContain(
      new Intl.DateTimeFormat("ar-EG", {
        month: "short",
        timeZone: "UTC",
      }).format(sep),
    );
  });
});
