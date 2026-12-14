---
id: error-handling
title: Error Handling
description: Coded error types and a React boundary that reports the errors nothing else handled
dependencies:
  - error-registry
  - runtime-conventions
---

<!-- markdownlint-disable single-title -->

# Feature: Error Handling

## Purpose

Give every feature one coded error to throw and one boundary that reports the errors nothing else handled. Ends at the error types and the boundary. The codes and their text live in the error registry, and each product renders its own error views.

## Scenarios

### FR:error: Throw a coded error

Product Engineer needs to throw a coded error so that every failure carries a code, a message, a next step, and context without each feature defining its own error shape.

- **FR:error.@class** (P1): Interface: class `AppError`, from `@xerilium/genesis-core`
- **FR:error.@factory** (P1): Interface: `errors.create(code, params?, options?)` on the `ErrorRegistry`, and `AppError.create(errors, code, params?, options?)`
  > - @req FR:error-registry/compose.@api
- **FR:error.input** (P1): Input
  - Registry (`ErrorRegistry`) — where the code is registered
  - Code (string) — typed against the registered codes
  - Params (object?) — values for the `{name}` placeholders in the message; required when the English message has placeholders
  - Source (string?) — origin of the error
  - Correlation ID (string?) — stable identifier from the originating service
  - Exception (unknown?) — original caught value
  - Inner error (@req FR:$app-error?) — cause of this error
  - Detail (string?) — text for display only; may hold user data
- **FR:error.registry** (P1): `AppError` MUST read its message and mitigation from the registry it receives
  > - @req FR:error-registry/compose.lookup
  > - @req FR:error-registry/compose.isolated
  > - @req FR:runtime-conventions/pattern.global
- **FR:error.unregistered** (P1): `AppError` MUST throw a "code not registered" error for a code that its registry does not hold
- **FR:error.lookup** (P1): `AppError` MUST derive its `message` from the registered message, with the params filled in
  - **FR:error.lookup.i18n-first** (P1): `AppError` MUST resolve the message through the active locale first
    > - @req FR:error-registry/compose.input
  - **FR:error.lookup.bundled-fallback** (P1): `AppError` MUST fall back to the registered English message when locale resolution fails
    - **FR:error.lookup.bundled-fallback.no-locale** (P1): `AppError` MUST use the English message when no locale is active
    - **FR:error.lookup.bundled-fallback.missing-entry** (P1): `AppError` MUST use the English message when the locale has no entry for the code
    - **FR:error.lookup.bundled-fallback.non-string** (P1): `AppError` MUST use the English message when the locale returns a value that is not a string
    - **FR:error.lookup.bundled-fallback.warn** (P1): `AppError` MUST log a warning on the fallback path, with the source `AppError`
      > - @req FR:error-registry/compose.@function.collaborators
  - **FR:error.lookup.canonical-partition** (P1): `AppError` MUST require params when the English message has placeholders, whatever the locale returns
  - **FR:error.lookup.placeholder-soft-fail** (P1): `AppError` MUST use the English message when the localized message uses a placeholder that the params lack
    - **FR:error.lookup.placeholder-soft-fail.warn** (P1): `AppError` MUST log a warning on that fallback
    - **FR:error.lookup.placeholder-soft-fail.throw** (P1): `AppError` MUST throw when the params lack a placeholder of the English message
- **FR:error.mitigation** (P1): `AppError` MUST set `mitigation` from the registry for a registered code
  - **FR:error.mitigation.i18n-first** (P1): `AppError` MUST resolve the mitigation through the active locale first, under the key `{code}_mitigation`
    > - @req FR:error-registry/$mitigation-key
  - **FR:error.mitigation.bundled-fallback** (P1): `AppError` MUST fall back to the English mitigation under the same conditions and with the same warning as a message
  - **FR:error.mitigation.no-interpolation** (P1): `AppError` MUST pass mitigation text through with no placeholder filling and no nesting
  - **FR:error.mitigation.missing** (P2): `AppError` MUST leave `mitigation` undefined when the registry holds none for the code
- **FR:error.detail** (P1): `AppError` MUST keep `detail` as given
- **FR:error.output** (P1): Error (@req FR:$app-error) — thrown by the caller

### FR:external: Wrap an external error

Product Engineer needs to wrap an error from an external system so that callers handle it with the same shape as a coded error.

- **FR:external.@class** (P1): Interface: class `ExternalError` with `new ExternalError(code, message, source, options?)`, from `@xerilium/genesis-core`
- **FR:external.input** (P1): Input
  - Code (string) — the external system's code; no registry needs to hold it
  - Message (string) — the external system's message
  - Source (string) — names the external system
  - Correlation ID (string?) — stable identifier from the originating service
  - Exception (unknown?) — original caught value
  - Inner error (@req FR:$app-error?) — cause of this error
  - Detail (string?) — text for display only; may hold user data
- **FR:external.message** (P1): `ExternalError` MUST carry the message as given
- **FR:external.mitigation** (P1): `ExternalError` MUST leave `mitigation` undefined
- **FR:external.base** (P1): `ExternalError` MUST be an `AppError`
- **FR:external.output** (P1): Error (@req FR:$external-error) — thrown by the caller

### FR:unhandled: Catch and report unhandled errors

Product Engineer needs to catch errors that nothing else handled so that failures stay visible and the view does not go blank.

- **FR:unhandled.@error-boundary** (P1): Interface: React component `ErrorBoundary`, from `@xerilium/genesis-core/react`
- **FR:unhandled.input** (P1): Props
  - Context (`Context`) — holds the error registry; the boundary logs and wraps errors through it
    > - @req FR:runtime-conventions/context.output
  - Children (ReactNode) — the subtree to guard
  - On error (function?) — called with the `AppError` that the boundary caught
- **FR:unhandled.boundary** (P1): `ErrorBoundary` MUST catch any error thrown in its React subtree
- **FR:unhandled.metadata** (P1): `ErrorBoundary` MUST call `onError` with an `AppError`
  - **FR:unhandled.metadata.wrap** (P1): `ErrorBoundary` MUST wrap a thrown value that is not an `AppError` as `UnhandledError` with the value as `exception`
    > - @req FR:error-registry/compose.auto-register
  - **FR:unhandled.metadata.passthrough** (P1): `ErrorBoundary` MUST pass an `AppError` through unchanged
- **FR:unhandled.log** (P1): `ErrorBoundary` MUST log every caught error before it calls `onError`, with or without an `onError` function
  - **FR:unhandled.log.owned-logger** (P1): `ErrorBoundary` MUST write to the logger that the registry gives for the source `ErrorBoundary`
    > - @req FR:error-registry/compose.@function.collaborators
  - **FR:unhandled.log.no-prop** (P1): `ErrorBoundary` MUST NOT accept a logger as a prop
  - **FR:unhandled.log.throwing-observer** (P1): `ErrorBoundary` MUST log a second record under a different action when `onError` throws
- **FR:unhandled.fallback** (P1): `ErrorBoundary` MUST render an alert with the code and the message when it catches an error
  - **FR:unhandled.fallback.details** (P2): `ErrorBoundary` MUST show the source, correlation ID, inner errors, and exception in a details disclosure
- **FR:unhandled.reset** (P1): `ErrorBoundary` MUST show its children on every mount, whatever an earlier instance caught
- **FR:unhandled.peer** (P2): Package MUST declare React as an optional peer dependency
- **FR:unhandled.root** (P2): Package root MUST NOT import React
- **FR:unhandled.output** (P1): View (ReactNode) — the children, or the alert when the boundary caught an error

## Data Model

- **FR:$app-error** (P1): **`AppError`** — Structured error for codes that a registry holds.
  - `name` (string) — `AppError`
  - `code` (string) — Stable code that names the failing condition
  - `message` (string) — Readable description, from the registry with the params filled in
  - `mitigation` (string?) — Next steps for a registered code
  - `source` (string?) — Origin of the error
    - Allowed: set at construction, or assigned once afterwards
  - `correlationId` (string?) — Stable identifier from the originating service
    - Allowed: set at construction, or assigned once afterwards
  - `exception` (unknown?) — Original caught value
  - `innerError` (@req FR:$app-error?) — Cause of this error
  - `detail` (string?) — Text for display only
- **FR:$external-error** (P1): **`ExternalError`** — An error from an external system.
  > - @req FR:$app-error
  - `name` (string) — `ExternalError`
  - `code` (string) — The external system's code; no registry needs to hold it
  - `message` (string) — The external system's message, as given
  - `mitigation` (undefined) — Always undefined
  - `source` (string) — Names the external system
  - Relationships: An `ExternalError` is an `AppError`, so it can be the `innerError` of another `AppError`.

## Architecture Constraints

- Decision: `AppError` takes its registry as an argument, and the registry takes the logger and the locale as options. No class reads a global, so two Contexts never share codes.
- Decision: `AppError` and `ExternalError` import from no content package. Content packages extend `RegisteredErrorCodes` and register their own messages.

## External Dependencies

- `react` — optional peer dependency for the `./react` export only
