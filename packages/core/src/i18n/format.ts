import type { Context } from "../context/context.js";
import { Slots } from "../context/slots.js";
import { I18nSlots } from "./slots.js";

// RTL note: the `Intl`-produced outputs below are CLDR-correct for any locale, but the
// custom-assembled markers (compact suffixes K/M/B/T/Q, `Q#`, the `<0.01` marker) bypass
// Intl and mix digits/punctuation with locale text -- scrambled when embedded directly in
// RTL prose. The RETURNED STRING stays plain on purpose (a raw value round-trips through
// CSV/spreadsheet export and other non-visual consumers, where an invisible Unicode
// isolation mark would be a corrupted cell, not a rendering fix), so isolation is applied
// at the RENDER site instead -- wrap the value in `<bdi>` (or `unicode-bidi: isolate`)
// where it's actually painted into RTL-capable prose.

const REGION_KEY = "i18n.region";
const DEFAULT_REGION = "en-US";
const SOURCE = "I18n";

interface DateRange {
  start: Date;
  end: Date;
}

interface NumberOptions {
  precision?: number;
}

interface PercentOptions extends NumberOptions {
  // An UPPER bound on decimals rather than an exact count: trailing zero decimals are
  // dropped, so `19%` and `19.43%` can share one call. `precision` wins when both are set.
  maxPrecision?: number;
}

interface DateOptions {
  // `full` upgrades the compact label to full month names with the year always shown.
  style?: "compact" | "full";
  // Year context for a FULL-CALENDAR-PERIOD label only (a whole month/quarter/year) —
  // `Jul 2026`, not a bare `Jul`. Orthogonal to `style`: the month name stays
  // short. Day-span and single-day labels are untouched (they already name their period).
  // For a surface that renders ONE period label; a surface repeating many labels of the
  // same granularity (a chart axis) leaves it unset.
  periodYear?: boolean;
  // The instant that counts as "now" when deciding whether a label may ELIDE its year;
  // defaults to the Context clock. A caller that already resolved its window against an
  // injected clock passes the SAME instant here, so the whole label derives from one
  // clock — otherwise the year appears or disappears on its own schedule and the
  // caller's `now` is only half honoured.
  now?: Date;
  // IANA zone the date fields resolve in; defaults to UTC, so an omitted zone never silently
  // shifts an absolute instant's calendar day off the runtime's local offset. Pass `'local'`
  // to explicitly opt into the runtime's own zone (a wall-clock timestamp like "last
  // updated", not an absolute instant an upstream system produced).
  timeZone?: string;
}

// The compact width budget, in significant DIGITS. Separators and the sign are free —
// `41,871` is 6 characters but 5 digits, and `999.99` likewise.
// @req FR:i18n/format.number
const DIGIT_BUDGET = 5;

type CompactRange = {
  ceiling: number;
  divisor: number;
  decimals: number;
  suffix: string;
};

// The exact-value range renders a value at full precision, so its ceiling is whatever keeps
// the render inside the digit budget: the integer part may occupy at most
// `DIGIT_BUDGET - decimals` digits (2 decimals → below 1,000 → `999.99`, 5 digits).
// @req FR:i18n/format.number.ranges
// @req FR:i18n/format.number.ranges.small
function exactRange(decimals: number): CompactRange {
  return {
    ceiling: 10 ** (DIGIT_BUDGET - decimals),
    divisor: 1,
    decimals,
    suffix: "",
  };
}

// Compact ranges ordered ascending; the first whose ceiling exceeds the value wins. The
// exact-value range is prepended by `rangesFor` — this table is everything above it.
// @req FR:i18n/format.number.ranges
// @req FR:i18n/format.number.ranges.grouped
// @req FR:i18n/format.number.ranges.compact
const COMPACT_RANGES: CompactRange[] = [
  { ceiling: 1e5, divisor: 1, decimals: 0, suffix: "" },
  { ceiling: 1e6, divisor: 1e3, decimals: 1, suffix: "K" },
  { ceiling: 1e7, divisor: 1e6, decimals: 2, suffix: "M" },
  { ceiling: 1e9, divisor: 1e6, decimals: 1, suffix: "M" },
  { ceiling: 1e10, divisor: 1e9, decimals: 2, suffix: "B" },
  { ceiling: 1e12, divisor: 1e9, decimals: 1, suffix: "B" },
  { ceiling: 1e13, divisor: 1e12, decimals: 2, suffix: "T" },
  { ceiling: 1e15, divisor: 1e12, decimals: 1, suffix: "T" },
  { ceiling: 1e16, divisor: 1e15, decimals: 2, suffix: "Q" },
  { ceiling: 1e18, divisor: 1e15, decimals: 1, suffix: "Q" },
];

// The full ascending range list: the exact-value range, then the compact ranges.
function rangesFor(decimals: number): CompactRange[] {
  return [exactRange(decimals), ...COMPACT_RANGES];
}

// Select the compact range by the value AFTER rounding, so rounding can promote to a higher range.
// @req FR:i18n/format.number.rounding
function selectRange(magnitude: number, ranges: CompactRange[]): CompactRange {
  for (const range of ranges) {
    const scaled = magnitude / range.divisor;
    const rounded = Number(scaled.toFixed(range.decimals));
    if (rounded * range.divisor < range.ceiling) return range;
  }
  return ranges[ranges.length - 1]!;
}

const DEFAULT_DECIMALS = 2;

/**
 * Below this magnitude a value is floating-point residue (a difference of two equal sums
 * lands near 1e-13), never a real amount, so it formats as zero.
 */
const FLOAT_NOISE = 1e-9;

// @req FR:i18n/format.number.noise
function denoise(value: number): number {
  return Math.abs(value) < FLOAT_NOISE ? 0 : value;
}

/**
 * Intl sign handling for every rounded path: a negative that rounds to zero shows no sign.
 * Typed locally because `negative` postdates the ES2022 Intl typings.
 *
 * @req FR:i18n/format.number.negative-zero
 */
const NO_NEGATIVE_ZERO = {
  signDisplay: "negative",
} as unknown as Intl.NumberFormatOptions;

/**
 * The English empty-cell dash: the one literal every surface falls back to when i18n has
 * not initialized or the catalog has no `Common.emptyCell` entry. The formatters own the
 * literal so they and an app's placeholder labels cannot drift apart. The `Common.emptyCell`
 * translation itself lives in the app's catalog; the formatters only read it.
 *
 * @req FR:i18n/format.number.non-finite
 */
export const EMPTY_CELL_LABEL_EN = "--";

/**
 * The custom-assembled marker path prepends the sign itself, so it must not fall back to
 * an ASCII hyphen where the locale's regular negatives use a different glyph.
 *
 * @req FR:i18n/format.number.sign.locale
 */
function minusSign(locale: string): string {
  // Formatting -1 always yields a `minusSign` part in every locale.
  return new Intl.NumberFormat(locale)
    .formatToParts(-1)
    .find((p) => p.type === "minusSign")!.value;
}

/**
 * The smallest representable amount for a number with `digits` decimals (2 → 0.01).
 */
function minorUnit(digits: number): number {
  return 10 ** -digits;
}

function isRange(value: Date | DateRange): value is DateRange {
  return value instanceof Date === false;
}

// Resolve a Date's calendar parts in the given IANA zone. All boundary/period decisions
// read through this so the year/month/day fields agree with whatever zone Intl.DateTimeFormat
// will later render in. `tz` is `undefined` only for the explicit `'local'` opt-out (the
// runtime's local zone via the cheap Date getters); every other caller has already had a
// concrete zone (defaulting to `'UTC'`) resolved by `formatDate`.
function zonedParts(
  d: Date,
  tz?: string,
): { year: number; month: number; day: number; lastDay: number } {
  if (tz === undefined) {
    const year = d.getFullYear();
    const month = d.getMonth();
    return {
      year,
      month,
      day: d.getDate(),
      lastDay: new Date(year, month + 1, 0).getDate(),
    };
  }
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  });
  const parts = fmt.formatToParts(d);
  const get = (type: string) =>
    Number(parts.find((p) => p.type === type)!.value);
  const year = get("year");
  const month = get("month") - 1; // 0-indexed to match Date.getMonth()
  const day = get("day");
  // Last day of this zone's month: probe a UTC instant late on the 28th-31st of the zone's
  // month and read its day back through the same zone, taking the max we see. This avoids
  // having to know the zone's offset to construct the "last instant of the month" directly.
  let lastDay = day;
  for (let probeDay = 28; probeDay <= 31; probeDay++) {
    // 12:00 UTC on probeDay of the zoned month is always inside the same zone's day
    // (no zone offset exceeds 14 hours), so reading it back gives the zone's day-of-month.
    const probe = new Date(Date.UTC(year, month, probeDay, 12));
    const probeParts = fmt.formatToParts(probe);
    const probeMonth =
      Number(probeParts.find((p) => p.type === "month")!.value) - 1;
    if (probeMonth !== month) break;
    lastDay = Number(probeParts.find((p) => p.type === "day")!.value);
  }
  return { year, month, day, lastDay };
}

// Languages whose short month is not an abbreviation of the full name (Arabic renders
// the full name), so cutting it to three characters would be unreadable.
const NATIVE_MONTH_LANGS: readonly string[] = ["ar"];

function mmm(native: string): string {
  return Array.from(native.replace(/\.$/, "")).slice(0, 3).join("");
}

/**
 * Boundaries of each elapsed unit, largest first, in milliseconds. `unit` is an
 * `Intl.NumberFormat` sanctioned unit identifier — CLDR's own vocabulary, which the
 * API only accepts lowercase — not a value in this repo's own casing.
 */
const ELAPSED_UNITS: readonly {
  readonly ms: number;
  readonly unit: "week" | "day" | "hour" | "minute" | "second";
}[] = [
  { ms: 7 * 24 * 60 * 60 * 1000, unit: "week" },
  { ms: 24 * 60 * 60 * 1000, unit: "day" },
  { ms: 60 * 60 * 1000, unit: "hour" },
  { ms: 60 * 1000, unit: "minute" },
  { ms: 1000, unit: "second" },
];

/**
 * Formats numbers, percents, dates, elapsed times, and clock times for the configured region.
 */
export class Format {
  // Resolution cache, keyed by the RAW configured value so a changed setting re-resolves.
  // Formatters run on every render, and canonicalizing a tag each time is pure overhead.
  #resolved: { configured: string; region: string } | undefined;
  readonly #mmmCache = new Map<string, Map<string, string> | null>();

  constructor(private readonly context: Context) {}

  /**
   * @req FR:i18n/format.@api.region
   * @req FR:i18n/format.region
   */
  getRegion(): string {
    const configured = this.context.get(I18nSlots.config).get(REGION_KEY);
    if (!configured) return DEFAULT_REGION;
    if (this.#resolved?.configured === configured) return this.#resolved.region;
    this.#resolved = { configured, region: this.canonicalize(configured) };
    return this.#resolved.region;
  }

  // @req FR:i18n/format.region.fallback
  // @req FR:i18n/format.region.fallback.log
  private canonicalize(configured: string): string {
    try {
      // Canonicalizing applies the same structural check every `Intl` constructor does,
      // so a tag that survives here cannot throw out of a formatter later. A single
      // non-empty string either canonicalizes to exactly one tag or throws.
      const canonical = Intl.getCanonicalLocales(configured)[0]!;
      // Structure is necessary but not sufficient: a well-formed but unknown tag (`usa`,
      // `zz-ZZ`) survives canonicalization, and every `Intl` constructor then best-fit-falls-back
      // to the RUNTIME's default locale — silently reintroducing the browser-locale bleed-through
      // this feature exists to eliminate, cache-blessed and unlogged. Reject it so it flows into
      // the same fallback-and-log path as a malformed tag.
      if (Intl.NumberFormat.supportedLocalesOf(canonical).length === 0) {
        throw new RangeError(`Unsupported locale: ${canonical}`);
      }
      return canonical;
    } catch (error) {
      /**
       * Source: `Intl.getCanonicalLocales`, or the unsupported-locale guard, over `i18n.region`.
       * Reason: the setting is writable from the querystring and persisted user settings —
       *   both outrank app defaults — so a malformed tag (`en_US`) would otherwise raise a
       *   `RangeError` out of every formatted value and blank the app, and a well-formed but
       *   unknown tag (`zz-ZZ`) would silently best-fit to the runtime's browser locale.
       * Action: log and fall back to the default region; the cache keeps this to once per value.
       */
      this.context
        .get(I18nSlots.logger)
        .warn(SOURCE, "ResolveRegion", "RegionInvalid", {
          exception: error,
          region: configured,
        });
      return DEFAULT_REGION;
    }
  }

  // Render `value` grouped with up to `decimals` places, trimming trailing zero decimals.
  // @req FR:i18n/format.number.decimals
  private grouped(value: number, decimals: number): string {
    return new Intl.NumberFormat(this.getRegion(), {
      minimumFractionDigits: 0,
      maximumFractionDigits: decimals,
    }).format(value);
  }

  /**
   * What every number and percent formatter shows for NaN or ±Infinity: the same
   * localized empty-cell dash an absent value shows (`Common.emptyCell`, {@link EMPTY_CELL_LABEL_EN}).
   * A non-finite value is an upstream divide-by-zero or missing operand, never an amount a
   * reader can use — `NaN`, `∞`, or `∞%` reads as broken data, and a range search
   * on it prints `NaNQ`. A dash reads as "no figure here", which is the truth.
   *
   * @req FR:i18n/format.number.non-finite
   */
  private nonFinite(): string {
    const active = this.context.get(I18nSlots.active);
    return active.resolveString("Common.emptyCell") || EMPTY_CELL_LABEL_EN;
  }

  // @req FR:i18n/format.number
  private compact(value: number): string {
    // @req FR:i18n/format.number.sign — the sign sits outside the width budget. It is prepended by
    // hand (every path below formats the MAGNITUDE), so the character has to come from the locale:
    // sv-SE writes U+2212, and an ASCII hyphen here would diverge from Intl's own negatives.
    const sign = value < 0 ? minusSign(this.getRegion()) : "";
    const magnitude = Math.abs(value);

    // @req FR:i18n/format.number.small — the bare-number floor. The threshold renders through
    // Intl so its decimal separator follows the locale (`<0,01` in de-DE).
    // @req FR:i18n/format.number.small.locale
    if (magnitude > 0 && magnitude < minorUnit(DEFAULT_DECIMALS)) {
      return `${sign}<${this.grouped(minorUnit(DEFAULT_DECIMALS), DEFAULT_DECIMALS)}`;
    }

    const range = selectRange(magnitude, rangesFor(DEFAULT_DECIMALS));
    return `${sign}${this.grouped(magnitude / range.divisor, range.decimals)}${range.suffix}`;
  }

  // @req FR:i18n/format.@api.number
  formatNumber(raw: number, options?: NumberOptions): string {
    // @req FR:i18n/format.number.non-finite
    if (!Number.isFinite(raw)) return this.nonFinite();
    const value = denoise(raw);
    // Explicit precision bypasses the compact width rule.
    // @req FR:i18n/format.number.precise
    // @req FR:i18n/format.number.precise.no-compact
    if (options?.precision !== undefined) {
      return new Intl.NumberFormat(this.getRegion(), {
        ...NO_NEGATIVE_ZERO,
        minimumFractionDigits: options.precision,
        maximumFractionDigits: options.precision,
      }).format(value);
    }
    return this.compact(value);
  }

  /**
   * @req FR:i18n/format.@api.percent
   * @req FR:i18n/format.percent
   */
  formatPercent(value: number, options?: PercentOptions): string {
    // Composed from the split form so the two can never disagree about the sign's placement.
    const {
      value: text,
      sign,
      signPosition,
    } = this.formatPercentParts(value, options);
    return signPosition === "Prefix" ? `${sign}${text}` : `${text}${sign}`;
  }

  /**
   * @req FR:i18n/format.@api.percent-parts
   * @req FR:i18n/format.percent.parts
   */
  formatPercentParts(
    value: number,
    options?: PercentOptions,
  ): { value: string; sign: string; signPosition: "Prefix" | "Suffix" } {
    // @req FR:i18n/format.number.non-finite — the dash stands alone, with no percent sign.
    if (!Number.isFinite(value)) {
      return { value: this.nonFinite(), sign: "", signPosition: "Suffix" };
    }
    // `precision` pins both bounds (exactly N decimals); `maxPrecision` moves only the
    // upper bound, and Intl then drops trailing zero decimals.
    // @req FR:i18n/format.percent.decimals
    // @req FR:i18n/format.percent.precision
    // @req FR:i18n/format.percent.decimals.precedence
    const max = options?.precision ?? options?.maxPrecision ?? 0;
    const min = options?.precision ?? 0;
    const parts = new Intl.NumberFormat(this.getRegion(), {
      ...NO_NEGATIVE_ZERO,
      style: "percent",
      minimumFractionDigits: min,
      maximumFractionDigits: max,
    }).formatToParts(denoise(value));

    const signIndex = parts.findIndex((p) => p.type === "percentSign");
    const numberIndex = parts.findIndex((p) => p.type === "integer");
    const signPosition = signIndex < numberIndex ? "Prefix" : "Suffix";

    let text = "";
    let sign = "";
    if (signPosition === "Prefix") {
      // A prefix locale writes EVERYTHING ahead of the digits — the percent sign, its spacing
      // literal, and (for a negative share) the minus sign — so the whole leading run is the
      // sign block. The minus in particular must ride the sign, not the value: `sign` is what
      // recomposition prepends, and leaving the minus in `value` renders `%-12` where Intl
      // renders `-%12` in tr-TR (`% −12` vs `−% 12` in eu).
      // @req FR:i18n/format.percent.parts
      parts.forEach((part, index) => {
        if (index < numberIndex) sign += part.value;
        else text += part.value;
      });
    } else {
      // Suffix: the number (and a leading minus, which stays with the value since it precedes
      // the digits) is the value. Everything from the sign's leading spacer ONWARD is the sign
      // block — the percent sign, the spacing literal that exists only because of it, and any
      // literal that FOLLOWS it (ar-EG appends U+061C, `ar` brackets the sign with a U+200E
      // pair). A trailing literal left in `value` recomposes ahead of the sign and splits that
      // bracketing pair across a surface's two spans, breaking the bidi isolation the marks
      // provide.
      // @req FR:i18n/format.percent.parts
      const start =
        parts[signIndex - 1]?.type === "literal" ? signIndex - 1 : signIndex;
      parts.forEach((part, index) => {
        if (index >= start) sign += part.value;
        else text += part.value;
      });
    }
    return { value: text, sign, signPosition };
  }

  /**
   * Map each short month name the region renders (standalone and in a date) to its `Mmm`
   * form: at most three characters, trailing period dropped (`Sept.` → `Sep`, `März` →
   * `Mär`, `7月` stays). `null` when the region keeps its own names: a language in
   * `NATIVE_MONTH_LANGS`, or one whose months would collide once cut (French `juin` and
   * `juil.` both → `jui`).
   * @req FR:i18n/format.date.mmm
   * @req FR:i18n/format.date.mmm.native
   */
  private mmmNames(region: string): Map<string, string> | null {
    const cached = this.#mmmCache.get(region);
    if (cached !== undefined) return cached;
    let names: Map<string, string> | null = null;
    if (!NATIVE_MONTH_LANGS.includes(region.split("-")[0]!.toLowerCase())) {
      names = new Map();
      const seen = new Map<string, number>();
      const formats = [
        new Intl.DateTimeFormat(region, { month: "short", timeZone: "UTC" }),
        new Intl.DateTimeFormat(region, {
          month: "short",
          day: "numeric",
          timeZone: "UTC",
        }),
        new Intl.DateTimeFormat(region, {
          month: "short",
          year: "numeric",
          timeZone: "UTC",
        }),
      ];
      for (let m = 0; m < 12 && names; m++) {
        const day = new Date(Date.UTC(2026, m, 15));
        for (const fmt of formats) {
          // Every format here asks for a month, so the part is always present.
          const native = fmt
            .formatToParts(day)
            .find((p) => p.type === "month")!.value;
          const short = mmm(native);
          if ((seen.get(short) ?? m) !== m) {
            names = null;
            break;
          }
          seen.set(short, m);
          names.set(native, short);
        }
      }
    }
    this.#mmmCache.set(region, names);
    return names;
  }

  /**
   * Join date parts, rendering each short month name as `Mmm` (see `#mmmNames`).
   * @req FR:i18n/format.date.mmm
   */
  joinMmmParts(
    parts: readonly Intl.DateTimeFormatPart[],
    region = this.getRegion(),
  ): string {
    const names = this.mmmNames(region);
    return parts
      .map((p) =>
        p.type === "month" && names ? (names.get(p.value) ?? p.value) : p.value,
      )
      .join("");
  }

  /**
   * Renders a single date or date range through Intl so month names and field order
   * follow the locale; the year fields are included only when `withYear` is set.
   * `full` renders full month names; `timeZone` resolves date fields in the given zone.
   *
   * @req FR:i18n/format.date.full
   * @req FR:i18n/format.date.timezone
   * @req FR:i18n/format.date.mmm
   * @req FR:i18n/format.date.locale
   */
  private intlDate(
    start: Date,
    end: Date | null,
    withYear: boolean,
    withDay: boolean,
    full: boolean,
    timeZone?: string,
  ): string {
    const opts: Intl.DateTimeFormatOptions = { month: full ? "long" : "short" };
    if (withDay) opts.day = "numeric";
    if (withYear) opts.year = "numeric";
    if (timeZone) opts.timeZone = timeZone;
    const fmt = new Intl.DateTimeFormat(this.getRegion(), opts);
    if (full) return end ? fmt.formatRange(start, end) : fmt.format(start);
    return this.joinMmmParts(
      end ? fmt.formatRangeToParts(start, end) : fmt.formatToParts(start),
    );
  }

  // @req FR:i18n/format.@api.date
  // @req FR:i18n/format.date
  // @req FR:i18n/format.date.timezone
  formatDate(value: Date | DateRange, options?: DateOptions): string {
    // Default UTC; a caller wanting the runtime's own zone
    // opts in with 'local', which resolves to `undefined` so zonedParts/intlDate fall through
    // to their local-getter path.
    // @req FR:i18n/format.date.timezone.local
    const tz =
      options?.timeZone === "local" ? undefined : (options?.timeZone ?? "UTC");
    // Current year is resolved in the same zone as the rest of the decisions, so a date that
    // falls outside the runtime-local year but inside the supplied zone's year (and vice versa)
    // is classified correctly.
    // @req FR:i18n/format.date.now
    const thisYear = zonedParts(options?.now ?? this.now(), tz).year;
    // @req FR:i18n/format.date.full
    const full = options?.style === "full";

    if (!isRange(value)) {
      const parts = zonedParts(value, tz);
      // `full` always shows the year; otherwise only when the date is outside the current year.
      return this.intlDate(
        value,
        null,
        full || parts.year !== thisYear,
        true,
        full,
        tz,
      );
    }

    // @req FR:i18n/format.date.inverted
    const [start, end] =
      value.start.getTime() <= value.end.getTime()
        ? [value.start, value.end]
        : [value.end, value.start];

    // @req FR:i18n/format.date.period-year
    // @req FR:i18n/format.date.period-year.default — unset stays false, so an opting-out
    // caller takes the plain compact label
    const periodYear = options?.periodYear === true;

    return this.formatCalendar(start, end, thisYear, full, tz, periodYear);
  }

  // @req FR:i18n/format.date.compact
  private formatCalendar(
    start: Date,
    end: Date,
    thisYear: number,
    full: boolean,
    tz?: string,
    periodYear = false,
  ): string {
    const sParts = zonedParts(start, tz);
    const eParts = zonedParts(end, tz);

    const sameDay = start.getTime() === end.getTime();

    const wholeStart = sParts.day === 1;
    const wholeEnd = eParts.day === eParts.lastDay;

    // `periodYear` adds the year to a FULL-CALENDAR-PERIOD label only — on a surface that
    // shows ONE period label (a date pill), that label is the only thing naming the period,
    // so a bare "Jul" is ambiguous. A partial/day-span label already carries its own dates,
    // so it is untouched; and a surface repeating many same-granularity labels (a chart
    // axis) leaves the option unset and keeps the compact form.
    // @req FR:i18n/format.date.period-year
    // @req FR:i18n/format.date.period-year.day-spans — the whole-period guard is what
    // excludes a single-day or day-span label, which already names its own window
    const withYear =
      full ||
      sParts.year !== thisYear ||
      eParts.year !== thisYear ||
      (periodYear && wholeStart && wholeEnd);

    const sYear = this.digits(sParts.year);
    const eYear = this.digits(eParts.year);
    // Full year(s) — bare year numbers in the region's digits.
    if (wholeStart && wholeEnd && sParts.month === 0 && eParts.month === 11) {
      return sParts.year === eParts.year ? sYear : `${sYear}-${eYear}`;
    }

    // Full quarter(s) — Q# is a fixed marker; the year suffix follows the show-year rule.
    if (
      wholeStart &&
      wholeEnd &&
      sParts.month % 3 === 0 &&
      eParts.month % 3 === 2
    ) {
      const sQ = this.digits(Math.floor(sParts.month / 3) + 1);
      const eQ = this.digits(Math.floor(eParts.month / 3) + 1);
      if (sParts.year === eParts.year && sQ === eQ)
        return withYear ? `Q${sQ} ${sYear}` : `Q${sQ}`;
      if (sParts.year === eParts.year) {
        return withYear ? `Q${sQ}-Q${eQ} ${sYear}` : `Q${sQ}-Q${eQ}`;
      }
      return `Q${sQ} ${sYear}-Q${eQ} ${eYear}`;
    }

    // Full month(s) — month name from the locale, no day component.
    if (wholeStart && wholeEnd) {
      const oneMonth =
        sParts.year === eParts.year && sParts.month === eParts.month;
      return this.intlDate(
        start,
        oneMonth ? null : end,
        withYear,
        false,
        full,
        tz,
      );
    }

    // Day span (or single day) — Intl.formatRange collapses shared parts per locale.
    return this.intlDate(start, sameDay ? null : end, withYear, true, full, tz);
  }

  /**
   * A period-label number (year, quarter) in the region's own digits, ungrouped.
   * @req FR:i18n/format.date.digits
   */
  private digits(n: number, width = 1): string {
    const fmt = new Intl.NumberFormat(this.getRegion(), { useGrouping: false });
    return fmt.format(n).padStart(width, fmt.format(0));
  }

  /**
   * The Context clock reads the instant that counts as now.
   */
  private now(): Date {
    return this.context.get(Slots.clock).now();
  }

  /**
   * How long ago something happened, as ONE abbreviated unit: `45s`, `2m`, `3h`,
   * `4d`, `5w`. The magnitude only — a caller phrases it ("~2m ago") through its own
   * catalog string, so the word order stays translatable.
   *
   * The abbreviation is the LOCALE's own narrow unit, via `Intl.NumberFormat`'s unit
   * style, rather than a letter table this would otherwise have to carry per language.
   *
   * @req FR:i18n/format.@api.elapsed
   * @req FR:i18n/format.elapsed
   * @req FR:i18n/format.elapsed.units
   */
  formatElapsed(since: Date, options?: { now?: Date }): string {
    const elapsed = (options?.now ?? this.now()).getTime() - since.getTime();
    // A clock that has not moved (or has moved backwards — a device clock correction
    // mid-session) reads as zero rather than blank or negative.
    // @req FR:i18n/format.elapsed.floor
    // @req FR:i18n/format.elapsed.now
    const step =
      ELAPSED_UNITS.find((candidate) => elapsed >= candidate.ms) ??
      ELAPSED_UNITS.at(-1)!;
    const value = Math.max(0, Math.floor(elapsed / step.ms));
    return new Intl.NumberFormat(this.getRegion(), {
      style: "unit",
      unit: step.unit,
      unitDisplay: "narrow",
      maximumFractionDigits: 0,
    }).format(value);
  }

  /**
   * A clock time in the region's own time pattern (`9:05 AM`, `09:05`). Resolves in UTC by
   * default, like `formatDate`; pass `timeZone: 'local'` for a wall-clock reading. Any
   * non-local result carries a short zone marker (`09:05 UTC`) so it never reads as local.
   *
   * @req FR:i18n/format.time.zone-marker
   * @req FR:i18n/format.@api.time
   * @req FR:i18n/format.time
   * @req FR:i18n/format.time.timezone
   */
  formatTime(
    value: Date,
    options?: { withSeconds?: boolean; timeZone?: string },
  ): string {
    const region = this.getRegion();
    const opts: Intl.DateTimeFormatOptions = {
      timeStyle: options?.withSeconds ? "medium" : "short",
    };
    const tz =
      options?.timeZone === "local" ? undefined : (options?.timeZone ?? "UTC");
    if (!tz) return new Intl.DateTimeFormat(region, opts).format(value);
    opts.timeZone = tz;
    const zone = new Intl.DateTimeFormat(region, {
      timeZone: tz,
      timeZoneName: "short",
    })
      .formatToParts(value)
      .filter((p) => p.type === "timeZoneName")
      .map((p) => p.value);
    const time = new Intl.DateTimeFormat(region, opts).format(value);
    return [time, ...zone].join(" ");
  }
}
