# @xerilium/genesis-logging

One Logger for severity logs and structured telemetry. Records go to pluggable providers. Customer and identity data stay out.

Spec: [`.xe/features/logging/spec.md`](../../.xe/features/logging/spec.md).

## Use

```ts
import {
  Logger,
  consoleProvider,
  isTelemetryEnabled,
  readLoggingLevel,
} from "@xerilium/genesis-logging";

// At startup. `Config` comes from the config package.
const level = readLoggingLevel(Config); // reads `logging.level`
const providers = [consoleProvider()];
// Add a sink provider only when `isTelemetryEnabled(level)` is true.
// A sink for `Logs` keeps `debug`, `warning`, and `error` records only.
Logger.init({ providers });

// In a component.
const logger = Logger.create("Checkout");
logger.trace("ItemAdded", { count: 2 });

const op = logger.start("LoadOrders");
op.complete({ rows: 10 });
```

Records emitted before `Logger.init` wait in a buffer of 1000. `Logger.init` replays them to the new providers.

## Redaction

Logger redacts email addresses, bearer values, JSON Web Tokens, and GUIDs in `data`. Add rules for your own identifiers with `registerRedactionRule`.

## Providers

A provider has `emit(record)` and an optional `unredacted` flag. Sink providers that need a vendor SDK ship in their own packages.

## Develop

```sh
pnpm --filter @xerilium/genesis-logging typecheck
pnpm --filter @xerilium/genesis-logging test
pnpm --filter @xerilium/genesis-logging build
```
