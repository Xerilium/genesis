# Design Decisions: i18n

## i18next resolves strings

**Decision**: String catalogs resolve through `i18next`. The English catalog is bundled for synchronous startup. Every other language loads on demand, so only the active language downloads.

**Date**: 2026-12-09

**Why**: Three constraints hold: only the active language loads, English startup has no async cost, and adding a language is additive. `i18next` meets all three.

**Rejected**:

- Object access over static catalogs, which bundles every language
- Object access over a dynamic resolver, whose top-level `await` makes every consuming module async
- react-intl, which needs hand-built fallback chains and lazy loading that `i18next` provides

## The package has no UI framework dependency

**Decision**: The package depends on `i18next` only. A product binds a UI framework through the `use` option of `initI18n`.

**Date**: 2026-12-09

**Why**: Genesis serves UI, CLI, MCP, and API surfaces. A React peer dependency would load React into a CLI.

**Rejected**: Bundling `react-i18next`, which forces a React peer on every surface.

## Config and logging reach i18n through two small ports

**Decision**: `configureI18n` takes a `ConfigReader` and an `I18nLogger`. Both are structural types. Config-settings and logging satisfy them without an import.

**Date**: 2026-12-09

**Why**: i18n then needs no import of the config or logging packages. It tests alone, and neither package needs i18n in return.

**Rejected**: Importing the config and logging packages directly, which couples the load order of three runtime packages.

## Catalogs are i18next-native nested JSON

**Decision**: Catalogs are authored as nested JSON with dotted lookup keys. No flat-to-nested compile step exists.

**Date**: 2026-12-09

**Why**: Authoring in the library's native format removes a build stage and matches the interchange format localization vendors support.

**Rejected**: A flat resjson format with a custom compiler.

## Config owns language and region

**Decision**: The active language (`i18n.lang`) and regional format (`i18n.region`) come from the config reader. i18n does not detect locale itself.

**Date**: 2026-12-09

**Why**: Any config layer can override the language, including `?i18n.lang=qps-ploc` in development. A user may want English strings with another region's number format.

**Rejected**: The i18next language detector, which duplicates what config resolves. One `locale` value for both, which forces the format to follow the language.

## Do-not-translate terms are interpolation values

**Decision**: Brand names, trademarks, and other do-not-translate terms reach `t()` as interpolation values. The catalog string is a placeholder such as `"{{product}}"`. The term is a code constant.

**Date**: 2026-12-09

**Why**: Post-processors run before interpolation and `qps-ploc` copies placeholders through, so the term renders unaltered under every locale.

**Rejected**: Literal catalog values, which translators receive as copy. A dedicated no-localize helper, which translators and tooling do not recognize.

## qps-ploc follows the Microsoft pseudotranslation standard

**Decision**: `qps-ploc` follows [Microsoft's pseudolocalization guidance](https://learn.microsoft.com/globalization/methodology/pseudolocalization). It substitutes accented Latin letters and circled digits, pads to about 140% of source length with non-Latin-script characters, and wraps each string in `[` and `]`. Placeholders (`{{name}}`) pass through. Each letter maps to one fixed accent.

**Date**: 2026-12-09

**Why**: Readable accents, expansion, and delimiters together reveal unlocalized text, clipping, truncation, and concatenation. Placeholders pass through because accenting `{{product}}` would break interpolation. Component-tag markers stay verbatim, so component matching still resolves. A fixed accent keeps the output deterministic and testable.

**Rejected**:

- A length-preserving glyph table, which hides the clipping that pseudo-localization exists to reveal and is unreadable
- ICU `en-XA`, whose tag falls outside the private-use range reserved for pseudo-locales
- Random accent selection, which makes output non-deterministic and untestable

## Pseudo-locales are runtime post-processors

**Decision**: `qps-ploc` and `qps-empty` are i18next post-processors applied at runtime over the English catalog. No catalog files exist for them.

**Date**: 2026-12-09

**Why**: Deriving them at runtime needs no build step and cannot drift from English. Both are selectable with `?i18n.lang`, so a developer can find unlocalized strings by switching language.

**Rejected**: Generated pseudo-locale files. A test-only `qps-empty`.

## The small-value marker bounds the whole currency value

**Decision**: A currency magnitude below its minor unit renders as `<` before the entire formatted value, symbol included, with the sign outermost: `<$0.01`, `<0,01 €`, `-<$0.01`. The marker never sits between symbol and digits, and the comparator never flips with the sign.

**Date**: 2026-12-09

**Why**: The `<` is a claim about the value, and the symbol is part of how a locale writes it. The marker is a magnitude floor, so one comparator serves both signs. The sign character follows the locale; its placement does not.

**Rejected**:

- `>-$0.01` for negatives, which breaks the rule that a value and its negation format alike apart from the sign
- Suppressing sub-minor-unit values, which hides a real nonzero amount
- A locale-placed sign on the marker path, which buries the sign inside the bound

## The compact budget is 5 significant digits

**Decision**: The compact width budget is 5 significant digits. Separators, sign, and currency symbol are free. The exact-value range renders at the currency's own minor-unit precision, and its ceiling is `10 ^ (5 - minorUnitDigits)`: USD through `$999.99`, BHD through `BHD 99.999`, CLF through `CLF 9.9999`. `currencyFractionDigits` drives it, never a per-currency table.

**Date**: 2026-12-09

**Why**: Counting digits instead of characters removes the special case. Every currency renders at its true precision, the output is monotonic, and the marker tracks the real minor unit.

**Rejected**:

- Marking whenever a render collapses to zero, which detaches the marker from the minor unit
- Relaxing the decimal cap without moving the ceiling, which breaks the budget
- A tiered marker, which shows two different floors in one column
- A fixed 2-decimal cap, which renders a real nonzero amount as `0`

## Percent has maxPrecision and a parts form

**Decision**: `formatPercent` takes `maxPrecision`, an upper bound that drops trailing zero decimals. `precision` stays exact and wins when both are supplied. `formatPercentParts` returns `{ value, sign, signPosition }`, and `formatPercent` composes from it. In a prefix locale the whole leading run (sign, spacing, minus) belongs to `sign`.

**Date**: 2026-12-09

**Why**: Surfaces that style the sign separately still follow the locale, and the announced value matches the visible one. The sign string carries adjacent spacing and bidi literals, so a surface that renders value and sign in separate spans keeps the bidi isolation the marks provide.

**Rejected**:

- Redefining `precision` as a maximum, which changes a shared option's meaning
- A `stripTrailingZeros` flag
- Callers appending `%`, which is wrong in locales that space or reorder the sign
- A `ReactNode` return, which puts UI in a non-UI package
- Splitting the formatted string, which assumes a trailing sign

## An unusable region falls back and logs

**Decision**: `getRegion()` canonicalizes `i18n.region` through `Intl.getCanonicalLocales`, falls back to the default region on rejection, and logs `RegionInvalid` once per distinct bad value. The result is cached against the raw string.

**Date**: 2026-12-09

**Why**: The setting can arrive from the querystring, and a typo like `en_US` would otherwise blank every formatter. A format setting has a safe default, so it degrades and says so in telemetry.

**Rejected**: Validating once at startup, which misses later values. Letting the `RangeError` reach the error boundary. A silent fallback.

## Regional formatting resolves through getRegion

**Decision**: `getRegion()` and `getLanguage()` are exported, and `findLocaleBypasses` flags shipped code that builds `Intl` objects or calls `toLocale*` without passing one. Values with separators, symbols, field order, or collation weight follow `getRegion()`. Display names and enumeration labels follow `getLanguage()`.

**Date**: 2026-12-09

**Why**: An implicit `Intl` locale resolves against the runtime, which `i18n.region` exists to override. The guard ships as a function, so each consuming package asserts it in its own tests and tests that the detector still bites.

**Rejected**: A `useRegion()` hook, because many call sites sit outside React. An ESLint rule, because a test can assert that its own detector still bites. Wrapping every `Intl` API.

## Invalid language tags fall back silently

**Decision**: `getLanguage` falls back to the default language without logging when the active language is invalid or unknown to the runtime. It checks the tag with `Intl.DisplayNames.supportedLocalesOf`.

**Date**: 2026-12-09

**Why**: A structure-only check lets unknown tags through to the runtime's own locale. `getLanguage` runs on hot paths and from error construction, so it must not log.

## periodYear marks whole calendar periods

**Decision**: `periodYear` adds the year only to labels that name a whole calendar period. Single-day, day-span, and fiscal labels do not change. With `periodYear` unset, every label matches the compact style.

**Date**: 2026-12-09

**Why**: A day span such as `Jul 1 – 13` already names its window, and a fiscal label such as `Q1 FY25` already names its year. The option is opt-in, so only callers that set it see a change.

## Dates resolve in UTC and an injectable clock

**Decision**: `formatDate` resolves date fields in `options.timeZone`, else UTC. It resolves the current year for year elision from `options.now`, else the system clock.

**Date**: 2026-12-09

**Why**: An absolute instant (an ISO timestamp, a `Date` built from one) must not shift its calendar day with the runtime's local offset. A caller that resolves a window against an injected clock derives the whole label from that one clock.
