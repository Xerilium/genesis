---
id: error-handling
title: Error Handling
description: Coded error classes and a React error boundary that logs and reports unhandled errors
dependencies:
  - error-registry
  - runtime-conventions
---

<!-- markdownlint-disable single-title -->

# Feature: Error Handling

## Purpose

Give every feature one coded error type to throw and one boundary that catches and reports the errors nothing else handled. Which codes exist and what they say belongs to the error registry. Ends at the error types and the boundary; each product renders its own error views.

## Scenarios

### FR:error: Throw a coded error

Product Engineer needs to throw a structured error so that every failure carries a code, a message, a next step, and context without each feature defining its own error shape.

- **FR:error.@class** (P1): Interface: class `AppError` and class `ExternalError`, from `@xerilium/genesis-core`
- **FR:error.@factory** (P1): Interface: `errors.create(code, params?, options?)` on the `ErrorRegistry`, and `AppError.create(errors, code, params?, options?)`, which build an error from a registered code and typed params
  - > - @req FR:error-registry/compose.@api
- **FR:error.@class.external** (P1): Interface: `new ExternalError(code, message, source, options?)`, which wraps an error from an external system
- **FR:error.@class.internal** (P2): Interface: `new AppError(errors, code, params?, options?)`, which the factory calls; prefer the factory for its per-code typing
- **FR:error.input** (P1): Input
  - Registry (`ErrorRegistry`) — where the code is registered; not needed for `ExternalError`
  - Code (string) — typed against the registered code union for `AppError`; any string for `ExternalError`
  - Params (object?) — values for the `{name}` placeholders in a formatted code; required only when the template has placeholders
  - Message (string) — required for `ExternalError`; carried as given
  - Source (string?) — origin of the error; required for `ExternalError`, where it names the external system
  - Correlation ID (string?) — stable identifier from the originating service
  - Exception (unknown?) — original caught value
  - Inner error (@req FR:$app-error?) — nested cause for chained errors
  - Detail (string?) — text for display only; may hold user data
- **FR:error.registry** (P1): `AppError` MUST read its message and next step from the registry it receives, never from a global
  - > - @req FR:error-registry/compose.lookup
  - > - @req FR:error-registry/compose.isolated
- **FR:error.lookup** (P1): `AppError` MUST derive its `message` from the registered template, with params filled in
  - **FR:error.lookup.external** (P1): `ExternalError` MUST carry its external `message` as given
  - **FR:error.lookup.i18n-first** (P1): `AppError` MUST resolve the message through the active locale first
    - > - @req FR:error-registry/compose.collaborators
  - **FR:error.lookup.bundled-fallback** (P1): `AppError` MUST fall back to the registered English template when locale resolution fails
    - **FR:error.lookup.bundled-fallback.no-locale** (P1): `AppError` MUST use the English template when no locale is active
    - **FR:error.lookup.bundled-fallback.missing-entry** (P1): `AppError` MUST use the English template when the locale has no entry for the code
    - **FR:error.lookup.bundled-fallback.non-string** (P1): `AppError` MUST use the English template when the locale returns a value that is not a string
    - **FR:error.lookup.bundled-fallback.warn** (P1): `AppError` MUST log a warning on the fallback path, with the source `AppError`
  - **FR:error.lookup.canonical-partition** (P1): `AppError` MUST decide whether a code is formatted from the English template, never the localized one
  - **FR:error.lookup.placeholder-soft-fail** (P1): `AppError` MUST use the English template when the localized template uses a placeholder that the params lack
    - **FR:error.lookup.placeholder-soft-fail.warn** (P1): `AppError` MUST log a warning on that fallback
    - **FR:error.lookup.placeholder-soft-fail.throw** (P1): `AppError` MUST throw only when the params are absent or incomplete for the English template
- **FR:error.mitigation** (P1): `AppError` MUST resolve its `mitigation` for a registered code from the registry
  - **FR:error.mitigation.external** (P1): `ExternalError` MUST carry no mitigation
  - **FR:error.mitigation.i18n-first** (P1): `AppError` MUST resolve the mitigation through the active locale first, with the key `{code}_mitigation`
  - **FR:error.mitigation.bundled-fallback** (P1): `AppError` MUST fall back to the English mitigation under the same conditions and warning as a message
  - **FR:error.mitigation.no-interpolation** (P1): `AppError` MUST pass mitigation text through without placeholder filling or nesting
  - **FR:error.mitigation.missing** (P2): `AppError` MUST leave `mitigation` undefined when the registry holds none for the code
- **FR:error.detail** (P1): `AppError` MUST carry the optional `detail` as given for a view to show
  - A logger MAY omit `detail` from its records, because a raw external message may hold user data
- **FR:error.unregistered** (P1): `AppError` MUST throw a "code not registered" error for a code that its registry does not hold

### FR:unhandled: Catch and report unhandled errors

Product Engineer needs a boundary that catches errors nothing else handled so that failures stay visible and the view does not go blank.

- **FR:unhandled.@error-boundary** (P1): Interface: React component `ErrorBoundary`, from `@xerilium/genesis-core/react`
- **FR:unhandled.input** (P1): Props
  - Context (`Context`) — holds the error registry; the boundary logs and wraps errors through it
  - Children (ReactNode) — the subtree to guard
  - On error (function?) — called with the `AppError` that the boundary caught
- **FR:unhandled.boundary** (P1): `ErrorBoundary` MUST catch any error thrown in its React subtree
- **FR:unhandled.metadata** (P1): `ErrorBoundary` MUST call `onError` with an `AppError`
  - **FR:unhandled.metadata.wrap** (P1): `ErrorBoundary` MUST wrap a thrown value that is not an `AppError` as `UnhandledError` with the value as `exception`
  - **FR:unhandled.metadata.passthrough** (P1): `ErrorBoundary` MUST pass an `AppError` through unchanged
- **FR:unhandled.log** (P1): `ErrorBoundary` MUST log every caught error before it calls `onError`, with or without an `onError` function
  - **FR:unhandled.log.owned-logger** (P1): `ErrorBoundary` MUST write to the logger that the Context gives for the source `ErrorBoundary`
  - **FR:unhandled.log.no-prop** (P1): `ErrorBoundary` MUST NOT accept a logger as a prop
  - **FR:unhandled.log.throwing-observer** (P1): `ErrorBoundary` MUST log a second record under a different action when `onError` throws
- **FR:unhandled.fallback** (P1): `ErrorBoundary` MUST render an alert with the code and the message when it catches an error
  - **FR:unhandled.fallback.details** (P2): `ErrorBoundary` MUST show the source, correlation ID, inner errors, and exception in a details disclosure
- **FR:unhandled.reset** (P1): `ErrorBoundary` MUST start each new instance in a clean state with no prior error shown
- **FR:unhandled.peer** (P2): The package MUST declare React as an optional peer dependency
- **FR:unhandled.root** (P2): The root export MUST NOT import React

## Data Model

- **FR:$app-error** (P1): **`AppError`** — Structured error for codes that the registry owns
  - `code` (string) — Stable code that names the failing condition
  - `message` (string) — Readable description, from the registry with params filled in
  - `mitigation` (string?) — Next steps for a registered code; undefined for `ExternalError`
  - `source` (string?) — Origin of the error; a logger MAY set it once
  - `correlationId` (string?) — Stable identifier from the originating service; a boundary MAY set it once after construction
  - `exception` (unknown?) — Original caught value
  - `innerError` (@req FR:$app-error?) — Nested cause for chained errors
  - `detail` (string?) — Text for display only
    > - @req FR:error.detail

- **FR:$external-error** (P1): **`ExternalError`** — An error from an external system; extends `AppError`

  > - @req FR:$app-error
  - `code` (string) — The external system's code; need not be registered
  - `message` (string) — The external system's message, as given
  - `mitigation` (undefined) — Always undefined
  - `source` (string) — Required; names the external system
  - Relationships: An `ExternalError` is an `AppError`, so it can be the `innerError` of another `AppError`.

## Architecture Constraints

- Decision: `AppError` takes its registry as an argument, and the registry takes the logger and the locale as options. No class reads a global, so the old lazy logger lookup is gone and two Contexts never share codes.
- Decision: `AppError` and `ExternalError` do not import from any content package. Content packages extend `RegisteredErrorCodes` and register their own messages.

## External Dependencies

- `react` — optional peer dependency for the `./react` export only
