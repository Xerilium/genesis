import { getConfigReader, getI18nLogger } from "./runtime";
import { getLanguage } from "./activeI18n";
import { getTextDirection } from "./direction";

// RTL note: the `Intl`-produced outputs below are CLDR-correct for any locale, but the
// custom-assembled values (compact suffixes K/M/B/T/Q, `Q#`, `FY##`/`FQ#`, the `<0.01`
// marker) bypass Intl and mix digits/punctuation with locale text -- scrambled when
// embedded directly in RTL prose. The RETURNED STRING stays plain on purpose (a raw
// value round-trips through CSV/Excel export and other non-visual consumers, where an
// invisible Unicode isolation mark would be a corrupted cell, not a rendering fix), so
// isolation is applied at the RENDER site instead -- wrap the value in `<bdi>` (or
// `unicode-bidi: isolate`) where it's actually painted into RTL-capable prose. Exception: `composeCurrency` isolates an RTL region's
// magnitude in-string, since no render-site wrapper reaches inside the value (Intl's output
// for those regions already carries bidi marks).

const REGION_KEY = "i18n.region";
const FISCAL_START_KEY = "i18n.fiscalStart";
const DEFAULT_REGION = "en-US";

// `i18n` (lowercase) is the canonical source name in every warning.
const SOURCE = "i18n";

// Resolution cache, keyed by the RAW configured value so a changed setting re-resolves.
// Formatters run on every render, and canonicalizing a tag each time is pure overhead.
// A value seen before never logs again. The cap bounds a hostile stream of distinct values.
const MAX_CACHED_REGIONS = 32;
const resolved = new Map<string, string>();

/**
 * @req FR:i18n/format.@function.region
 * @req FR:i18n/format.region
 * @req FR:i18n/format.region.default
 */
export function getRegion(): string {
  const configured = getConfigReader().get(REGION_KEY);
  if (!configured) return DEFAULT_REGION;
  const cached = resolved.get(configured);
  if (cached !== undefined) return cached;
  const region = canonicalize(configured);
  if (resolved.size >= MAX_CACHED_REGIONS) resolved.clear();
  resolved.set(configured, region);
  return region;
}

// @req FR:i18n/format.region.fallback
// @req FR:i18n/format.region.fallback.log
// @req FR:i18n/format.region.fallback.invalid
// @req FR:i18n/format.region.fallback.unsupported
function canonicalize(configured: string): string {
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
     * Reason: the setting can come from a querystring layer, so a malformed tag (`en_US`) would otherwise raise a
     *   `RangeError` out of every formatted value and blank the app, and a well-formed but
     *   unknown tag (`zz-ZZ`) would silently best-fit to the runtime's browser locale.
     * Action: log and fall back to the default region; the cache keeps this to once per value.
     */
    getI18nLogger().warn(SOURCE, "RegionInvalid", {
      region: configured,
      exception: error,
    });
    return DEFAULT_REGION;
  }
}

/** @internal Test-only: drop the memoized region so a test can re-resolve after changing config. */
export function _resetRegionCacheForTests(): void {
  resolved.clear();
}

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

// Internal: currency formatting renders the exact-value range at the currency's own minor-unit
// precision (USD → 2 decimals, BHD → 3), and pads a partial fraction to that width (`$12.5` → `$12.50`).
interface CompactOptions {
  // The currency's minor-unit digit count (USD → 2, JPY → 0, BHD → 3). Absent for bare numbers,
  // which use the default 2-decimal exact-value range.
  minorUnitDigits?: number;
}

interface DateOptions {
  fiscal?: boolean;
  // `full` upgrades the compact label to full month names with the year always shown.
  style?: "compact" | "full";
  // Year context for a FULL-CALENDAR-PERIOD label only (a whole month/quarter/year/fiscal
  // period) — `Jul 2026`, not a bare `Jul`. Orthogonal to `style`: the month name stays
  // short. Day-span and single-day labels are untouched (they already name their period).
  // For a surface that renders ONE period label; a surface repeating many labels of the
  // same granularity (a chart axis) leaves it unset.
  periodYear?: boolean;
  // The instant that counts as "now" when deciding whether a label may ELIDE its year;
  // defaults to the real clock. A caller that already resolved its window against an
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

// The compact width budget, in significant DIGITS. Separators, the sign, and the currency symbol
// are free — `41,871` is 6 characters but 5 digits, and `999.99` likewise.
// @req FR:i18n/format.number
// @req FR:i18n/format.number.budget
const DIGIT_BUDGET = 5;

// The exact-value range renders a value at full precision, so its decimals are the currency's
// minor-unit digits and its ceiling is whatever keeps the render inside the digit budget:
// the integer part may occupy at most `DIGIT_BUDGET - decimals` digits.
//   USD (2) → below 1,000  → `999.99`  (5 digits)
//   BHD (3) → below 100    → `99.999`  (5 digits)
//   CLF (4) → below 10     → `9.9999`  (5 digits)
//   JPY (0) → below 100,000 → `99,999` (5 digits) — merges with the grouped range below
// @req FR:i18n/format.number.ranges
// @req FR:i18n/format.currency.decimals
// @req FR:i18n/format.number.ranges.exact
function exactRange(decimals: number): (typeof COMPACT_RANGES)[number] {
  return {
    ceiling: 10 ** (DIGIT_BUDGET - decimals),
    divisor: 1,
    decimals,
    suffix: "",
  };
}

// Compact ranges ordered ascending; the first whose ceiling exceeds the value wins. The
// exact-value range is prepended per-currency by `rangesFor` — this table is everything above it.
// @req FR:i18n/format.number.ranges
// @req FR:i18n/format.number.ranges.grouped
// @req FR:i18n/format.number.ranges.k-1dp
// @req FR:i18n/format.number.ranges.m-2dp
// @req FR:i18n/format.number.ranges.m-1dp
// @req FR:i18n/format.number.ranges.b-2dp
// @req FR:i18n/format.number.ranges.b-1dp
// @req FR:i18n/format.number.ranges.t-2dp
// @req FR:i18n/format.number.ranges.t-1dp
// @req FR:i18n/format.number.ranges.q-2dp
// @req FR:i18n/format.number.ranges.q-1dp
// @req FR:i18n/format.number.ranges.shared
const COMPACT_RANGES: {
  ceiling: number;
  divisor: number;
  decimals: number;
  suffix: string;
}[] = [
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

// Render `value` grouped with up to `decimals` places, trimming trailing zero decimals.
// `minFractionDigits` (currency minor units) pins a floor ONLY when a fraction remains after
// rounding, so a partial fraction pads (`12.5` → `12.50`) while a whole value still drops to
// no fraction (`2.00` → `2`).
// @req FR:i18n/format.number.decimals
// @req FR:i18n/format.currency.decimals
function grouped(
  value: number,
  decimals: number,
  minFractionDigits = 0,
): string {
  // `minFractionDigits` never exceeds `decimals` (the caller clamps it), so the compact width
  // budget is never widened. Round to `decimals` to decide whether a fraction remains — a
  // whole value still drops to no fraction (`2.00` → `2`); a partial fraction pads to the floor.
  const hasFraction = !Number.isInteger(Number(value.toFixed(decimals)));
  return new Intl.NumberFormat(getRegion(), {
    minimumFractionDigits: hasFraction ? minFractionDigits : 0,
    maximumFractionDigits: decimals,
  }).format(value);
}

// The full ascending range list for a given exact-value precision. A currency renders the
// exact-value range at its own minor-unit width; a bare number uses the default 2 decimals.
// A 0-decimal exact range (JPY) coincides with the grouped `< 100,000` range, so it is dropped
// rather than duplicated.
function rangesFor(decimals: number): (typeof COMPACT_RANGES)[number][] {
  const exact = exactRange(decimals);
  return exact.ceiling < COMPACT_RANGES[0]!.ceiling
    ? [exact, ...COMPACT_RANGES]
    : COMPACT_RANGES;
}

// Select the compact range by the value AFTER rounding, so rounding can promote to a higher range.
// @req FR:i18n/format.number.rounding
function selectRange(
  magnitude: number,
  ranges: (typeof COMPACT_RANGES)[number][],
): (typeof COMPACT_RANGES)[number] {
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

// @req FR:i18n/format.number
function compact(value: number, options?: CompactOptions): string {
  // @req FR:i18n/format.number.sign — the sign sits outside the width budget. It is prepended by
  // hand (every path below formats the MAGNITUDE), so the character has to come from the locale:
  // sv-SE writes U+2212, and an ASCII hyphen here would diverge from Intl's own negatives.
  const sign = value < 0 ? minusSign(getRegion()) : "";
  const magnitude = Math.abs(value);

  // The exact-value range's precision: the currency's minor unit, or 2 for a bare number.
  // @req FR:i18n/format.currency.decimals
  // @req FR:i18n/format.number.ranges.bare
  const exactDecimals = options?.minorUnitDigits ?? DEFAULT_DECIMALS;

  // @req FR:i18n/format.number.small — the bare-number floor. Currency callers never reach the
  // marker here: `formatCurrency` intercepts a sub-minor-unit magnitude first (it owns the marker
  // so the `<` can precede the symbol) and hands us only values at or above the minor unit.
  // The threshold renders through Intl so its decimal separator follows the locale (`<0,01` in
  // de-DE), matching how `formatCurrency` renders its own marker.
  // @req FR:i18n/format.number.small.locale
  if (
    options === undefined &&
    magnitude > 0 &&
    magnitude < minorUnit(DEFAULT_DECIMALS)
  ) {
    return `${sign}<${grouped(minorUnit(DEFAULT_DECIMALS), DEFAULT_DECIMALS, DEFAULT_DECIMALS)}`;
  }

  // @req FR:i18n/format.currency.minor-unit — a no-minor-unit currency has a 0-decimal exact
  // range, which `rangesFor` folds into the grouped range, so it never shows sub-unit decimals.
  const range = selectRange(magnitude, rangesFor(exactDecimals));
  // @req FR:i18n/format.currency.decimals — a CURRENCY fraction pads to the minor-unit digit
  // count (`$12.5` → `$12.50`), and only in the exact-value range: no suffix (a suffixed
  // magnitude's decimals aren't minor units) AND the range shows decimals (not the grouped
  // no-decimals range, where `$1,200` must stay compact). A bare number has no minor unit, so
  // it never pads — `0.5` stays `0.5`. A whole amount still drops the fraction entirely
  // (`$2.00` → `$2`), which `grouped` handles (@req FR:i18n/format.number.decimals).
  // @req FR:i18n/format.currency.decimals.own-count
  // @req FR:i18n/format.currency.decimals.whole
  // @req FR:i18n/format.currency.decimals.compact-only
  const isCurrency = options?.minorUnitDigits !== undefined;
  const pad =
    isCurrency && range.suffix === "" && range.decimals > 0
      ? range.decimals
      : 0;
  return `${sign}${grouped(magnitude / range.divisor, range.decimals, pad)}${range.suffix}`;
}

// @req FR:i18n/format.@function.number
export function formatNumber(raw: number, options?: NumberOptions): string {
  const value = denoise(raw);
  // @req FR:i18n/format.number.precise — explicit precision bypasses the compact width rule
  if (options?.precision !== undefined) {
    return new Intl.NumberFormat(getRegion(), {
      ...NO_NEGATIVE_ZERO,
      minimumFractionDigits: options.precision,
      maximumFractionDigits: options.precision,
    }).format(value);
  }
  return compact(value);
}

// @req FR:i18n/format.@function.currency
// @req FR:i18n/format.currency
// @req FR:i18n/format.currency.minor-unit
export function formatCurrency(
  raw: number,
  currency: string,
  options?: NumberOptions,
): string {
  const value = denoise(raw);
  // Explicit precision bypasses compact (and minor-unit) rules entirely.
  if (options?.precision !== undefined) {
    return new Intl.NumberFormat(getRegion(), {
      ...NO_NEGATIVE_ZERO,
      style: "currency",
      currency,
      minimumFractionDigits: options.precision,
      maximumFractionDigits: options.precision,
    }).format(value);
  }
  const minorUnitDigits = currencyFractionDigits(currency);

  // @req FR:i18n/format.currency.small — a magnitude below the currency's minor unit is
  // marked rather than rounded to zero. The `<` bounds the whole value, so it precedes the
  // composed currency string (symbol included) instead of riding the digits inside it
  // (`<$0.01`, never `$<0.01`). The threshold itself is rendered through Intl so its decimal
  // separator follows the locale (`<0,01 €` in de-DE). The sign stays outermost: the marker
  // bounds MAGNITUDE, so the comparator does not flip for negatives (`-<$0.01`).
  // A no-minor-unit currency has no threshold to fall below — it renders a plain `0`
  // (@req FR:i18n/format.currency.minor-unit), handled by `compact` below.
  const magnitude = Math.abs(value);
  const unit = minorUnit(minorUnitDigits);
  // @req FR:i18n/format.currency.minor-unit.no-marker
  // @req FR:i18n/format.currency.small.placement
  // @req FR:i18n/format.currency.small.sign
  // @req FR:i18n/format.currency.small.sign.outermost
  // @req FR:i18n/format.currency.small.sign.character
  if (minorUnitDigits > 0 && magnitude > 0 && magnitude < unit) {
    // The sign character comes from the locale (sv-SE writes U+2212, not ASCII `-`), but its
    // PLACEMENT stays outermost rather than following the locale's layout: `FR:format.currency.small`
    // puts the sign outside the marker, and nl-NL would otherwise bury it inside (`€ -<0,01`).
    const sign = value < 0 ? minusSign(getRegion()) : "";
    const threshold = new Intl.NumberFormat(getRegion(), {
      style: "currency",
      currency,
      minimumFractionDigits: minorUnitDigits,
      maximumFractionDigits: minorUnitDigits,
    }).format(unit);
    return `${sign}<${threshold}`;
  }

  // Compose the locale's currency layout (sign, symbol, spacing) around the compact magnitude.
  return composeCurrency(
    value,
    currency,
    compact(magnitude, { minorUnitDigits }),
  );
}

/** The smallest representable amount for a currency with `digits` minor units (USD → 0.01). */
function minorUnit(digits: number): number {
  return 10 ** -digits;
}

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

// Substitute a compact magnitude into the locale's currency layout, preserving the
// locale-correct placement of the sign, currency symbol, and any spacing literals.
function composeCurrency(
  value: number,
  currency: string,
  magnitude: string,
): string {
  const region = getRegion();
  // LRI…PDI: a Latin suffix (`K`) beside the digits otherwise reorders the neutral symbol.
  // @req FR:i18n/format.currency.isolate
  const run =
    getTextDirection(getLanguage()) === "rtl"
      ? `\u2066${magnitude}\u2069`
      : magnitude;
  const parts = new Intl.NumberFormat(region, {
    style: "currency",
    currency,
  }).formatToParts(value < 0 ? -1 : 1);
  let injected = false;
  let result = "";
  for (const part of parts) {
    if (
      part.type === "integer" ||
      part.type === "group" ||
      part.type === "decimal" ||
      part.type === "fraction"
    ) {
      // The numeric run is replaced wholesale by the compact magnitude (emitted once).
      if (!injected) {
        result += run;
        injected = true;
      }
    } else {
      result += part.value;
    }
  }
  return result;
}

/**
 * @req FR:i18n/format.@function.percent
 * @req FR:i18n/format.percent
 */
export function formatPercent(value: number, options?: PercentOptions): string {
  // Composed from the split form so the two can never disagree about the sign's placement.
  const {
    value: text,
    sign,
    signPosition,
  } = formatPercentParts(value, options);
  return signPosition === "Prefix" ? `${sign}${text}` : `${text}${sign}`;
}

/**
 * @req FR:i18n/format.@function.percent-parts
 * @req FR:i18n/format.percent.parts
 * @req FR:i18n/format.percent.parts.recompose
 */
export function formatPercentParts(
  value: number,
  options?: PercentOptions,
): { value: string; sign: string; signPosition: "Prefix" | "Suffix" } {
  // @req FR:i18n/format.percent.decimals — `precision` pins both bounds (exactly N decimals);
  // `maxPrecision` moves only the upper bound, and Intl then drops trailing zero decimals.
  // @req FR:i18n/format.percent.precision
  // @req FR:i18n/format.percent.decimals.precedence
  const max = options?.precision ?? options?.maxPrecision ?? 0;
  const min = options?.precision ?? 0;
  const parts = new Intl.NumberFormat(getRegion(), {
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
    // @req FR:i18n/format.percent.parts.recompose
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
    // @req FR:i18n/format.percent.parts.literals
    // @req FR:i18n/format.percent.parts.literals.leading
    // @req FR:i18n/format.percent.parts.literals.trailing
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
 * @req FR:i18n/format.@function.currency-fraction-digits
 * @req FR:i18n/format.currency.fraction-digits
 */
export function currencyFractionDigits(currency: string): number {
  // A currency-style NumberFormat always resolves `maximumFractionDigits` to a number.
  return new Intl.NumberFormat(getRegion(), {
    style: "currency",
    currency,
  }).resolvedOptions().maximumFractionDigits!;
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

function isFirstOfMonth(d: Date, tz?: string): boolean {
  return zonedParts(d, tz).day === 1;
}

function isLastOfMonth(d: Date, tz?: string): boolean {
  const p = zonedParts(d, tz);
  return p.day === p.lastDay;
}

// Render a single date or date range through Intl so month names and field order
// follow the locale; the year fields are included only when `withYear` is set.
// @req FR:i18n/format.date.full — `full` renders full month names
// @req FR:i18n/format.date.timezone — `timeZone` resolves date fields in the given zone
// @req FR:i18n/format.date.locale
function intlDate(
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
  const fmt = new Intl.DateTimeFormat(getRegion(), opts);
  return end ? fmt.formatRange(start, end) : fmt.format(start);
}

// @req FR:i18n/format.@function.date
// @req FR:i18n/format.date
// @req FR:i18n/format.date.timezone
export function formatDate(
  value: Date | DateRange,
  options?: DateOptions,
): string {
  // Default UTC (@req FR:i18n/format.date.timezone); a caller wanting the runtime's own zone
  // opts in with 'local', which resolves to `undefined` so zonedParts/intlDate fall through
  // to their local-getter path.
  // @req FR:i18n/format.date.timezone.local
  const tz =
    options?.timeZone === "local" ? undefined : (options?.timeZone ?? "UTC");
  // Current year is resolved in the same zone as the rest of the decisions, so a date that
  // falls outside the runtime-local year but inside the supplied zone's year (and vice versa)
  // is classified correctly.
  // @req FR:i18n/format.date.now
  const thisYear = zonedParts(options?.now ?? new Date(), tz).year;
  // @req FR:i18n/format.date.full
  const full = options?.style === "full";

  if (!isRange(value)) {
    const parts = zonedParts(value, tz);
    // `full` always shows the year; otherwise only when the date is outside the current year.
    return intlDate(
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

  // @req FR:i18n/format.date.fiscal
  // @req FR:i18n/format.date.period-year.fiscal
  // Fiscal labels already name their year (`FQ3 FY26`, `FY26`), so they are never
  // ambiguous and `periodYear` is a no-op for them.
  if (options?.fiscal) {
    const fiscal = formatFiscal(start, end, tz);
    if (fiscal) return fiscal;
  }

  return formatCalendar(start, end, thisYear, full, tz, periodYear);
}

// @req FR:i18n/format.date.compact
// @req FR:i18n/format.date.compact.day
// @req FR:i18n/format.date.compact.day-span
// @req FR:i18n/format.date.compact.day-span-months
// @req FR:i18n/format.date.compact.day-span-year
// @req FR:i18n/format.date.compact.month
// @req FR:i18n/format.date.compact.month-span
// @req FR:i18n/format.date.compact.quarter
// @req FR:i18n/format.date.compact.quarter-span
// @req FR:i18n/format.date.compact.year
// @req FR:i18n/format.date.compact.year-span
function formatCalendar(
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
  // @req FR:i18n/format.date.period-year.scope
  // @req FR:i18n/format.date.period-year.day-spans — the whole-period guard is what
  // excludes a single-day or day-span label, which already names its own window
  const withYear =
    full ||
    sParts.year !== thisYear ||
    eParts.year !== thisYear ||
    (periodYear && wholeStart && wholeEnd);

  // Full year(s) — rendered as bare year numbers (locale-invariant digits).
  if (wholeStart && wholeEnd && sParts.month === 0 && eParts.month === 11) {
    return sParts.year === eParts.year
      ? `${sParts.year}`
      : `${sParts.year}-${eParts.year}`;
  }

  // Full quarter(s) — Q# is a fixed value; the year suffix follows the show-year rule.
  if (
    wholeStart &&
    wholeEnd &&
    sParts.month % 3 === 0 &&
    eParts.month % 3 === 2
  ) {
    const sQ = Math.floor(sParts.month / 3) + 1;
    const eQ = Math.floor(eParts.month / 3) + 1;
    if (sParts.year === eParts.year && sQ === eQ)
      return withYear ? `Q${sQ} ${sParts.year}` : `Q${sQ}`;
    if (sParts.year === eParts.year)
      return withYear ? `Q${sQ}-Q${eQ} ${sParts.year}` : `Q${sQ}-Q${eQ}`;
    return `Q${sQ} ${sParts.year}-Q${eQ} ${eParts.year}`;
  }

  // Full month(s) — month name from the locale, no day component.
  if (wholeStart && wholeEnd) {
    const oneMonth =
      sParts.year === eParts.year && sParts.month === eParts.month;
    return intlDate(start, oneMonth ? null : end, withYear, false, full, tz);
  }

  // Day span (or single day) — Intl.formatRange collapses shared parts per locale.
  return intlDate(start, sameDay ? null : end, withYear, true, full, tz);
}

// @req FR:i18n/format.date.fiscal — fiscal year named by the calendar year it ends in
// @req FR:i18n/format.date.fiscal.unset
// @req FR:i18n/format.date.fiscal.start
// @req FR:i18n/format.date.fiscal.year
// @req FR:i18n/format.date.fiscal.quarter
// @req FR:i18n/format.date.fiscal.quarter-span
function formatFiscal(start: Date, end: Date, tz?: string): string | null {
  const fiscalStart = getConfigReader().getNumber(FISCAL_START_KEY);
  if (!fiscalStart || fiscalStart < 1 || fiscalStart > 12) return null;
  if (!isFirstOfMonth(start, tz) || !isLastOfMonth(end, tz)) return null;

  const startFiscal = fiscalPosition(start, fiscalStart, tz);
  const endFiscal = fiscalPosition(end, fiscalStart, tz);

  const sameQuarter =
    startFiscal.fiscalYear === endFiscal.fiscalYear &&
    startFiscal.quarter === endFiscal.quarter &&
    startFiscal.quarterMonth === 0 &&
    endFiscal.quarterMonth === 2;
  if (sameQuarter) {
    return `Q${startFiscal.quarter} FY${twoDigit(startFiscal.fiscalYear)}`;
  }

  // Both endpoints must land on a fiscal-quarter boundary for ANY span form below —
  // a partial quarter (e.g. mid-quarter start) has no clean quarter-index name.
  const fullSpan =
    startFiscal.quarterMonth === 0 && endFiscal.quarterMonth === 2;
  if (!fullSpan) return null;

  if (startFiscal.fiscalYear === endFiscal.fiscalYear) {
    // A Q1→Q4 span covers the whole fiscal year — collapse to FY##.
    if (startFiscal.quarter === 1 && endFiscal.quarter === 4) {
      return `FY${twoDigit(startFiscal.fiscalYear)}`;
    }
    return `Q${startFiscal.quarter}-Q${endFiscal.quarter} FY${twoDigit(startFiscal.fiscalYear)}`;
  }

  // Cross-fiscal-year span (e.g. "Last 4 fiscal quarters" straddling a FY boundary).
  // A Q1→Q4 span across consecutive fiscal years covers every quarter in between —
  // collapse to a FY##-FY## range; otherwise each endpoint names its own quarter+FY.
  if (startFiscal.quarter === 1 && endFiscal.quarter === 4) {
    return `FY${twoDigit(startFiscal.fiscalYear)}-FY${twoDigit(endFiscal.fiscalYear)}`;
  }
  return `Q${startFiscal.quarter} FY${twoDigit(startFiscal.fiscalYear)}-Q${endFiscal.quarter} FY${twoDigit(endFiscal.fiscalYear)}`;
}

// Locate a date within its fiscal calendar: which fiscal year, quarter, and month-in-quarter.
function fiscalPosition(
  d: Date,
  fiscalStart: number,
  tz?: string,
): { fiscalYear: number; quarter: number; quarterMonth: number } {
  const parts = zonedParts(d, tz);
  // Months elapsed since the fiscal year began (0-11).
  const monthsIn = (parts.month - (fiscalStart - 1) + 12) % 12;
  // Fiscal year is named for the calendar year it ends in: a date in or after the
  // start month belongs to the FY ending the next calendar year. When the fiscal
  // year starts in January it coincides with the calendar year.
  const endsNextYear = fiscalStart > 1 && parts.month >= fiscalStart - 1;
  return {
    fiscalYear: endsNextYear ? parts.year + 1 : parts.year,
    quarter: Math.floor(monthsIn / 3) + 1,
    quarterMonth: monthsIn % 3,
  };
}

function twoDigit(year: number): string {
  return String(year % 100).padStart(2, "0");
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
 * How long ago something happened, as ONE abbreviated unit: `45s`, `2m`, `3h`,
 * `4d`, `5w`. The magnitude only — a caller phrases it ("~2m ago") through its own
 * catalog string, so the word order stays translatable.
 *
 * The abbreviation is the LOCALE's own narrow unit, via `Intl.NumberFormat`'s unit
 * style, rather than a letter table this would otherwise have to carry per language.
 *
 * @req FR:i18n/format.@function.elapsed
 * @req FR:i18n/format.elapsed
 * @req FR:i18n/format.elapsed.units
 */
export function formatElapsed(since: Date, options?: { now?: Date }): string {
  const elapsed = (options?.now ?? new Date()).getTime() - since.getTime();
  // A clock that has not moved (or has moved backwards — a device clock correction
  // mid-session) reads as zero rather than blank or negative.
  // @req FR:i18n/format.elapsed.floor
  const step =
    ELAPSED_UNITS.find((candidate) => elapsed >= candidate.ms) ??
    ELAPSED_UNITS.at(-1)!;
  const value = Math.max(0, Math.floor(elapsed / step.ms));
  return new Intl.NumberFormat(getRegion(), {
    style: "unit",
    unit: step.unit,
    unitDisplay: "narrow",
    maximumFractionDigits: 0,
  }).format(value);
}
