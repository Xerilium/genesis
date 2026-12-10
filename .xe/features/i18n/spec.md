---
id: i18n
title: Internationalization
description: Language and region resolution, string catalogs, pseudo-locales, text direction, and value formats
dependencies: [runtime-conventions]
---

<!-- markdownlint-disable single-title -->

# Feature: Internationalization

## Purpose

Give every Genesis product one way to resolve language and region, look up translated strings, and format values for the reader's locale. Translations themselves stay with the product.

## Scenarios

### FR:context: Context wiring

Product Engineer needs i18n to join a Context like every other runtime area so that classes read it from the Context and tests build it fresh.

- **FR:context.@api** (P1): Interface: `I18nExtension`, installed through `Genesis.create`
- **FR:context.slots** (P1): I18nExtension MUST register one slot for each of the i18n, active instance, format, config, and logger services
  - > - @req FR:runtime-conventions/context.slot.owner
- **FR:context.extension** (P1): I18nExtension MUST register the i18n, active instance, and format services as lazy factories
  - > - @req FR:runtime-conventions/context.provide.factory
- **FR:context.isolated** (P1): Each Context MUST hold its own active instance and its own region cache
  - > - @req FR:runtime-conventions/pattern.state.owner
- **FR:context.ports** (P1): Ports — `ConfigReader` (`get`, `isEnabled`) and `I18nLogger` (`warn`) — connect i18n to the settings and logging of the product
  - **FR:context.ports.default** (P1): I18nExtension MUST register an unset config reader and a silent logger for a port that no earlier extension provided

### FR:lang: Language, direction, and browser locale

Product Engineer needs one resolved language and text direction so that every surface renders the same language.

- **FR:lang.@api** (P1): Interface: `ActiveI18n.getLanguage()`, `Direction.of(language)`, and `BrowserLocale.get()`
- **FR:lang.resolution** (P1): I18n MUST read the language from the `i18n.lang` setting
  - **FR:lang.resolution.session** (P2): ActiveI18n MUST keep the language that init resolved when the setting changes later
- **FR:lang.default** (P1): I18n MUST use English when `i18n.lang` is unset
  - **FR:lang.default.rendered** (P1): I18n MUST report English as the language of an instance when no catalog loaded for the requested language
  - **FR:lang.default.malformed** (P1): ActiveI18n MUST return English when the active language is malformed, unsupported, or empty
    - **FR:lang.default.malformed.verbatim** (P2): ActiveI18n MUST return a supported language tag unchanged
- **FR:lang.dir** (P1): Direction MUST return `rtl` for a right-to-left primary language subtag and `ltr` for every other tag
- **FR:lang.browser** (P2): BrowserLocale MUST map the first browser language to `i18n.lang` (primary subtag) and `i18n.region` (full tag)

### FR:strings: Strings and catalogs

Product Engineer needs string lookup with English fallback so that a missing translation never blanks a surface.

- **FR:strings.@api** (P1): Interface: `I18n.init(options)` and `ActiveI18n.resolveString(key, options)`
- **FR:strings.input** (P1): Options for `init`
  - English catalog (`en`) — required; a flat or nested object of strings
  - Loader (`loadLanguage`) — optional; takes a language tag and returns a catalog or null
- **FR:strings.lookup** (P1): I18n MUST resolve a string by its dotted key path
- **FR:strings.active-only** (P1): I18n MUST load only the catalog of the active language
  - **FR:strings.active-only.no-inactive** (P2): I18n MUST NOT call the loader for English
  - **FR:strings.active-only.region** (P2): I18n MUST retry the loader with the primary subtag when a region-tagged catalog is missing
- **FR:strings.warnings** (P2): I18n MUST warn through the logger port when a catalog fails to load, is missing, or lacks a key
- **FR:strings.missing** (P2): CatalogValidator MUST throw an error that lists every key of the English catalog that another catalog omits
- **FR:strings.enforced** (P2): ActiveI18n MUST return an empty string when i18n is not initialized or the catalog lacks the key
  - **FR:strings.enforced.escape** (P2): ActiveI18n MUST NOT HTML-escape an interpolated value
- **FR:strings.terminal-period** (P2): I18n MUST collapse a doubled period at the end of a sentence that ends in an interpolated value

#### Pseudo-locales

- **FR:strings.pseudoloc** (P2): I18n MUST derive the `qps-ploc` and `qps-empty` pseudo-locales from English when `i18n.enablePseudoLoc` is on
  - **FR:strings.pseudoloc.disabled** (P1): I18n MUST treat a pseudo-locale request as an unknown language when `i18n.enablePseudoLoc` is off
  - **FR:strings.pseudoloc.empty** (P2): `qps-empty` MUST return an empty string for every string
  - **FR:strings.pseudoloc.accent** (P2): `qps-ploc` MUST replace each ASCII letter with an accented letter and each digit with a circled digit
  - **FR:strings.pseudoloc.expand** (P2): `qps-ploc` MUST pad each string with Greek and Cyrillic letters by 40 percent of its translatable length
  - **FR:strings.pseudoloc.delimit** (P2): `qps-ploc` MUST wrap each string in square brackets, with the padding inside
  - **FR:strings.pseudoloc.placeholders** (P1): `qps-ploc` MUST copy each interpolation placeholder unchanged and leave it out of the padding length
  - **FR:strings.pseudoloc.markup** (P2): `qps-ploc` MUST copy each component tag unchanged and leave it out of the padding length

### FR:format: Number, percent, date, and time formats

Product Engineer needs compact, locale-correct values so that every surface formats the same value the same way.

- **FR:format.@api** (P1): Interface: `Format` methods `getRegion`, `formatNumber`, `formatPercent`, `formatPercentParts`, `formatDate`, `joinMmmParts`, `formatElapsed`, and `formatTime`
  - **FR:format.@api.region** (P1): `getRegion()` returns the region tag
  - **FR:format.@api.number** (P1): `formatNumber(value, { precision? })` returns a string
  - **FR:format.@api.percent** (P1): `formatPercent(fraction, { precision?, maxPrecision? })` returns a string
  - **FR:format.@api.percent-parts** (P1): `formatPercentParts(fraction, options)` returns the value, the sign, and the sign position
  - **FR:format.@api.date** (P1): `formatDate(date or { start, end }, { style?, periodYear?, now?, timeZone? })` returns a string
  - **FR:format.@api.elapsed** (P1): `formatElapsed(since, { now? })` returns a string
  - **FR:format.@api.time** (P1): `formatTime(date, { withSeconds?, timeZone? })` returns a string
- **FR:format.@const.empty-cell** (P2): `EMPTY_CELL_LABEL_EN` is the English dash `--`, exported from `format.ts`

#### Region

- **FR:format.region** (P1): Format MUST read the region from the `i18n.region` setting and use `en-US` when it is unset
  - **FR:format.region.fallback** (P1): Format MUST use `en-US` when the region is malformed or names an unsupported locale
    - **FR:format.region.fallback.log** (P2): Format MUST warn once for each rejected value

#### Numbers

- **FR:format.number** (P1): Format MUST render a number within 5 digits, with a compact suffix above 99,999
  - **FR:format.number.ranges** (P1): Format MUST pick the range from this table
    - Under 1,000 — up to 2 decimals
    - Under 100,000 — grouped, no decimals
    - Above — `K`, `M`, `B`, `T`, or `Q` suffix
  - **FR:format.number.rounding** (P1): Format MUST pick the range after rounding
  - **FR:format.number.decimals** (P2): Format MUST omit a decimal part that rounds to zero
  - **FR:format.number.sign** (P2): Format MUST place the sign outside the digit budget
    - **FR:format.number.sign.locale** (P2): Format MUST use the minus sign of the region
  - **FR:format.number.small** (P2): Format MUST render a value between 0 and 0.01 as `<0.01`
    - **FR:format.number.small.locale** (P2): Format MUST use the decimal separator of the region in the marker
  - **FR:format.number.precise** (P2): Format MUST render exactly `precision` decimals and skip the compact rule when `precision` is set
  - **FR:format.number.noise** (P2): Format MUST render a magnitude below 1e-9 as zero
  - **FR:format.number.negative-zero** (P2): Format MUST show no sign on a negative value that rounds to zero
  - **FR:format.number.non-finite** (P2): Format MUST render NaN and infinity as the `Common.emptyCell` string, or `--` when that string is missing

#### Percents

- **FR:format.percent** (P1): Format MUST place the percent sign as the region does
  - **FR:format.percent.decimals** (P2): Format MUST drop trailing zero decimals under `maxPrecision`
    - **FR:format.percent.decimals.precedence** (P2): Format MUST prefer `precision` over `maxPrecision`
  - **FR:format.percent.precision** (P2): Format MUST render exactly `precision` decimals when set, and whole percents otherwise
  - **FR:format.percent.parts** (P2): Format MUST split a percent into a value and a sign block whose recomposition equals `formatPercent`

#### Dates

- **FR:format.date** (P1): Format MUST render a date or a date range in the order and language of the region
  - **FR:format.date.compact** (P1): Format MUST name a whole period compactly: a year, a quarter such as `Q3`, or a month
  - **FR:format.date.full** (P2): Format MUST render full month names and always show the year when `style` is `full`
  - **FR:format.date.locale** (P2): Format MUST order the fields and punctuate a span as the region does
  - **FR:format.date.mmm** (P2): Format MUST cut a short month name to three characters without its trailing period
    - **FR:format.date.mmm.native** (P3): Format MUST keep the region month names when the language needs them or the cut names would collide
  - **FR:format.date.digits** (P3): Format MUST write a year or a quarter number in the digits of the region
  - **FR:format.date.inverted** (P3): Format MUST swap a range whose end comes before its start
  - **FR:format.date.now** (P2): Format MUST read the current year from `now`, or from the Context clock when `now` is unset
  - **FR:format.date.period-year** (P3): Format MUST add the year to a whole-period label when `periodYear` is set
    - **FR:format.date.period-year.default** (P3): Format MUST leave `periodYear` off when it is unset
    - **FR:format.date.period-year.day-spans** (P3): Format MUST NOT add the year to a day or a day span when `periodYear` is set
  - **FR:format.date.timezone** (P2): Format MUST resolve date fields in the zone that `timeZone` names, and in UTC when it is unset
    - **FR:format.date.timezone.local** (P3): Format MUST resolve date fields in the runtime zone when `timeZone` is `local`

#### Elapsed time and clock time

- **FR:format.elapsed** (P2): Format MUST render the time since a date as one narrow unit of the region
  - **FR:format.elapsed.now** (P2): Format MUST measure to `now`, or to the Context clock when `now` is unset
  - **FR:format.elapsed.units** (P2): Format MUST pick the largest whole unit from seconds up to weeks
  - **FR:format.elapsed.floor** (P2): Format MUST render a zero or negative elapsed time as zero
- **FR:format.time** (P2): Format MUST render a clock time in the time pattern of the region
  - **FR:format.time.timezone** (P2): Format MUST resolve the time in UTC unless `timeZone` names another zone or `local`
  - **FR:format.time.zone-marker** (P2): Format MUST append a short zone marker to every time that is not local

### Non-functional Requirements

- **NFR:i18n.deps** (P2): i18n MUST depend only on `i18next` and `react-i18next` at run time
- **NFR:i18n.coverage** (P3): i18n tests MUST cover 100% of lines, branches, functions, and statements

## Data Model

- **FR:$catalog** (P2): **`Catalog`** — A flat or nested object of strings, keyed by dot path.
  - `[key]` (string or Catalog) — a string value, or a nested group
- **FR:$text-direction** (P3): **`TextDirection`** — `ltr` or `rtl`.

## Architecture Constraints

- Decision: i18n follows the runtime pattern. Services live on the Context behind slots, and no module holds state.
- Decision: Config and logger enter through two small ports. The product adapts its own config reader and logger. i18n takes no dependency on the config or logging areas.
- Decision: The formatter returns plain strings. A renderer isolates a value in right-to-left text, because a returned string also feeds exports and other non-visual consumers.
- Decision: Currency and fiscal-period formats stay out. Both depend on a product's own data.

## External Dependencies

- `i18next` — string lookup, interpolation, and post-processors
- `react-i18next` — React binding for the i18next instance
- `Intl` — region data for numbers, dates, and units
