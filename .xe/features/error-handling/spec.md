---
id: error-handling
title: Error Handling
description: Coded error classes and a React error boundary that logs and reports unhandled errors
dependencies:
  - error-registry
  - logging
---

<!-- markdownlint-disable single-title -->

# Feature: Error Handling

## Purpose

Give every feature one coded error type to throw and one boundary that catches and reports the errors nothing else handled. Which codes exist and what they say belongs to the error registry. Ends at the error types and the boundary; each product renders its own error views.

## Scenarios

### FR:error: Throw a coded error

Product Engineer needs to throw a structured error so that every failure carries a code, a message, a next step, and context without each feature defining its own error shape.

- **FR:error.@package** (P1): Interface: npm package `@xerilium/genesis-errors`, export `.`, with `AppError`, `ExternalError`, and the types that go with them
- **FR:error.@factory** (P1): Interface: `AppError.create(code, params?, options?)`, which builds an error from a registered code and typed params
- **FR:error.@external** (P1): Interface: `new ExternalError(code, message, source, options?)`, which wraps an error from an external system
- **FR:error.@configure** (P1): Interface: `configureErrors({ catalog?, localizer?, logger? })`, which connects the registry, the active locale, and the logger
- **FR:error.input** (P1):
  - Code (string) — typed against the registered code union for `AppError`; any string for `ExternalError`
  - Params (object?) — values for the `{name}` placeholders in a formatted code; required only when the template has placeholders
  - Message (string) — required for `ExternalError`; carried as given
  - Source (string?) — origin of the error; required for `ExternalError`, where it names the external system
  - Correlation ID (string?) — stable identifier from the originating service
  - Exception (unknown?) — original caught value
  - Inner error (@req FR:$app-error?) — nested cause for chained errors
  - Detail (string?) — text for display only; may hold user data
- **FR:error.typed** (P1): `AppError` MUST type its code and params from the `RegisteredErrorCodes` interface that content packages extend
  - **FR:error.typed.open** (P2): `AppError` MUST accept any string code while no package extends `RegisteredErrorCodes`
- **FR:error.catalog** (P1): `AppError` MUST read its message and next step from the configured catalog
  > - @req FR:error-registry/compose.lookup
  - **FR:error.catalog.default** (P1): `AppError` MUST ship a built-in catalog that holds the `ErrorUnhandled` code
  - **FR:error.catalog.builtin-fallback** (P1): `AppError` MUST read a built-in code from the built-in catalog when the configured catalog lacks it
- **FR:error.lookup** (P1): `AppError` MUST derive its `message` from the catalog template, with params filled in
  - **FR:error.lookup.external** (P1): `ExternalError` MUST carry its external `message` as given
  - **FR:error.lookup.i18n-first** (P1): `AppError` MUST resolve the message through the configured localizer first
  - **FR:error.lookup.bundled-fallback** (P1): `AppError` MUST fall back to the catalog English template when localizer resolution fails
    - **FR:error.lookup.bundled-fallback.no-localizer** (P1): `AppError` MUST use the English template when no localizer is configured
    - **FR:error.lookup.bundled-fallback.missing-entry** (P1): `AppError` MUST use the English template when the localizer has no entry for the code
    - **FR:error.lookup.bundled-fallback.non-string** (P1): `AppError` MUST use the English template when the localizer returns a value that is not a string
    - **FR:error.lookup.bundled-fallback.warn** (P1): `AppError` MUST log a warning on the fallback path
  - **FR:error.lookup.canonical-partition** (P1): `AppError` MUST decide whether a code is formatted from the English template, never the localized one
  - **FR:error.lookup.placeholder-soft-fail** (P1): `AppError` MUST use the English template when the localized template uses a placeholder that the params lack
    - **FR:error.lookup.placeholder-soft-fail.warn** (P1): `AppError` MUST log a warning on that fallback
    - **FR:error.lookup.placeholder-soft-fail.throw** (P1): `AppError` MUST throw only when the params are absent or incomplete for the English template
- **FR:error.mitigation** (P1): `AppError` MUST resolve its `mitigation` for a registered code from the catalog
  - **FR:error.mitigation.external** (P1): `ExternalError` MUST carry no mitigation
  - **FR:error.mitigation.i18n-first** (P1): `AppError` MUST resolve the mitigation through the localizer first, with the key `{code}_mitigation`
  - **FR:error.mitigation.bundled-fallback** (P1): `AppError` MUST fall back to the English mitigation under the same conditions and warning as a message
  - **FR:error.mitigation.no-interpolation** (P1): `AppError` MUST pass mitigation text through without placeholder filling
    - **FR:error.mitigation.no-interpolation.literal-braces** (P1): `AppError` MUST keep a `{name}`-shaped value in mitigation text unchanged
  - **FR:error.mitigation.missing** (P2): `AppError` MUST leave `mitigation` undefined when the catalog holds none for the code
- **FR:error.detail** (P1): `AppError` MUST carry the optional `detail` as given for a view to show
  - **FR:error.detail.no-log** (P1): The default logger MUST omit `detail` from every record
    - A raw external message in `detail` may hold user data
- **FR:error.unregistered** (P1): `AppError` MUST throw a "code not registered" error for a code that no catalog holds
- **FR:error.logger** (P2): `AppError` MUST send fallback warnings to the configured logger
  > - @req FR:logging/log.@function.warn
  - **FR:error.logger.default** (P2): `AppError` MUST send warnings to the console when no logger is configured
- **FR:error.reset** (P3): `configureErrors` MUST restore every default when called with no argument

### FR:unhandled: Catch and report unhandled errors

Product Engineer needs a boundary that catches errors nothing else handled so that failures stay visible and the view does not go blank.

- **FR:unhandled.@react** (P1): Interface: npm package `@xerilium/genesis-errors`, export `./react`, with the `ErrorBoundary` component
- **FR:unhandled.input** (P1):
  - Children (ReactNode) — the subtree to guard
  - On error (function?) — called with the `AppError` that the boundary caught
  - Fallback (function?) — renders the view for a caught error; receives the `AppError`
- **FR:unhandled.boundary** (P1): `ErrorBoundary` MUST catch any error thrown in its React subtree
- **FR:unhandled.metadata** (P1): `ErrorBoundary` MUST call `onError` with an `AppError`
  - **FR:unhandled.metadata.wrap** (P1): `ErrorBoundary` MUST wrap a thrown value that is not an `AppError` as `ErrorUnhandled` with the value as `exception`
  - **FR:unhandled.metadata.passthrough** (P1): `ErrorBoundary` MUST pass an `AppError` through unchanged
- **FR:unhandled.log** (P1): `ErrorBoundary` MUST log every caught error before it calls `onError`, with or without an `onError` function
  - **FR:unhandled.log.owned-logger** (P1): `ErrorBoundary` MUST NOT accept a logger as a prop
  - **FR:unhandled.log.configured-logger** (P1): `ErrorBoundary` MUST write to the logger from `configureErrors`
  - **FR:unhandled.log.throwing-observer** (P1): `ErrorBoundary` MUST log a second record under a different action when `onError` throws
- **FR:unhandled.fallback** (P1): `ErrorBoundary` MUST render a fallback view when it catches an error
  - **FR:unhandled.fallback.default** (P1): `ErrorBoundary` MUST render an alert with the code, the message, and the next step when no `fallback` is set
  - **FR:unhandled.fallback.class** (P2): `ErrorBoundary` MUST mark the default alert with the class `gen-error-boundary`
  - **FR:unhandled.fallback.details** (P2): `ErrorBoundary` MUST show the source, correlation ID, inner errors, and exception in a details disclosure
  - **FR:unhandled.fallback.detail-text** (P2): `ErrorBoundary` MUST show the `detail` text in the details disclosure
  - **FR:unhandled.fallback.custom** (P2): `ErrorBoundary` MUST render the result of `fallback` in place of the default alert
- **FR:unhandled.reset** (P1): `ErrorBoundary` MUST start each new instance in a clean state with no prior error shown
- **FR:unhandled.peer** (P2): The package MUST declare React as an optional peer dependency

## Data Model

- **FR:$app-error** (P1): **`AppError`** — Structured error for codes that the registry owns
  - `code` (string) — Stable code that names the failing condition
  - `message` (string) — Readable description, from the catalog with params filled in
  - `mitigation` (string?) — Next steps for a registered code; undefined for `ExternalError`
  - `source` (string?) — Origin of the error; a logger MAY set it once
  - `correlationId` (string?) — Stable identifier from the originating service; a boundary MAY set it once after construction
  - `exception` (unknown?) — Original caught value
  - `innerError` (@req FR:$app-error?) — Nested cause for chained errors
  - `detail` (string?) — Text for display only; the default logger omits it
    > - @req FR:error.detail

- **FR:$external-error** (P1): **`ExternalError`** — An error from an external system; extends `AppError`

  > - @req FR:$app-error
  - `code` (string) — The external system's code; need not be registered
  - `message` (string) — The external system's message, as given
  - `mitigation` (undefined) — Always undefined
  - `source` (string) — Required; names the external system
  - Relationships: An `ExternalError` is an `AppError`, so it can be the `innerError` of another `AppError`.

- **FR:$catalog** (P1): **`ErrorCatalog`** — The registry view that `AppError` reads
  - `message(code)` (string?) — English template for a code; undefined when unregistered
  - `mitigation(code)` (string?) — English next steps for a code; undefined when none

- **FR:$localizer** (P1): **`ErrorLocalizer`** — The active locale view that `AppError` reads
  - `language` (string) — Active language tag
  - `has(key)` (boolean) — True when the catalog for the language holds the key
  - `get(key)` (unknown) — Value for the key

- **FR:$logger** (P1): **`ErrorLogger`** — The logger view that `AppError` and `ErrorBoundary` write to
  - `warn(action, data?)` — Log a warning
  - `error(action, error, data?)` — Log an error with its `AppError`

## Architecture Constraints

- `AppError` and `ExternalError` MUST NOT import from any content package. Content packages extend `RegisteredErrorCodes` and register their own messages.
- The package root export MUST NOT import React.

## External Dependencies

- `react` — peer dependency for the `./react` export only
