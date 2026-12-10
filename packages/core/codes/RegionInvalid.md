---
code: RegionInvalid
message: Using the default regional format because the configured region is not a valid locale.
severity: informational
category: Localization
source: feature:i18n
related: [CatalogMissing]
---

# RegionInvalid

The `i18n.region` setting is not a structurally valid BCP-47 language tag, so dates, numbers, and currencies render in the default region instead.

## Mitigation

Pick a region again in the app settings, or correct the `i18n.region` value in the URL. `en_US` is the common mistake — the separator is a hyphen, not an underscore.

## Internal notes

Logged by `i18n` when `Intl.getCanonicalLocales` rejects the resolved `i18n.region`. The value can arrive from the querystring provider or persisted user settings, both of which outrank app defaults, so an unvalidated tag would otherwise throw a `RangeError` out of every formatter and blank the app. Logged once per distinct rejected value, since formatters run on every render.
