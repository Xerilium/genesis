---
id: i18n
title: Internationalization
description: Localized string catalogs, language and region resolution, and compact locale-aware date, number, and money formats
dependencies:
  - config-settings
  - design-content
---

<!-- markdownlint-disable single-title -->

# Feature: Internationalization

## Purpose

Let any feature show text, dates, numbers, and money in the user's language and regional format without hardcoded strings or hand-built formatting. What the copy says belongs to each feature.

## Scenarios

### FR:runtime: Runtime wiring

Product Engineer needs to connect i18n to the product's settings and logger so that language, region, and warnings follow the product.

- **FR:runtime.@function** (P2): Interface: `configureI18n(options: { config?: ConfigReader; logger?: I18nLogger })`, exported from `@xerilium/genesis-i18n`
- **FR:runtime.input** (P2):
  - Config reader (`ConfigReader`) — `get(key): string | undefined`, `isEnabled(key): boolean`, `getNumber(key): number | undefined`
  - Logger (`I18nLogger`) — `warn(source: string, code: string, context?: Record<string, unknown>): void`
- **FR:runtime.default** (P2): `configureI18n` MUST leave every setting unset and drop warnings when the product supplies no reader or logger
- **FR:runtime.init** (P2): `initI18n` MUST apply its `config` and `logger` options through `configureI18n`
- **FR:runtime.framework** (P3): `initI18n` MUST accept i18next plugins for the instance
  - A product binds a UI framework this way, for example React with `initReactI18next`

### FR:lang: Language resolution

Product Engineer needs UI strings in the user's resolved language so that text appears familiar without manual config.

- **FR:lang.@function** (P2): Interface: `getLanguage(): string`, exported from `@xerilium/genesis-i18n`
- **FR:lang.resolution** (P2): `initI18n` MUST resolve the active language from the `i18n.lang` setting
  - **FR:lang.resolution.session** (P2): `getLanguage` MUST keep the resolved language fixed for the session
- **FR:lang.browser** (P2): `browserLocale` MUST expose the browser's language preference as a config layer supplying `i18n.lang` and `i18n.region`
  - **FR:lang.browser.empty** (P2): `browserLocale` MUST supply no key when the runtime exposes no browser language
- **FR:lang.default** (P2): `i18n` MUST use `en` as the default language for an unset `i18n.lang` and the fallback for an absent catalog
  - **FR:lang.default.malformed** (P2): `getLanguage` MUST silently fall back to the default language when the runtime cannot name a locale for the active language
    - **FR:lang.default.malformed.invalid** (P2): `getLanguage` MUST fall back for a structurally invalid tag, such as `en_US`
    - **FR:lang.default.malformed.unknown** (P2): `getLanguage` MUST fall back for a well-formed tag unknown to the runtime, such as `zz-ZZ`
      - Other unknown tags: `usa`, `english`
    - **FR:lang.default.malformed.verbatim** (P2): `getLanguage` MUST return an accepted tag verbatim, never rewritten to its canonical form
  - **FR:lang.default.rendered** (P1): `initI18n` MUST fall back to the default language when no catalog for the requested language loads
- **FR:lang.dir** (P2): `getTextDirection` MUST return the writing direction (`ltr` or `rtl`) for a language, derived from its primary subtag
  - **FR:lang.dir.@function** (P2): Interface: `getTextDirection(language: string): 'ltr' | 'rtl'`, exported from `@xerilium/genesis-i18n`
  - **FR:lang.dir.case** (P3): `getTextDirection` MUST ignore the case of the tag

### FR:strings: String catalog

Product Engineer needs UI strings resolved by key so that feature code carries no string-literal boilerplate.

- **FR:strings.@function** (P2): Interface: `initI18n(options: { en: Catalog; loadLanguage?: (language: string) => Promise<Catalog | null>; config?: ConfigReader; logger?: I18nLogger; use?: Module[] }): Promise<i18n>`, exported from `@xerilium/genesis-i18n`
- **FR:strings.@function.resolve** (P2): Interface: `resolveString(key: string, options?: Record<string, unknown>): string`, exported from `@xerilium/genesis-i18n`
- **FR:strings.lookup** (P1): `i18n` MUST return the active catalog's string for a key, else the `en` value when the key is absent
  - **FR:strings.lookup.resolve** (P2): `resolveString` MUST return an empty string when i18n is not initialized or the catalog has no entry for the key
  - **FR:strings.lookup.raw** (P2): `resolveString` MUST substitute values without HTML escaping
- **FR:strings.interpolate** (P2): `i18n` MUST substitute each `{{name}}` placeholder with the named value
  > - @req FR:design-content/message.params
- **FR:strings.missing-key** (P2): `i18n` MUST log a warning that names the key, namespace, and language when a lookup finds no string
- **FR:strings.active-only** (P1): `i18n` MUST bundle the `en` catalog for synchronous startup and fetch a non-English active language's catalog on demand
  - **FR:strings.active-only.no-inactive** (P1): `i18n` MUST NOT download catalogs for inactive languages
  - **FR:strings.active-only.region** (P2): `initI18n` MUST retry the loader with the primary subtag when the loader returns no catalog for a region-tagged language
  - **FR:strings.active-only.failure** (P2): `initI18n` MUST log a warning and continue with English when the loader rejects or returns no catalog
- **FR:strings.missing** (P2): `validateCatalog` MUST throw when a non-English catalog omits any key present in the English catalog
  - **FR:strings.missing.@function** (P2): Interface: `validateCatalog(language: string, catalog: Catalog, english: Catalog): void`, exported from `@xerilium/genesis-i18n`
  - **FR:strings.missing.report** (P2): `validateCatalog` MUST list each missing key in the error message
- **FR:strings.pseudoloc** (P2): `i18n` MUST provide two pseudo-locales derived at runtime from the English catalog, active only when `i18n.enablePseudoLoc` is on
  - **FR:strings.pseudoloc.inert** (P2): `initI18n` MUST treat a pseudo-locale request as an unknown language when `i18n.enablePseudoLoc` is off
  - **FR:strings.pseudoloc.ploc** (P2): `i18n` MUST provide `qps-ploc` as the Microsoft base pseudo-locale pseudotranslation
    - It exposes unlocalized strings by their unaltered appearance
  - **FR:strings.pseudoloc.empty** (P2): `qps-empty` MUST render every catalog value as an empty string
    - It exposes unlocalized strings as the only visible text
  - **FR:strings.pseudoloc.accent** (P2): `qps-ploc` MUST map each ASCII letter to a diacritic-bearing Latin equivalent and each ASCII digit to its circled form
  - **FR:strings.pseudoloc.expand** (P2): `qps-ploc` MUST pad each string to at least 140% of its translatable length with non-Latin-script characters
    - **FR:strings.pseudoloc.expand.length** (P2): `qps-ploc` MUST measure translatable length as the source length minus interpolation placeholders
  - **FR:strings.pseudoloc.delimit** (P2): `qps-ploc` MUST wrap each string in a leading `[` and trailing `]`
  - **FR:strings.pseudoloc.placeholders** (P2): `qps-ploc` MUST pass `{{name}}` and `{name}` interpolation placeholders through unaltered
  - **FR:strings.pseudoloc.markup** (P2): `qps-ploc` MUST leave component-tag markers (`<tag>`, `</tag>`, `<tag/>`, `<0/>`) verbatim and map the copy around and inside them

### FR:format: Globalization formatters

Product Engineer needs dates, numbers, and currencies formatted compactly for the user's region so that values are readable at a glance without manual formatting.

- **FR:format.@function** (P2): Interface: functions exported from `@xerilium/genesis-i18n`:
  - **FR:format.@function.date** (P2): Interface: `formatDate(value: Date | { start: Date; end: Date }, options?: { fiscal?: boolean; style?: 'compact' | 'full'; periodYear?: boolean; now?: Date; timeZone?: string })` — `style` defaults to `compact`, `periodYear` to `false`
  - **FR:format.@function.number** (P2): Interface: `formatNumber(value: number, options?: { precision?: number })`
  - **FR:format.@function.currency** (P2): Interface: `formatCurrency(value: number, currency: string, options?: { precision?: number })`
  - **FR:format.@function.currency-fraction-digits** (P2): Interface: `currencyFractionDigits(currency: string): number`
  - **FR:format.@function.percent** (P2): Interface: `formatPercent(value: number, options?: { precision?: number; maxPrecision?: number })` — `value` is a fraction (`0.4` → `40%`)
  - **FR:format.@function.percent-parts** (P2): Interface: `formatPercentParts(value: number, options?: { precision?: number; maxPrecision?: number }): { value: string; sign: string; signPosition: 'Prefix' | 'Suffix' }`
  - **FR:format.@function.region** (P2): Interface: `getRegion(): string`
  - **FR:format.@function.elapsed** (P2): Interface: `formatElapsed(since: Date, options?: { now?: Date })` — the time since `since`, as a magnitude with no "ago" phrasing; `now` defaults to the current time
- **FR:format.region** (P2): `getRegion` MUST resolve the regional format from the `i18n.region` setting, independent of the active language
  - **FR:format.region.default** (P2): `getRegion` MUST return `en-US` when `i18n.region` is unset
  - **FR:format.region.fallback** (P2): `getRegion` MUST fall back to the default region when the configured value names no locale the runtime can format
    - **FR:format.region.fallback.invalid** (P2): `getRegion` MUST fall back for a structurally invalid BCP-47 tag
    - **FR:format.region.fallback.unsupported** (P2): `getRegion` MUST fall back for a well-formed tag the runtime cannot format
      - `Intl` would quietly swap such a tag for the runtime's own locale
    - **FR:format.region.fallback.log** (P2): `getRegion` MUST log the rejected value once for each distinct value
- **FR:format.number** (P2): `formatNumber` MUST format a number compactly, with at most 5 significant digits in the rendered value
  - **FR:format.number.budget** (P2): `formatNumber` MUST exclude grouping separators, the decimal separator, the sign, and any currency symbol from the digit budget
    - Examples: `41,871` is 5 digits, `999.99` is 5 digits
  - **FR:format.number.ranges** (P2): `formatNumber` MUST select the format by the value after rounding, using the ranges below
    > - @req FR:format.currency.decimals
    - **FR:format.number.ranges.exact** (P2): `formatNumber` MUST render the lowest range at full precision below `10 ^ (5 - d)`, `d` being its decimal count
      - A currency shows its minor-unit digits, which moves the ceiling per currency (USD → `< 1,000`, BHD → `< 100`, CLF → `< 10`, JPY → no decimals at all)
    - **FR:format.number.ranges.bare** (P2): `formatNumber` MUST show up to 2 decimals in the exact-value range for a bare number (`###.##`)
    - **FR:format.number.ranges.grouped** (P2): `formatNumber` MUST render a value above the exact-value range and below `100,000` grouped with no decimals (`##,###`)
    - **FR:format.number.ranges.k-1dp** (P2): `formatNumber` MUST render a value from `100,000` to below `1,000,000` as `###.#K`
    - **FR:format.number.ranges.m-2dp** (P2): `formatNumber` MUST render a value from `1,000,000` to below `10,000,000` as `#.##M`
    - **FR:format.number.ranges.m-1dp** (P2): `formatNumber` MUST render a value from `10,000,000` to below `1,000,000,000` as `###.#M`
    - **FR:format.number.ranges.b-2dp** (P2): `formatNumber` MUST render a value from `1e9` to below `1e10` as `#.##B`
    - **FR:format.number.ranges.b-1dp** (P2): `formatNumber` MUST render a value from `1e10` to below `1e12` as `###.#B`
    - **FR:format.number.ranges.t-2dp** (P2): `formatNumber` MUST render a value from `1e12` to below `1e13` as `#.##T`
    - **FR:format.number.ranges.t-1dp** (P2): `formatNumber` MUST render a value from `1e13` to below `1e15` as `###.#T`
    - **FR:format.number.ranges.q-2dp** (P2): `formatNumber` MUST render a value from `1e15` to below `1e16` as `#.##Q`
    - **FR:format.number.ranges.q-1dp** (P2): `formatNumber` MUST render a value from `1e16` to below `1e18` as `###.#Q`
    - **FR:format.number.ranges.shared** (P2): `formatCurrency` MUST apply the bare-number ranges above the exact-value range to every currency
  - **FR:format.number.rounding** (P2): `formatNumber` MUST round the value before range selection and apply the higher range's format when rounding promotes the value
  - **FR:format.number.sign** (P2): `formatNumber` MUST exclude the negative sign from the digit budget, giving a value and its negation identical digits
    - **FR:format.number.sign.locale** (P2): `formatNumber` MUST use the locale's sign character (`−` U+2212 in sv-SE, `-` U+002D in en-US), never a hardcoded ASCII hyphen
  - **FR:format.number.noise** (P2): Every number, currency, and percent formatter MUST render a magnitude below `1e-9` as zero
    - Such a magnitude is floating-point residue, never a real amount
  - **FR:format.number.negative-zero** (P2): Each formatter MUST omit the negative sign on a value that rounds to zero at the rendered precision
    - Example: `-0.001` → `0%`, never `-0%`
  - **FR:format.number.small** (P2): `formatNumber` MUST render a magnitude between `0` and `0.01`, exclusive, as `<` before the threshold, with the sign outside (`-<0.01`)
    - **FR:format.number.small.locale** (P2): `formatNumber` MUST render the threshold with the region's decimal separator (`<0,01` in de-DE)
  - **FR:format.number.decimals** (P2): `formatNumber` MUST omit decimal digits that would render as `.0` or `.00`
  - **FR:format.number.precise** (P3): When `precision` is supplied, `formatNumber` MUST render exactly that many decimal places and skip the compact digit budget
    - It is meant for price display where sub-cent values are shown
- **FR:format.currency** (P2): `formatCurrency` MUST format a currency value using the number rules with the locale-appropriate currency symbol
  > - @req FR:format.number
  - **FR:format.currency.minor-unit** (P2): `formatCurrency` MUST render a currency with no minor unit without decimals, rounded to the whole unit
    - Examples: `¥0.5` → `¥1`, `¥0.4` → `¥0`
    - **FR:format.currency.minor-unit.no-marker** (P2): `formatCurrency` MUST NOT apply the small-value marker to a currency with no minor unit
      > - @req FR:format.currency.small
  - **FR:format.currency.small** (P2): `formatCurrency` MUST render a nonzero magnitude below the minor unit as `<` before the whole formatted value, symbol included
    > - @req FR:format.number.sign.locale
    - Examples: `<$0.01`, `<0,01 €`
    - **FR:format.currency.small.placement** (P2): `formatCurrency` MUST NOT put the marker between the currency symbol and the digits (`$<0.01`)
    - **FR:format.currency.small.sign** (P2): `formatCurrency` MUST put the negative sign outside the marker (`-<$0.01`)
      - **FR:format.currency.small.sign.outermost** (P2): `formatCurrency` MUST keep the sign outermost even where the locale layout puts it elsewhere
        - Example: nl-NL writes `€ -42,50` but `-<€ 0,01`
      - **FR:format.currency.small.sign.character** (P2): `formatCurrency` MUST take the sign character from the locale
  - **FR:format.currency.decimals** (P2): `formatCurrency` MUST render the exact-value range at the currency's minor-unit digit count, padding a non-integer value to that width
    > - @req FR:format.number.ranges
    > - @req FR:format.number.decimals
    > - @req FR:format.currency.fraction-digits
    - **FR:format.currency.decimals.own-count** (P2): `formatCurrency` MUST NOT use a fixed 2 digits in place of the currency's own count
      - Examples: `$12.5` → `$12.50`, `BHD 12.5` → `BHD 12.500`
    - A currency with more minor-unit digits drops its decimals a decade earlier: USD shows decimals through `$999.99` and none at `$1,000`; BHD through `BHD 99.999` and none at `BHD 100`; CLF (4 digits) through `CLF 9.9999` and none at `CLF 10`
    - **FR:format.currency.decimals.whole** (P2): `formatCurrency` MUST omit the fraction of a whole amount (`$2.00` → `$2`)
    - **FR:format.currency.decimals.compact-only** (P2): `formatCurrency` MUST NOT pad decimals in the grouped or suffixed ranges (`$41,871`, `$1.5M`)
      - The full amount shows only via `precision`
  - **FR:format.currency.isolate** (P2): `formatCurrency` MUST keep a compact currency's digits and suffix together as one left-to-right run when the active language is right-to-left
  - **FR:format.currency.fraction-digits** (P2): `currencyFractionDigits` MUST return the currency's natural minor-unit digit count for the region (`USD → 2`, `JPY → 0`, `BHD → 3`)
    - Passing it as `precision` renders the exact, non-compact value with the right number of decimals — the way to show an authoritative figure (for example a detail-panel header) where the compact default would round the cents away
- **FR:format.percent** (P2): `formatPercent` MUST render a fraction as a percentage with the sign and spacing placed per the regional locale
  - Some locales render `% 40` or `40 %`
  - **FR:format.percent.precision** (P2): `formatPercent` MUST default to whole percents and render exactly `precision` decimal places when `precision` is supplied
  - **FR:format.percent.decimals** (P2): `formatPercent` MUST render up to `maxPrecision` decimal places, omitting digits that would render as `.0` or `.00`
    - Examples at `maxPrecision` 2: `0.19` → `19%`, `0.1943` → `19.43%`
    - **FR:format.percent.decimals.precedence** (P2): `formatPercent` MUST apply `precision` over `maxPrecision` when both are supplied
  - **FR:format.percent.parts** (P2): `formatPercentParts` MUST return the formatted value and the percent sign as separate strings, plus the sign's position
    - **FR:format.percent.parts.literals** (P2): `formatPercentParts` MUST include in the sign string each locale spacing or bidi literal adjacent to the sign
      - **FR:format.percent.parts.literals.leading** (P2): `formatPercentParts` MUST include the leading spacer in the sign string (`fr-FR` → `U+00A0` then `%`)
      - **FR:format.percent.parts.literals.trailing** (P2): `formatPercentParts` MUST include in the sign string each literal a suffix locale emits after the sign
        - Examples: `ar-EG` appends `U+061C`; `ar` brackets the sign with a `U+200E` pair
    - **FR:format.percent.parts.recompose** (P2): `formatPercentParts` MUST return parts that recompose byte-identical to the `Intl` output
- **FR:format.date** (P2): `formatDate` MUST format a date or date range as a period label per the active `style`
  - **FR:format.date.locale** (P2): `formatDate` MUST follow the regional locale for month names, day/month order, and range punctuation
  - **FR:format.date.inverted** (P2): `formatDate` MUST format an inverted date range (end before start) as the same range ordered earliest-first
  - **FR:format.date.compact** (P2): `formatDate` MUST render the shortest unambiguous `compact` label, showing the year only when an endpoint falls outside the current year
    - The label forms below are shown in `en-US`
    - **FR:format.date.compact.day** (P2): `formatDate` MUST label a single day `Mmm d`, or `Mmm d, yyyy` in another year
    - **FR:format.date.compact.day-span** (P2): `formatDate` MUST label a day span within one month `Mmm d – d`
    - **FR:format.date.compact.day-span-months** (P2): `formatDate` MUST label a day span across months `Mmm d – Mmm d`
    - **FR:format.date.compact.day-span-year** (P2): `formatDate` MUST add the years to a day span outside the current year
    - **FR:format.date.compact.month** (P2): `formatDate` MUST label one full month `Mmm`, or `Mmm yyyy` in another year
    - **FR:format.date.compact.month-span** (P2): `formatDate` MUST label a full-month span `Mmm – Mmm`, or `Mmm yyyy – Mmm yyyy` across years
    - **FR:format.date.compact.quarter** (P2): `formatDate` MUST label one full quarter `Q#`, or `Q# yyyy` in another year
    - **FR:format.date.compact.quarter-span** (P2): `formatDate` MUST label a full-quarter span `Q#-Q#`, or `Q# yyyy-Q# yyyy` across years
    - **FR:format.date.compact.year** (P2): `formatDate` MUST label one full year `yyyy`
    - **FR:format.date.compact.year-span** (P2): `formatDate` MUST label a full-year span `yyyy-yyyy`
  - **FR:format.date.full** (P2): Under `full` style, `formatDate` MUST render `compact` granularity with full month names and the year always shown
  - **FR:format.date.period-year** (P2): When `periodYear` is set, `formatDate` MUST show the year on every whole-calendar-period label, even within the current year (`Jul 2026`, `Q3 2026`)
    - **FR:format.date.period-year.scope** (P2): `formatDate` MUST apply `periodYear` to full-month, full-quarter, and full-year labels and their spans
    - **FR:format.date.period-year.day-spans** (P2): `formatDate` MUST leave single-day and day-span labels unchanged by `periodYear`
    - **FR:format.date.period-year.fiscal** (P2): `formatDate` MUST leave fiscal labels unchanged by `periodYear`
      > - @req FR:format.date.fiscal
    - **FR:format.date.period-year.default** (P2): When `periodYear` is unset, `formatDate` MUST render every label exactly as the compact style does
      > - @req FR:format.date.compact
  - **FR:format.date.timezone** (P2): `formatDate` MUST resolve date fields in `options.timeZone` when supplied, else UTC
    - **FR:format.date.timezone.local** (P2): A caller that wants the runtime's own zone MUST pass `timeZone: 'local'` explicitly
      - Example: a wall-clock "last updated" time, not an instant an upstream system produced
  - **FR:format.date.now** (P2): `formatDate` MUST resolve the current year for year elision from `options.now` when supplied, else the system clock
    > - @req FR:format.date.compact
  - **FR:format.date.fiscal** (P3): When `options.fiscal` is true and `i18n.fiscalStart` is set, `formatDate` MUST label full fiscal quarters and years on that calendar
    - **FR:format.date.fiscal.start** (P3): `formatDate` MUST begin the fiscal year in the month that `i18n.fiscalStart` numbers
    - **FR:format.date.fiscal.year** (P3): `formatDate` MUST label a full fiscal year `FY##`
    - **FR:format.date.fiscal.quarter** (P3): `formatDate` MUST label a full fiscal quarter `Q# FY##`
    - **FR:format.date.fiscal.quarter-span** (P3): `formatDate` MUST label a fiscal-quarter span within one fiscal year `Q#-Q# FY##`
    - **FR:format.date.fiscal.unset** (P3): When `fiscal` is requested but `i18n.fiscalStart` is unset, `formatDate` MUST fall back to calendar formatting
- **FR:format.elapsed** (P2): `formatElapsed` MUST render elapsed time as one abbreviated unit: the largest whole unit that fits, from seconds to weeks
  - Examples: `45s`, `2m`, `3h`, `4d`, `5w`
  - **FR:format.elapsed.units** (P2): `formatElapsed` MUST take the abbreviation from the locale's own narrow unit form, never a hardcoded letter
    > - @req FR:format.region
  - **FR:format.elapsed.floor** (P2): `formatElapsed` MUST render zero seconds for any span under a second, including one that has not elapsed yet

### FR:guard: Locale guard

Product Engineer needs a source check for locale-implicit formatting so that a shipped surface never bypasses the formatters.

- **FR:guard.@function** (P2): Interface: `findLocaleBypasses(source: string): LocaleBypass[]`, exported from `@xerilium/genesis-i18n/guard`
- **FR:guard.input** (P2): Source text (`string`) — one TypeScript or TSX file
- **FR:guard.output** (P2): Findings (`LocaleBypass[]`) — each holds the `kind` (`implicit-intl` or `implicit-to-locale`) and the 1-based `line`
- **FR:guard.intl** (P2): `findLocaleBypasses` MUST report an `Intl` construction whose locale argument is not `getRegion()` or `getLanguage()`
  - **FR:guard.intl.implicit** (P2): `findLocaleBypasses` MUST report an omitted, `undefined`, or hardcoded locale
  - **FR:guard.intl.factory** (P2): `findLocaleBypasses` MUST report `Intl.NumberFormat` and `Intl.DateTimeFormat` calls made without `new`
- **FR:guard.to-locale** (P2): `findLocaleBypasses` MUST report a `toLocaleString`, `toLocaleDateString`, or `toLocaleTimeString` call whose first argument is not `getRegion()`
- **FR:guard.explicit** (P2): `findLocaleBypasses` MUST accept an `Intl` construction that passes `getRegion()` or `getLanguage()`, alone or as the first array item
- **FR:guard.literals** (P2): `findLocaleBypasses` MUST ignore text inside comments, string literals, and regular-expression literals
  - **FR:guard.literals.marker** (P2): `findLocaleBypasses` MUST keep code visible that follows a comment marker inside a string or regular expression
  - **FR:guard.literals.regex** (P2): `findLocaleBypasses` MUST read a `/` after a keyword such as `return` as a regular-expression start
  - **FR:guard.literals.prose** (P2): `findLocaleBypasses` MUST treat an unterminated quote as JSX prose, never as a string
  - **FR:guard.literals.template** (P2): `findLocaleBypasses` MUST scan `${ ... }` interpolations in a template literal as code
- **FR:guard.enforced** (P2): A shipped surface MUST format dates, numbers, currencies, and percentages through this feature's formatters, never direct `Intl`
  > - @req FR:guard.intl
  > - @req FR:guard.to-locale
  - **FR:guard.enforced.explicit-locale** (P2): A shipped surface that uses an unwrapped `Intl` API (`Collator`, `DisplayNames`) MUST pass an explicit `getRegion()` or `getLanguage()`
    > - @req FR:guard.explicit

## Data Model

None

## Architecture Constraints

- String resolution MUST use `i18next`; date, number, and currency formatting builds on native `Intl.*`
- The package MUST NOT depend on a UI framework; a product binds one through the `use` option
- Language catalogs are i18next-native nested JSON; the English catalog is the source of truth and other languages MUST contain the same key set
- `i18n.lang` and `i18n.region` defaults are declared in the consuming app's config defaults; `i18n.lang` defaults to `en` and `i18n.region` to `en-US`
- `i18n.fiscalStart` (fiscal-year start month, `1`-`12`) is read as a number
- `i18n.enablePseudoLoc` is set only in non-production config
- Do-not-translate terms (brand and product names, trademarks) MUST be supplied as interpolation values rather than literal text, so translators never receive them as translatable copy
- Compact number formatting is for space-constrained surfaces; surfaces cross-checked against external tooling MUST render exact values via the `precision` option
- A product wires `ConfigReader` to the config-settings reader and `I18nLogger` to the logging provider

## External Dependencies

- `i18next` — string catalog resolution, fallback chain, and post-processor pipeline
