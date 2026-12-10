---
code: MissingKey
message: A string is missing from the localization catalog.
severity: minor
category: Localization
source: feature:i18n
---

# MissingKey

A part of the page requested a translated string that was not present in the active language's catalog. The raw key was rendered instead.

## Mitigation

1. Reload the page; if the issue persists, the catalog is genuinely missing the entry.
2. Contact support and include the key name shown in the page so it can be added in a future release.

## Internal notes

Logged by `i18n`'s `missingKeyHandler` on every cache miss. Build validation ensures non-English catalogs match the English key set, so a `MissingKey` at runtime usually means the calling code references a key that no longer exists in any catalog. Telemetry includes the key, namespace, and active language for triage.
