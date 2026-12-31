---
code: UnhandledError
message: Something went wrong.
severity: critical
category: Reliability
source: feature:error-handling
---

# UnhandledError

A part of the page failed in a way the app did not expect. The page may not work correctly until it is reloaded. This is shown when the failure has no more specific known cause.

## Mitigation

1. Reload the page and try again.
2. If it keeps happening, contact support and send the code, correlation ID, and inner errors that the page shows.

## Internal notes

Surfaced when the React error boundary catches an exception that is not already an `AppError`. The original `Error` is preserved on the wrapping error's `exception` field for telemetry; the boundary's fallback UI is what the user sees. Recurring `UnhandledError` reports usually mean a feature is missing a `try`/`catch` boundary or is throwing raw `Error` instances instead of `AppError`.
