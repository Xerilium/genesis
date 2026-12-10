---
code: I18nInitFailed
message: Could not start the localization layer.
severity: major
category: Localization
source: feature:i18n
---

# I18nInitFailed

The i18next initialization threw before completing, so the localization layer could not start with the requested configuration. The app retries with a bare English-only instance so the page still mounts.

## Mitigation

1. Reload the page; the retry usually succeeds.
2. If it keeps happening, tell support your browser's language setting so they can check that language's translations.

## Internal notes

Logged by the application bootstrap when `initI18n` throws. The original exception is preserved on `AppError.exception`. The fallback path mounts with `{ en }` only, so reports of this code indicate an issue with non-English catalogs or post-processors, not with rendering itself.
