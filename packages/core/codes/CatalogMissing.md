---
code: CatalogMissing
message: Showing English because no catalog is available for your language.
severity: informational
category: Localization
source: feature:i18n
related: [CatalogLoadFailed]
---

# CatalogMissing

No string catalog is available for the active language and none of the fallback candidates resolved either. The page renders in English.

## Mitigation

No user action is required. If your language should be supported, tell support its name so they can look into the missing translations.

## Internal notes

Logged by `i18n` after every fallback candidate exhausts without producing a catalog. Distinct from `CatalogLoadFailed`, which fires per failed attempt; this fires once at the end of the chain. The bundled English catalog is the final fallback so rendering always succeeds.
