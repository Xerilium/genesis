---
id: logging
title: Logging
description: One Logger that emits severity logs and structured telemetry through pluggable providers, with no personal data
dependencies:
  - config-settings
---

<!-- markdownlint-disable single-title -->

# Feature: Logging

## Purpose

Give every part of a product one way to record severity-tagged diagnostic logs and structured telemetry through pluggable providers. Customer and identity data stay out. What a feature records belongs to that feature. Ends at the Logger, its default providers, and the instrumentation standard; sink transports belong to their own packages.

## Scenarios

### FR:providers: Provider registry

Product Engineer needs to register logging providers so that logs reach the sinks that the product chooses.

- **FR:providers.@function** (P2): Interface: `Logger.init({providers})`
- **FR:providers.input** (P2): Providers (@req FR:$log-provider []) — the provider set to install
- **FR:providers.registry** (P1): Logger MUST install the providers in one process-wide registry, replacing any prior set
- **FR:providers.buffer** (P2): Logger MUST hold records emitted before `Logger.init` in a default in-memory buffer provider
  - **FR:providers.buffer.fifo** (P2): Buffer MUST evict the oldest record first once it holds 1000 records
  - **FR:providers.buffer.flush** (P2): `Logger.init` MUST replay buffered records in emission order to each new provider, then release the buffer
    - **FR:providers.buffer.flush.redact** (P1): `Logger.init` MUST redact each replayed record for every provider that does not declare `unredacted`
      > - @req FR:logger.redact.bypass
- **FR:providers.isolate** (P1): Logger MUST still deliver a record to the remaining providers when one provider throws
- **FR:providers.sink** (P2): Provider package MUST NOT load its sink SDK at import

### FR:console: Console provider

Product Engineer needs a console provider so that records can be read in the console while debugging locally.

- **FR:console.@function** (P2): Interface: `consoleProvider()` returns a provider
- **FR:console.write** (P2): Console provider MUST write severities to `console.debug`, `console.warn`, and `console.error`, and all other records to `console.log`
- **FR:console.unredacted** (P2): Console provider MUST declare `unredacted: true`
  > - @req FR:logger.redact.bypass

### FR:level: Telemetry level

Product Engineer needs one telemetry level and one opt-out value so that every consumer applies the same user choice.

- **FR:level.@type** (P2): Interface: `LoggingLevel` is `Telemetry`, `Logs`, or `None`
- **FR:level.@function** (P2): Interface: `readLoggingLevel(config)` returns a `LoggingLevel`
- **FR:level.input** (P2): Config (object with `get(key): string`) — the config reader; Logging reads the `logging.level` key
  > - @req FR:config-settings/read.@function.get
- **FR:level.parse** (P1): `parseLoggingLevel(raw)` MUST map the value to a level, ignoring case
  - **FR:level.parse.default** (P1): `parseLoggingLevel(raw)` MUST return `Telemetry` for an unset, empty, or unknown value
- **FR:level.opt-out** (P1): `isTelemetryEnabled(level)` MUST return `false` only for `None`
  - **FR:level.opt-out.single-check** (P1): Every consumer that gates telemetry MUST call `isTelemetryEnabled`, never its own `None` test

### FR:logger: Logger

Product Engineer needs a Logger per component so that every record carries the same defaults.

- **FR:logger.@function** (P2): Interface: `Logger.create(source)` returns a Logger
- **FR:logger.input** (P2): Source (string) — PascalCase name of the component that emits
- **FR:logger.timestamp** (P1): Logger MUST set `timestamp` when the emit call starts, as an ISO-8601 string with sub-millisecond precision
- **FR:logger.defaults** (P1): Logger MUST set `timestamp`, `source`, `sessionId`, and `userId` on every record
  > - @req FR:logger.timestamp
  > - @req FR:session.@function
- **FR:logger.emit** (P1): Logger MUST call `emit` on every provider in the registry for every record
  > - @req FR:providers.registry
- **FR:logger.redact** (P1): Logger MUST redact `data` before dispatch, including the serialized error chain
  - **FR:logger.redact.error-chain** (P1): Logger MUST redact `message` and `innerError` recursively in the serialized error chain
  - **FR:logger.redact.rules** (P1): Logger MUST apply the redaction rules in the listed order
    - **FR:logger.redact.rules.email** (P1): Logger MUST replace each email address with `{email}`
    - **FR:logger.redact.rules.registered** (P1): Logger MUST apply each registered rule in registration order, after the email rule and before the bearer rule
      > - @req FR:logger.redact.register
    - **FR:logger.redact.rules.bearer** (P1): Logger MUST replace each `Bearer` value, ignoring case, with `{bearer}`
    - **FR:logger.redact.rules.jwt** (P1): Logger MUST replace each JSON Web Token with `{jwt}`
    - **FR:logger.redact.rules.guid** (P1): Logger MUST replace each GUID, ignoring case, with `{guid}`
  - **FR:logger.redact.register** (P1): Interface: `registerRedactionRule({name, pattern, replacement})` adds a rule for an identifier with a stable shape
    - **FR:logger.redact.register.global** (P1): `registerRedactionRule` MUST throw a `TypeError` when `pattern` lacks the global flag
    - **FR:logger.redact.register.unique** (P1): `registerRedactionRule` MUST throw a `TypeError` when a rule with the same `name` exists
  - **FR:logger.redact.preserve** (P1): Logger MUST keep every value under a key named `correlationId` unredacted
    - **FR:logger.redact.preserve.only** (P1): Logger MUST NOT exempt any other key
  - **FR:logger.redact.bypass** (P2): Logger MUST send the original record to a provider that declares `unredacted: true`
    > - @req FR:$log-provider
  - **FR:logger.redact.linear** (P2): Logger MUST redact a 32 KB string with no match in under 100 ms

### FR:session: Session identity

Product Engineer needs every record to carry a session ID and a user ID that no personal data can derive so that records group by session and user without identifying anyone.

- **FR:session.@function** (P1): Interface: `getSession()` returns `{sessionId, userId}`
- **FR:session.session-id** (P1): `getSession()` MUST return a random UUID in `sessionId`, stored in `sessionStorage`, new for each session
- **FR:session.user-id** (P1): `getSession()` MUST return a random UUID in `userId`, stored in `localStorage`, kept across sessions
- **FR:session.opaque** (P1): `getSession()` MUST derive each ID from a random source only
- **FR:session.storage-fallback** (P1): `getSession()` MUST return one stable in-memory ID when a storage is missing or rejects writes
  - **FR:session.storage-fallback.warn-once** (P2): `getSession()` MUST log one warning for each storage on its first fallback

### FR:log: Severity logs

Product Engineer needs to record severity-tagged messages so that app behavior can be debugged from logs.

- **FR:log.@function** (P2): Interface: severity functions:
  - **FR:log.@function.debug** (P2): Interface: `logger.debug(action, data?, options?)`
  - **FR:log.@function.warn** (P2): Interface: `logger.warn(action, error?, data?, options?)`
  - **FR:log.@function.error** (P2): Interface: `logger.error(action, error, data?, options?)`
- **FR:log.input** (P2):
  - Action (string) — PascalCase verb or noun phrase that names the operation
  - Error (@req FR:$log-error) — required for `error`; optional for `warn`; not accepted by `debug`
  - Data (object?) — structured context
  - Options (@req FR:$log-options?) — overrides
- **FR:log.severity** (P1): Logger MUST set `actionModifier` to `debug`, `warning`, or `error` to match the function called
- **FR:log.error** (P1): Logger MUST set `data.error` to `{code, message, source, correlationId?, innerError?, exceptionName?}` from the supplied error
  - **FR:log.error.inner** (P1): Logger MUST serialize `innerError` recursively in the same shape
  - **FR:log.error.no-detail** (P1): Logger MUST NOT emit the error `detail` field
  - **FR:log.error.exception-name** (P2): Logger MUST emit only the class name of a wrapped `exception` as `exceptionName`, never its message
  - **FR:log.error.source** (P1): Logger MUST set the error `source` to its own source when the error names none
    - **FR:log.error.source.keep-origin** (P1): Logger MUST keep the `source` of an error that already names one
- **FR:log.output** (P2): Record (@req FR:$log-record)
  > - @req FR:logger.defaults

### FR:trace: Structured telemetry

Product Engineer needs to count discrete user actions so that usage and one-time signals can be analyzed.

- **FR:trace.@function** (P2): Interface: `logger.trace(action, data?, options?)`
- **FR:trace.input** (P2):
  - Action (string) — PascalCase verb or noun phrase that names what happened
  - Data (object?) — structured context
  - Options (@req FR:$log-options?) — overrides
- **FR:trace.modifier** (P1): Logger MUST set `actionModifier` to `mark`
- **FR:trace.output** (P2): Record (@req FR:$log-record)
  > - @req FR:logger.defaults

### FR:start: Operations

Product Engineer needs to track a long-running operation so that completion rate, duration, and mid-flight signals can be analyzed.

- **FR:start.@function** (P2): Interface: `logger.start(action, data?)` returns an operation handle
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

### FR:instrument: Instrumentation standard

Product Engineer needs one instrumentation standard so that usage and reliability stay comparable across every surface.

- **FR:instrument.source** (P1): Caller MUST create its Logger with a PascalCase source
- **FR:instrument.action** (P1): Caller MUST name every action as a PascalCase verb or noun phrase
- **FR:instrument.behavior** (P1): Caller MUST emit a `trace` for each user action that changes what the product shows or stores
- **FR:instrument.operation** (P1): Caller MUST open a `start` handle for each operation that awaits a network round trip
- **FR:instrument.terminal** (P1): Caller MUST end each `start` handle with `complete`, `fail`, or `cancel`
- **FR:instrument.retry** (P2): Caller MUST emit a record for each retry of a transient failure, with the attempt number
- **FR:instrument.redirect** (P1): Caller MUST emit an outcome that crosses a navigation as a `trace`, not as a `start` handle
  - **FR:instrument.redirect.modifier** (P1): Caller MUST set an explicit `actionModifier` on that `trace`
    > - @req FR:$log-options
- **FR:instrument.payload** (P1): Caller MUST NOT put customer values, query text, host names, or identity claims in `data`
  > - @req FR:logger.redact

### Non-functional Requirements

- **NFR:no-customer-data** (P1): A record MUST NOT contain customer data, query text, query results, host names, credentials, or resource identifiers
  > - @req FR:instrument.payload
  > - @req FR:logger.redact
  - **NFR:no-customer-data.opaque-ids** (P1): `getSession()` MUST return IDs that no one derives from a name, email, or tenant
    > - @req FR:session.opaque
- **NFR:no-dependencies** (P2): Logging package MUST have no runtime dependency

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

- **FR:$log-options** (P2): **`LogOptions`** — Per-call overrides
  - `actionModifier` (string?) — replaces the modifier that the function sets; allowed values match `LogRecord.actionModifier`
  - `duration` (number?) — replaces the duration; for a caller that spans a page boundary

- **FR:$log-error** (P2): **`LogError`** — Error shape that Logger serializes; any error with these fields qualifies
  - `code` (string) — stable error code
  - `message` (string)
  - `source` (string?) — component that owns the failing code
  - `correlationId` (string?)
  - `innerError` (@req FR:$log-error?) — wrapped error
  - `exception` (Error?) — wrapped native error
  - `detail` (string?) — display text; Logger ignores it

## Architecture Constraints

- **AC:no-console** (P2): Source under `packages/logging/src` MUST NOT call `console` outside `providers/`
  > - @req FR:logger.redact
- **AC:session-leaf** (P1): `session` MUST resolve `logger` only at call time, never at module scope
  > - @req FR:session.storage-fallback.warn-once
- **AC:logger-ownership** (P2): An object that logs MUST own its Logger, created with its own `source`
  - **AC:logger-ownership.no-pass** (P2): Caller MUST NOT pass a Logger across an object boundary; it MAY pass a `start` handle for one ongoing operation

## External Dependencies

None
