---
code: CatalogLoadFailed
message: Could not load the localized strings for your language.
severity: minor
category: Localization
source: feature:i18n
related: [CatalogMissing]
---

# CatalogLoadFailed

The browser could not fetch or parse the string catalog for the active language. The page falls back to the next candidate language (or English) so it still renders.

## Mitigation

1. Reload the page; the catalog fetch may have been transient.
2. Confirm the device is online and the browser can reach the site's static assets.
3. If a corporate proxy or browser extension is blocking JSON asset fetches, allow them.

## Internal notes

Logged by `i18n` when the app-supplied `loadLanguage` throws (dynamic import network failure or JSON parse error). The original exception is preserved on `AppError.exception`; init falls through to the next candidate language and ultimately the bundled English catalog.
