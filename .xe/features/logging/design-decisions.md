# Design Decisions: logging

## Telemetry control is a level that the app reads once

**Decision**: User control over telemetry is the `logging.level` value: `Telemetry`, `Logs`, or `None` (default `Telemetry`). The app reads it once, calls `Logger.init`, and installs the matching providers. The dispatcher does no level check when it emits.

**Rejected**: A binary opt-out, which loses the logs-only middle ground. A per-emit config read, which taxes a hot path for a live change no control produces.

**Date**: 2026-12-09

**Why**: A user must be able to stop telemetry, and a graded level lets a privacy-conscious user keep error and warning logs. Moving the filter to install time removes the per-emit branch.

## The app owns provider registration

**Decision**: The app selects providers from config and calls `Logger.init`. Logging owns each provider contract and ships only the console provider.

**Rejected**: A resolver inside logging, which splits one bootstrap step across two features.

**Date**: 2026-12-09

**Why**: Selecting providers from config is orchestration. `Logger.init` is the registration API.

## Each sink has its own package

**Decision**: Logging owns the rules that every provider shares: registry, buffer, and the rule that only provider modules call `console`. A sink that needs a vendor SDK ships in its own package and loads the SDK on first use.

**Rejected**: Vendor sinks inside logging, which binds provider-wide behavior to one vendor and adds a runtime dependency.

**Date**: 2026-12-09

**Why**: A new provider inherits the shared rules and adds only its own transport.

## Logging defines the error shape it needs

**Decision**: Logging serializes any error that has the `LogError` fields. It does not import an error class.

**Rejected**: Importing the error class from the error package, which would make logging depend on a feature that itself depends on logging.

**Date**: 2026-12-09

**Why**: Logging runs before and without every other feature, so it depends on nothing outside itself and config.

## Redaction covers what has a stable signature

**Decision**: Logger redacts GUIDs, email addresses, bearer values, and JSON Web Tokens. A consumer registers rules for its own identifiers with `registerRedactionRule`. Emit-site discipline (`FR:instrument.payload`) covers the rest.

**Rejected**: Catch-all heuristics, such as flagging any string that contains a query keyword. They add noise without coverage. Vendor-specific rules built in, which tie the Logger to one product.

**Date**: 2026-12-09

**Why**: Free-form names and query text have no anchor that does not also match safe content. The consumer knows which identifiers it handles and keeps that list complete.

## Redaction runs before dispatch in a fixed order

**Decision**: Logger redacts `data` before dispatch and applies the rules in the listed order.

**Rejected**: Call-site discipline alone, which fails when a caller slips.

**Date**: 2026-12-09

**Why**: Redaction before dispatch keeps records within data minimization even when a caller slips. The fixed order keeps a sub-pattern from leaking and keeps a value from being replaced twice.

## The email pattern guards its start boundary

**Decision**: The email pattern starts with a consuming boundary group and the redactor replaces one match at a time. Registered rules SHOULD use the same guard.

**Rejected**: A lookbehind, which older Safari versions lack. Capping input length before the scan, which silently stops redaction on long values.

**Date**: 2026-12-09

**Why**: An unanchored repeat over a broad class re-consumes the same run on every failed attempt, which is quadratic on long input. The guard makes those attempts fail at once.

## Logging owns the session, and the two modules import each other

**Decision**: `logger` reads `sessionId` and `userId` from `session`. `session` reads `logger` only at call time.

**Rejected**: Creating the session Logger at module scope. The binding is not ready while the module loads.

**Date**: 2026-12-09

**Why**: The session warns on storage fallback, so it needs a Logger. Deferring the lookup breaks the load-time cycle.

## Emit rate is unbounded

**Decision**: Per-client emit rate has no cap.

**Rejected**: An arbitrary cap, which could silently drop real telemetry before any usage baseline exists.

**Date**: 2026-12-09

**Why**: The only practical risk is a hostile client that inflates ingest cost. That risk is low until real traffic data sets a threshold.
