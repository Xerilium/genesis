---
id: logging
title: Logging
description: One Logger for severity logs and structured telemetry through pluggable providers, free of personal data
dependencies: [runtime-conventions]
---

<!-- markdownlint-disable single-title -->

# Feature: Logging

## Purpose

Give every product one way to record severity logs and structured telemetry through pluggable providers. Keep customer and identity data out of every record. Ends at the Logger, its built-in providers, and the instrumentation standard; vendor transports and what each feature records belong elsewhere.

## Scenarios

### FR:context: Context integration

Product Engineer needs to install logging on a Context so that every Logger reads its providers and session from one place and two Contexts share nothing.

- **FR:context.extension** (P1): Interface: `LoggingExtension` installs logging on a Context
  > - @req FR:runtime-conventions/context.install.extension
- **FR:context.slots** (P1): Interface: `LoggingSlots` names the registry, session, and `Dangerously` slots
  > - @req FR:runtime-conventions/context.slot.owner
- **FR:context.isolated** (P1): `LoggingExtension` MUST give each Context its own providers, buffer, and session
  > - @req FR:runtime-conventions/context.create.isolated
- **FR:context.no-area-imports** (P2): Logging code MUST import no other runtime area, only the Context
  > - @req FR:runtime-conventions/pattern.cycles

### FR:logger: Logger

Product Engineer needs to create a Logger for a component so that every record carries the same defaults.

- **FR:logger.@api** (P2): Interface: `Logger.create(context, source)` returns a Logger
- **FR:logger.was-logged** (P2): Interface: `Logger.wasLogged(context, error)`
- **FR:logger.input** (P2): Source (string) — PascalCase name of the component that emits
- **FR:logger.timestamp** (P1): Logger MUST set `timestamp` when the emit call starts, as an ISO-8601 string with millisecond precision
- **FR:logger.defaults** (P1): Logger MUST set `source`, `sessionId`, and `userId` on every record
  > - @req FR:session.@api
- **FR:logger.emit** (P1): Logger MUST call `emit` on every provider in the registry for every record
  > - @req FR:providers.registry
  - **FR:logger.emit.accepts** (P2): Logger MUST skip redaction and `emit` for a provider whose `accepts` returns `false`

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
  - Options (@req FR:$log-options?) — per-call overrides
- **FR:log.severity-modifier** (P1): Logger MUST set `actionModifier` to `debug`, `warning`, or `error` to match the function called
- **FR:log.error** (P1): Logger MUST set `data.error` to `{code, message, source?, correlationId?, innerError?, exceptionName?}` from the supplied error
  - **FR:log.error.inner** (P1): Logger MUST serialize `innerError` recursively in the same shape
  - **FR:log.error.no-detail** (P1): Logger MUST NOT emit any field of the error beyond that shape, including display `detail`
  - **FR:log.error.exception-name** (P2): Logger MUST emit only the class name of a wrapped `exception` as `exceptionName`, never its message
  - **FR:log.error.source** (P1): Logger MUST set the error `source` to its own source when the error names none
    - **FR:log.error.source.keep-origin** (P1): Logger MUST keep the `source` of an error that already names one
  - **FR:log.error.logged** (P2): Logger MUST report each error that it serialized as logged through `Logger.wasLogged`
- **FR:log.output** (P2): Record (@req FR:$log-record)
  > - @req FR:logger.defaults

### FR:trace: Structured telemetry

Product Engineer needs to count discrete user actions so that usage and one-time signals can be analyzed.

- **FR:trace.@api** (P2): Interface: `logger.trace(action, data?, options?)`
- **FR:trace.input** (P2):
  - Action (string) — PascalCase verb or noun phrase that names what happened
  - Data (object?) — structured context
  - Options (@req FR:$log-options?) — per-call overrides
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

Product Engineer needs to register logging providers so that logs reach the sinks that the product chooses.

- **FR:providers.@api** (P2): Interface: `Logger.init(context, {providers})`; `ConsoleProvider`
- **FR:providers.input** (P2): Providers (@req FR:$log-provider[]) — the provider set to install
- **FR:providers.registry** (P1): Registry MUST hold exactly the providers that `Logger.init` receives
- **FR:providers.buffer** (P2): Registry MUST keep records emitted before `Logger.init` in an in-memory buffer
  - **FR:providers.buffer.fifo** (P2): Buffer MUST evict the oldest record first once it holds 1000 records
  - **FR:providers.buffer.flush** (P2): Registry MUST replay buffered records in emission order to each installed provider, then release the buffer
    - **FR:providers.buffer.flush.redact** (P1): Registry MUST redact each replayed record for every provider that does not declare `unredacted`
      > - @req FR:redact.bypass
    - **FR:providers.buffer.flush.accepts** (P2): Registry MUST skip a replayed record for a provider whose `accepts` returns `false`
- **FR:providers.isolate** (P1): Logger MUST deliver a record to the remaining providers when one provider throws
- **FR:providers.console** (P2): ConsoleProvider MUST write each record that it receives to the console
  - **FR:providers.console.fail** (P2): ConsoleProvider MUST write a `fail` record to `console.error`
  - **FR:providers.console.unredacted** (P2): ConsoleProvider MUST declare `unredacted: true` unless it is created with `errorsOnly`
    > - @req FR:redact.bypass
  - **FR:providers.console.errors-only** (P3): ConsoleProvider MUST write only `warning`, `error`, and `fail` records when created with `errorsOnly`
    - **FR:providers.console.errors-only.accepts** (P3): ConsoleProvider MUST decline every record that it would drop
    - **FR:providers.console.errors-only.redacted** (P3): ConsoleProvider MUST leave `unredacted` false when created with `errorsOnly`
      > - @req FR:redact.record

### FR:redact: Redaction

Product Engineer needs to scrub records before they reach a provider so that no identifier or secret leaves the product by accident.

- **FR:redact.@api** (P1): Interface: `Redact.record(record)`; `Redact.containsRedactable(value)`
- **FR:redact.record** (P1): Logger MUST redact `data` before dispatch, including the serialized error chain
  - **FR:redact.copy** (P1): Redact MUST return a deep copy and leave the input record unchanged
  - **FR:redact.circular** (P1): Redact MUST replace a value that refers back to itself with `{circular}` and never throw
  - **FR:redact.bypass** (P2): Logger MUST send the original record to a provider that declares `unredacted: true`
    > - @req FR:$log-provider
  - **FR:redact.preserve** (P1): Redact MUST keep every value under a key named `correlationId`, and no other key
  - **FR:redact.rules** (P1): Redact MUST apply these rules in order
    - **FR:redact.rules.email** (P1): Redact MUST replace each email address with `{email}`, including each address in a run of abutting addresses
    - **FR:redact.rules.bearer** (P1): Redact MUST replace each `Bearer` value, ignoring case, with `{bearer}`
    - **FR:redact.rules.jwt** (P1): Redact MUST replace each JWT, a three-part value that starts with `eyJ`, with `{jwt}`
    - **FR:redact.rules.guid** (P1): Redact MUST replace each GUID, ignoring case, with `{guid}`
  - **FR:redact.linear** (P2): Redact MUST scan a long string that has no match in time that grows linearly with its length
- **FR:redact.contains** (P2): Redact MUST report a match for any value that `Redact.record` would change, including a value under a preserved key

### FR:level: Telemetry level

Product Engineer needs to apply one telemetry level so that every consumer honors the same user choice.

- **FR:level.@type** (P2): Interface: `LoggingLevel` is `Telemetry`, `Logs`, or `None`
- **FR:level.@api** (P2): Interface: `Level.parse(raw)`; `Level.isTelemetryEnabled(level)`
- **FR:level.parse** (P1): Level MUST map a raw value to a level, ignoring case
  - **FR:level.parse.default** (P1): Level MUST map an unset, empty, or unknown value to `Telemetry`
- **FR:level.opt-out** (P1): Level MUST report telemetry as disabled only for `None`

### FR:session: Session identity

Product Engineer needs to tag every record with a session ID and a user ID that no personal data can derive so that records group by session and user without identifying anyone.

- **FR:session.@api** (P1): Interface: `LogSession.get()` returns `{sessionId, userId}`
- **FR:session.session-id** (P1): LogSession MUST return a random UUID in `sessionId`, kept in the session store
- **FR:session.user-id** (P1): LogSession MUST return a random UUID in `userId`, kept in the user store across sessions
- **FR:session.context-storage** (P2): LoggingExtension MUST use the Context storage for both stores when options give none
  > - @req FR:runtime-conventions/builtin.storage
- **FR:session.opaque** (P1): LogSession MUST derive each ID from a random source only
- **FR:session.storage-fallback** (P1): LogSession MUST return one stable in-memory ID when a store throws or rejects writes
  - **FR:session.storage-fallback.warn-once** (P2): LogSession MUST log one warning for each store on its first fallback

### FR:dangerously: Sensitive side channel

Product Engineer needs to send data that a user typed knowing it would be collected through a reviewed side channel so that the standard pipeline never carries it.

- **FR:dangerously.@api** (P1): Interface: `Dangerously.log(source, action, data, options?)`
- **FR:dangerously.settings** (P1): Interface: `DangerousSettings` — readers for the level, the console echo, and the development flag; the application supplies each
- **FR:dangerously.transport** (P1): Interface: `SensitiveTransport.send(record)` — the one destination, set by the application at the composition root
- **FR:dangerously.input** (P1):
  - Source (string) — PascalCase name of the component that sends
  - Action (string) — PascalCase verb or noun phrase that names what happened
  - Data (object) — the values to send
  - Options (object?) — `userId`, `sessionId`, and `bypassRedaction`, each a boolean that defaults to `false`
- **FR:dangerously.record** (P2): Dangerously MUST send a record with `actionModifier` `mark` and `duration` `0`
- **FR:dangerously.redaction** (P1): Dangerously MUST redact `data` unless the call sets `bypassRedaction`
- **FR:dangerously.identifiers** (P1): Dangerously MUST attach `userId` or `sessionId` only when the call opts in and the level is not `None`
  > - @req FR:level.opt-out
  - **FR:dangerously.identifiers.empty** (P2): Dangerously MUST set an identifier that it does not attach to an empty string
- **FR:dangerously.pii-guard** (P1): Dangerously MUST throw in a development build when it would join an identifier to a redactable value that skips redaction
  > - @req FR:redact.contains
- **FR:dangerously.no-transport** (P2): Dangerously MUST send nothing when no transport is set and the console echo is off
- **FR:dangerously.console** (P2): Dangerously MUST echo the record that the transport receives to the console when the console echo is on
- **FR:dangerously.no-provider** (P2): Dangerously MUST NOT implement `LogProvider`

### FR:instrument: Instrumentation standard

Product Engineer needs to apply one instrumentation standard so that usage and reliability stay comparable across every surface.

- **FR:instrument.@markdown** (P1): Interface: `.xe/standards/logging.md`, the instrumentation rules for engineers and agents to apply
- **FR:instrument.standard** (P1): Standard MUST hold the one copy of the rules for emitting logs and telemetry
  > - @req FR:redact.record
  > - @req FR:$log-options
- **FR:instrument.source** (P1): Core package MUST create each of its own Loggers with a PascalCase source
- **FR:instrument.action** (P1): Core package MUST name each of its own actions as a PascalCase verb or noun phrase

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
  - `emit` (function: `(record: LogRecord) => void`) — called once per record
  - `unredacted` (boolean?) — when `true`, the provider receives the original record. Default: `false`.
  - `accepts` (function: `(record: LogRecord) => boolean`?) — when set, the provider receives only the records that it accepts

- **FR:$log-options** (P2): **`LogOptions`** — Per-call overrides
  - `actionModifier` (string?) — modifier to emit for this call; allowed values match `LogRecord.actionModifier`
  - `duration` (number?) — duration to emit for this call; for a caller that spans a page boundary

- **FR:$log-error** (P2): **`LogError`** — Error shape that Logger serializes; any error with these fields qualifies
  - `code` (string) — stable error code
  - `message` (string)
  - `source` (string?) — component that owns the failing code
  - `correlationId` (string?)
  - `innerError` (@req FR:$log-error?) — wrapped error
  - `exception` (unknown?) — wrapped native error

## Architecture Constraints

- Logging keeps providers, session, and sensitive-channel settings on the Context, never at module level
- Logging never reads a settings store, the environment, or a global; the application passes each value through `LoggingExtension` options
- `Logger`, `Level`, and `Redact` are classes of static members that hold no state
- `LogError` is a structural type; logging does not import the errors area
- A vendor transport is a `LogProvider` or a `SensitiveTransport` that a separate package supplies; core holds none

## External Dependencies

None
