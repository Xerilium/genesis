---
id: logging
title: Logging
description: One Logger that emits severity logs and structured telemetry through pluggable providers, with no personal data
dependencies:
  - runtime-conventions
---

<!-- markdownlint-disable single-title -->

# Feature: Logging

## Purpose

Give every part of a product one way to record severity-tagged diagnostic logs and structured telemetry through pluggable providers. Customer and identity data stay out. What a feature records belongs to that feature. Ends at the Logger, its default providers, and the instrumentation standard; vendor transports belong to their own packages.

## Scenarios

### FR:context: Context integration

Product Engineer needs logging to live on the Context so that every Logger reads its providers and session from one place and two Contexts share nothing.

- **FR:context.extension** (P1): Interface: `LoggingExtension` installs logging on a Context
  > - @req FR:runtime-conventions/context.install.extension
- **FR:context.slots** (P1): Interface: `LoggingSlots` names the registry, session, and `Dangerously` slots
  > - @req FR:runtime-conventions/context.slot.owner
- **FR:context.isolated** (P1): Logging MUST share no provider, buffer, or session between two Contexts
  > - @req FR:runtime-conventions/context.create.isolated
- **FR:context.no-area-imports** (P2): Logging MUST import no other runtime area, only the Context
  > - @req FR:runtime-conventions/pattern.cycles

### FR:logger: Logger

Product Engineer needs a Logger per component so that every record carries the same defaults.

- **FR:logger.@api** (P2): Interface: `Logger.create(context, source)` returns a Logger
- **FR:logger.input** (P2): Source (string) — PascalCase name of the component that emits
- **FR:logger.timestamp** (P1): Logger MUST set `timestamp` when the emit call starts, as an ISO-8601 string with millisecond precision
- **FR:logger.defaults** (P1): Logger MUST set `timestamp`, `source`, `sessionId`, and `userId` on every record
  > - @req FR:logger.timestamp
  > - @req FR:session.@api
- **FR:logger.emit** (P1): Logger MUST call `emit` on every provider in the registry for every record
  > - @req FR:providers.registry
  - **FR:logger.emit.accepts** (P2): Logger MUST skip redaction and `emit` for a provider whose `accepts` returns `false`
- **FR:logger.was-logged** (P2): Interface: `Logger.wasLogged(context, error)` reports whether a Logger of the Context already logged the error
  > - @req FR:log.error.logged

### FR:log: Severity logs

Product Engineer needs to record severity-tagged messages so that app behavior can be debugged from logs.

- **FR:log.@api** (P2): Interface: severity functions
  - **FR:log.@api.debug** (P2): Interface: `logger.debug(action, data?, options?)`
  - **FR:log.@api.warn** (P2): Interface: `logger.warn(action, error?, data?, options?)`
  - **FR:log.@api.error** (P2): Interface: `logger.error(action, error, data?, options?)`
- **FR:log.input** (P2):
  - Action (string) — PascalCase verb or noun phrase that names the operation
  - Error (@req FR:$log-error) — required for `error`; optional for `warn`; not accepted by `debug`
  - Data (object?) — structured context
  - Options (@req FR:$log-options?) — overrides
- **FR:log.severity-modifier** (P1): Logger MUST set `actionModifier` to `debug`, `warning`, or `error` to match the function called
- **FR:log.error** (P1): Logger MUST set `data.error` to `{code, message, source?, correlationId?, innerError?, exceptionName?}` from the supplied error
  - **FR:log.error.inner** (P1): Logger MUST serialize `innerError` recursively in the same shape
  - **FR:log.error.no-detail** (P1): Logger MUST NOT emit any field of the error beyond that shape, including display `detail`
  - **FR:log.error.exception-name** (P2): Logger MUST emit only the class name of a wrapped `exception` as `exceptionName`, never its message
  - **FR:log.error.source** (P1): Logger MUST set the error `source` to its own source when the error names none
    - **FR:log.error.source.keep-origin** (P1): Logger MUST keep the `source` of an error that already names one
  - **FR:log.error.logged** (P2): Logger MUST remember each error that it serializes
- **FR:log.output** (P2): Record (@req FR:$log-record)
  > - @req FR:logger.defaults

### FR:trace: Structured telemetry

Product Engineer needs to count discrete user actions so that usage and one-time signals can be analyzed.

- **FR:trace.@api** (P2): Interface: `logger.trace(action, data?, options?)`
- **FR:trace.input** (P2):
  - Action (string) — PascalCase verb or noun phrase that names what happened
  - Data (object?) — structured context
  - Options (@req FR:$log-options?) — overrides
- **FR:trace.modifier** (P1): Logger MUST set `actionModifier` to `mark`
- **FR:trace.output** (P2): Record (@req FR:$log-record)
  > - @req FR:logger.defaults

### FR:start: Operations

Product Engineer needs to track a long-running operation so that completion rate, duration, and mid-flight signals can be analyzed.

- **FR:start.@api** (P2): Interface: `logger.start(action, data?)` returns an operation handle
- **FR:start.input** (P2):
  - Action (string) — PascalCase verb or noun phrase that names the operation
  - Data (object?) — initial context
- **FR:start.modifier** (P1): Logger MUST emit a record with `actionModifier: "start"` when `logger.start` is called
- **FR:start.operation** (P2): Logger MUST return a handle that shares the source, action, and accumulated data
  - **FR:start.operation.source-action** (P2): Handle MUST use the source and action that `logger.start` set
  - **FR:start.operation.data** (P2): Handle MUST put the data from every earlier call on each record
  - **FR:start.operation.duration** (P1): Handle MUST set `duration` on each record to the milliseconds since `logger.start`, with decimals
  - **FR:start.operation.trace** (P2): Handle MUST expose `trace(data?)` to emit a `mark` record
  - **FR:start.operation.cancel** (P2): Handle MUST expose `cancel(data?)` to emit a `cancel` record
  - **FR:start.operation.fail** (P2): Handle MUST expose `fail(error, data?)` to emit a `fail` record
    > - @req FR:log.error
  - **FR:start.operation.complete** (P2): Handle MUST expose `complete(data?)` to emit a `complete` record
- **FR:start.output** (P2): Record (@req FR:$log-record)
  > - @req FR:logger.defaults

### FR:providers: Providers

Product Engineer needs to register logging providers so that logs reach the sinks that the product chooses, and to read records in the console while debugging.

- **FR:providers.@api** (P2): Interface: `Logger.init(context, {providers})`
- **FR:providers.input** (P2): Providers (@req FR:$log-provider []) — the provider set to install
- **FR:providers.registry** (P1): Registry MUST install the providers on its Context, replacing any prior set
- **FR:providers.buffer** (P2): Registry MUST hold records emitted before `Logger.init` in a default in-memory buffer provider
  - **FR:providers.buffer.fifo** (P2): Buffer MUST evict the oldest record first once it holds 1000 records
  - **FR:providers.buffer.flush** (P2): `Logger.init` MUST replay buffered records in emission order to each new provider, then release the buffer
    - **FR:providers.buffer.flush.redact** (P1): `Logger.init` MUST redact each replayed record for every provider that does not declare `unredacted`
      > - @req FR:redact.bypass
- **FR:providers.isolate** (P1): Logger MUST still deliver a record to the remaining providers when one provider throws
- **FR:providers.console** (P2): Interface: `ConsoleProvider` writes records to the console
  - **FR:providers.console.fail** (P2): Console provider MUST write a `fail` record to `console.error`
  - **FR:providers.console.unredacted** (P2): Console provider MUST declare `unredacted: true`
    > - @req FR:redact.bypass
  - **FR:providers.console.errors-only** (P3): Console provider MUST write only `warning`, `error`, and `fail` records when created with `errorsOnly`
    - **FR:providers.console.errors-only.accepts** (P3): Console provider MUST decline every record that it would drop
    - **FR:providers.console.errors-only.redacted** (P3): Console provider MUST keep redaction on
      > - @req FR:redact.record

### FR:redact: Redaction

Product Engineer needs records scrubbed before they reach a provider so that no identifier or secret leaves the product by accident.

- **FR:redact.@api** (P1): Interface: `Redact.record(record)` returns a deep copy; `Redact.containsRedactable(value)` reports a match
- **FR:redact.record** (P1): Logger MUST redact `data` before dispatch, including the serialized error chain
  - **FR:redact.circular** (P1): Redaction MUST replace a value that refers back to itself with `{circular}` and never throw
  - **FR:redact.bypass** (P2): Logger MUST send the original record to a provider that declares `unredacted: true`
    > - @req FR:$log-provider
  - **FR:redact.preserve** (P1): Redaction MUST keep every value under a key named `correlationId`, and no other key
  - **FR:redact.rules** (P1): Redaction MUST apply these rules in order
    - **FR:redact.rules.email** (P1): Redaction MUST replace each email address with `{email}`, including each address in a run of abutting addresses
    - **FR:redact.rules.bearer-token** (P1): Redaction MUST replace each `Bearer` value, ignoring case, with `{bearer-token}`
    - **FR:redact.rules.jwt** (P1): Redaction MUST replace each JSON Web Token with `{jwt}`
    - **FR:redact.rules.guid** (P1): Redaction MUST replace each GUID, ignoring case, with `{guid}`
  - **FR:redact.linear** (P2): Redaction MUST scan a long string that has no match in time that grows linearly with its length
- **FR:redact.contains** (P2): `Redact.containsRedactable` MUST report a match for any value that `Redact.record` would change, including values under a preserved key

### FR:level: Telemetry level

Product Engineer needs one telemetry level and one opt-out value so that every consumer applies the same user choice.

- **FR:level.@type** (P2): Interface: `LoggingLevel` is `Telemetry`, `Logs`, or `None`
- **FR:level.parse** (P1): `Level.parse(raw)` MUST map the value to a level, ignoring case
  - **FR:level.parse.default** (P1): `Level.parse(raw)` MUST return `Telemetry` for an unset, empty, or unknown value
- **FR:level.opt-out** (P1): `Level.isTelemetryEnabled(level)` MUST return `false` only for `None`
  - **FR:level.opt-out.single-check** (P1): Every consumer that gates telemetry MUST call `Level.isTelemetryEnabled`, never its own `None` test

### FR:session: Session identity

Product Engineer needs every record to carry a session ID and a user ID that no personal data can derive so that records group by session and user without identifying anyone.

- **FR:session.@api** (P1): Interface: `LogSession.get()` returns `{sessionId, userId}`
- **FR:session.session-id** (P1): `LogSession.get()` MUST return a random UUID in `sessionId`, kept in the session store
- **FR:session.user-id** (P1): `LogSession.get()` MUST return a random UUID in `userId`, kept in the user store across sessions
- **FR:session.context-storage** (P2): `LoggingExtension` MUST use the Context storage for both stores when options give none
  > - @req FR:runtime-conventions/builtin.storage
- **FR:session.opaque** (P1): `LogSession` MUST derive each ID from a random source only
- **FR:session.storage-fallback** (P1): `LogSession.get()` MUST return one stable in-memory ID when a store throws or rejects writes
  - **FR:session.storage-fallback.warn-once** (P2): `LogSession` MUST log one warning for each store on its first fallback

### FR:dangerously: Sensitive side channel

Product Engineer needs a reviewed side channel for data that a user typed knowing it would be collected so that the standard pipeline never has to carry it.

- **FR:dangerously.@api** (P1): Interface: `Dangerously.log(source, action, data, options?)`
- **FR:dangerously.settings** (P1): Interface: `DangerousSettings` — readers for the level, the console echo, and the development flag; the application supplies each
- **FR:dangerously.transport** (P1): Interface: `SensitiveTransport.send(record)` — the one destination, set by the application at the composition root
- **FR:dangerously.redaction** (P1): `Dangerously.log` MUST redact `data` unless the call sets `bypassRedaction`
- **FR:dangerously.identifiers** (P1): `Dangerously.log` MUST attach `userId` or `sessionId` only when the call opts in and the level is not `None`
  > - @req FR:level.opt-out.single-check
- **FR:dangerously.pii-guard** (P1): `Dangerously.log` MUST throw in a development build when it would join an identifier to a redactable value that skips redaction
  > - @req FR:redact.contains
- **FR:dangerously.no-transport** (P2): `Dangerously.log` MUST send nothing when no transport is set and the console echo is off
- **FR:dangerously.console** (P2): `Dangerously.log` MUST echo the record that the transport receives to the console when the console echo is on
- **FR:dangerously.no-provider** (P2): `Dangerously` MUST NOT be a `LogProvider`

### FR:instrument: Instrumentation standard

Product Engineer needs one instrumentation standard so that usage and reliability stay comparable across every surface.

- **FR:instrument.@markdown** (P1): Interface: `.xe/standards/logging.md`, the instrumentation rules for engineers and agents to apply
- **FR:instrument.standard** (P1): Standard MUST hold the one copy of the rules for sources, actions, traces, operations, retries, redirects, payloads, and Logger ownership
  > - @req FR:redact.record
  > - @req FR:$log-options
- **FR:instrument.source** (P1): Core package MUST create each of its own Loggers with a PascalCase source
- **FR:instrument.action** (P1): Core package MUST name each of its own actions as a PascalCase verb or noun phrase
- **FR:instrument.terminal** (P2): Core package MUST end each module's `start` handle with `complete`, `fail`, or `cancel`

### Non-functional Requirements

- **NFR:no-customer-data** (P1): A record MUST NOT contain customer data, query text, query results, host names, credentials, or resource identifiers
  > - @req FR:instrument.standard
  > - @req FR:redact.record
  - **NFR:no-customer-data.opaque-ids** (P1): Session MUST return IDs that no one derives from a name, email, or account
    > - @req FR:session.opaque

## Data Model

- **FR:$log-record** (P2): **`LogRecord`** — One emitted record; `actionModifier` tells a severity from telemetry
  - `source` (string) — PascalCase component name set by `Logger.create`
  - `action` (string) — PascalCase name from the caller
  - `actionModifier` (string)
    - Allowed: debug, warning, error, mark, start, cancel, fail, complete
  - `data` (object?) — caller context; for an operation, the data merged up to the emit
  - `sessionId` (string) — session ID (@req FR:session.session-id)
  - `userId` (string) — anonymous user ID (@req FR:session.user-id)
  - `timestamp` (string) — ISO-8601 instant of the emit call
  - `duration` (number) — milliseconds for operation records; `0` for single-action records

- **FR:$log-provider** (P2): **`LogProvider`** — Transport that receives records
  - `emit` (function: `(record: LogRecord) => void`) — called once per record; MUST NOT throw
  - `unredacted` (boolean?) — when `true`, the provider receives the original record. Default: `false`.
  - `accepts` (function: `(record: LogRecord) => boolean`?) — when set, the provider receives only the records that it accepts

- **FR:$log-options** (P2): **`LogOptions`** — Per-call overrides
  - `actionModifier` (string?) — replaces the modifier that the function sets; allowed values match `LogRecord.actionModifier`
  - `duration` (number?) — replaces the duration; for a caller that spans a page boundary

- **FR:$log-error** (P2): **`LogError`** — Error shape that Logger serializes; any error with these fields qualifies
  - `code` (string) — stable error code
  - `message` (string)
  - `source` (string?) — component that owns the failing code
  - `correlationId` (string?)
  - `innerError` (@req FR:$log-error?) — wrapped error
  - `exception` (unknown?) — wrapped native error

## Architecture Constraints

- Decision: A Logger reads its providers, session, and sensitive-channel settings from the Context. A module-level registry cannot serve two Contexts, so scoped use and isolated tests would break.
- Decision: `Logger`, `Level`, and `Redact` are namespace objects. They hold no state. The `Logger` functions take the Context as the first argument.
- Decision: Logging never reads a settings store, the environment, or a global. The application passes each value in through `LoggingExtension` options.
- Decision: The error shape is structural (`LogError`). Logging does not import the errors area, so the two areas share no import cycle.
- Decision: A vendor transport is a `LogProvider` or a `SensitiveTransport` that a separate package supplies. Core holds none.

## External Dependencies

None
