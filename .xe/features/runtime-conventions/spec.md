---
id: runtime-conventions
title: Runtime Conventions
description: One pattern for Genesis TypeScript code, the Context that shares services, and the tooling that enforces both
dependencies: []
---

<!-- markdownlint-disable single-title -->

# Feature: Runtime Conventions

## Purpose

Give every Genesis runtime package one way to hold behavior, share services, and test them. A reader predicts any package from any other, and a tool enforces the pattern.

## Scenarios

### FR:pattern: Code pattern

Product Engineer needs to write every runtime package to one code pattern so that any package reads, extends, and tests the same way.

- **FR:pattern.unit** (P1): Package MUST express each capability as a class or a namespace object
  - **FR:pattern.unit.class** (P1): Class MUST receive its Context through its constructor
  - **FR:pattern.unit.helper** (P2): Package MUST keep a stateless helper in a named class or a namespace object
  - **FR:pattern.unit.namespace** (P2): Namespace object MUST hold no mutable state
- **FR:pattern.exports** (P1): Package MUST NOT export a loose function
- **FR:pattern.state** (P1): Package MUST NOT hold mutable state at module level
  - **FR:pattern.state.owner** (P1): Class instance MUST own the state that a module would otherwise hold
  - **FR:pattern.state.shared** (P1): Context MUST hold state that more than one class shares
- **FR:pattern.global** (P1): Class MUST read another area's service from its Context and never from a global
- **FR:pattern.cycles** (P2): Package MUST break a dependency cycle between areas by passing the Context
- **FR:pattern.names** (P2): Package MUST expose one public name for each concept
  - **FR:pattern.names.types** (P2): Package MUST give an interface or type a name different from the class it describes
- **FR:pattern.tests** (P1): Test MUST build a fresh Context for each test file or test case
  - **FR:pattern.tests.reset** (P1): Package MUST NOT export a function that resets state for tests

### FR:context: Context and composition root

Product Engineer needs to build one Context at the composition root so that every class gets its services from one place.

- **FR:context.@api** (P1): Interface: `Genesis.create(options)`, `context.get(slot)`, `context.has(slot)`, `builder.provide(slot, value)`, and `builder.provideFactory(slot, factory)`
- **FR:context.input** (P1): Options
  - Extensions (`ContextExtension[]`) — installed in order; default none
  - Clock (`Clock`) — default the system clock
  - Storage (`KeyValueStore`) — default an in-memory store
- **FR:context.create** (P1): Genesis MUST return a separate Context on every call
  - **FR:context.create.isolated** (P1): Genesis MUST share no state between two Contexts
- **FR:context.builtin** (P1): Genesis MUST register the clock and storage slots before it installs an extension
- **FR:context.install** (P1): Genesis MUST install each extension in the order given
  - **FR:context.install.extension** (P1): Extension MUST register its values through the `ContextBuilder` it receives
  - **FR:context.install.failure** (P2): Genesis MUST throw an error that names the extension when the extension throws while it installs
    - **FR:context.install.failure.cause** (P3): Genesis MUST keep the error that the extension threw as the cause
- **FR:context.slot** (P1): Slot MUST name one service and carry the type of that service
  - **FR:context.slot.identity** (P1): Context MUST treat two slots as the same slot only when they are the same object
  - **FR:context.slot.owner** (P2): Area MUST own the slot for its own service
- **FR:context.provide** (P1): ContextBuilder MUST accept one value for each slot
  - **FR:context.provide.duplicate** (P1): ContextBuilder MUST throw when a slot already has a value
  - **FR:context.provide.factory** (P1): ContextBuilder MUST accept a factory for a slot, which takes the Context and returns the value
    - **FR:context.provide.factory.lazy** (P1): Context MUST run the factory on the first read of the slot
    - **FR:context.provide.factory.once** (P1): Context MUST return the same value on every later read of the slot
    - **FR:context.provide.factory.circular** (P1): Context MUST throw an error that names the slot when a factory reads its own slot while it runs
    - **FR:context.provide.factory.retry** (P2): Context MUST run a factory again on the next read when the factory threw on the earlier read
- **FR:context.read** (P1): Context MUST return the value registered for a slot
  - **FR:context.read.has** (P2): Context MUST report whether a slot has a value
  - **FR:context.read.missing** (P1): Context MUST throw an error that names the slot when it has no value
- **FR:context.sealed** (P1): Context MUST NOT accept a registration after `Genesis.create` returns
- **FR:context.output** (P1): Context (`Context`) — read-only; holds one value for each registered slot

### FR:builtin: Clock and storage

Product Engineer needs to read a clock and a store from every Context so that time and persistence can change under test.

- **FR:builtin.@api** (P1): Interface: `Slots.clock` and `Slots.storage`
- **FR:builtin.clock** (P1): Clock MUST return the current time as a `Date` from `now()`
  - **FR:builtin.clock.default** (P2): Genesis MUST use the system time when options give no clock
- **FR:builtin.storage** (P1): Store MUST offer `getItem`, `setItem`, and `removeItem` for string values
  - **FR:builtin.storage.missing** (P2): Store MUST return null for a key that is not set
  - **FR:builtin.storage.default** (P2): Genesis MUST use an in-memory store when options give no storage
  - **FR:builtin.storage.instance** (P1): Memory store MUST keep its values in the instance, never in the module

### FR:testing: Test support

Product Engineer needs to build a fresh Context with a fixed clock in tests so that tests stay isolated and repeatable.

- **FR:testing.@api** (P1): Interface: `TestContext.create(options)`, `new FrozenClock(year)`, and `FrozenClock.freeze(year)`
- **FR:testing.input** (P1): Options
  - Year (number) — the frozen year; required unless a clock is given
  - Clock (`Clock`) — used in place of the frozen clock
  - Storage (`KeyValueStore`) — default an in-memory store
  - Extensions (`ContextExtension[]`) — installed in order; default none
- **FR:testing.context** (P1): TestContext MUST return a separate Context with a `FrozenClock` unless options give a clock
- **FR:testing.clock** (P1): FrozenClock MUST report a fixed instant on 15 June of a year that the caller gives
  - **FR:testing.clock.year** (P1): FrozenClock MUST take the year as an argument and keep no default year
  - **FR:testing.clock.zone** (P2): FrozenClock MUST pick a date inside that year in every time zone
- **FR:testing.freeze** (P1): FrozenClock MUST pin `Date` for a test file when the file calls `FrozenClock.freeze(year)`
  - **FR:testing.freeze.scope** (P2): FrozenClock MUST fake `Date` only
  - **FR:testing.freeze.restore** (P1): FrozenClock MUST restore real timers after the file's tests

### FR:lint: Lint enforcement

Product Engineer needs to see each pattern violation in lint so that a violation fails before review.

- **FR:lint.@config** (P1): Interface: `eslint.config.js` at the repository root
- **FR:lint.scope** (P1): Lint MUST apply the pattern rules to shipped source in `packages/*/src`
  - **FR:lint.scope.tests** (P1): Lint MUST skip the pattern rules for tests and test support
- **FR:lint.state** (P1): Lint MUST report as an error each of these at module level
  - **FR:lint.state.binding** (P1): Lint MUST report a `let` or `var` declaration
  - **FR:lint.state.collection** (P1): Lint MUST report a `Map`, `Set`, `WeakMap`, or `WeakSet` created at module level
  - **FR:lint.state.literal** (P2): Lint MUST report an empty array or empty object literal bound at module level
- **FR:lint.reset** (P1): Lint MUST report as an error an export or a class member with a `_reset` prefix
- **FR:lint.loose** (P1): Lint MUST report as an error an exported function declaration or an exported function value
  - **FR:lint.loose.list** (P2): Lint MUST report an export list of local names
  - **FR:lint.loose.namespace** (P2): Lint MUST accept an exported object whose members are functions
- **FR:lint.console** (P1): Lint MUST report `console` use in shipped source as an error
  - **FR:lint.console.exclusions** (P2): Lint MUST allow `console` in tests, scripts, and the console log provider
- **FR:lint.traceability** (P2): Lint MUST report these traceability defects
  - **FR:lint.traceability.header** (P2): Lint MUST report an `@req` tag in a file header or at the end of a code line
  - **FR:lint.traceability.string** (P2): Lint MUST report an `@req` tag inside a string
- **FR:lint.dependency** (P2): Lint MUST report an import in shipped source of a package that is not a runtime dependency
  - **FR:lint.dependency.types** (P3): Lint MUST accept a type-only import
  - **FR:lint.dependency.builtin** (P3): Lint MUST accept an import with the `node:` prefix
- **FR:lint.guard** (P2): Test MUST fail when the lint configuration does not apply a rule to a path that the rule covers

### FR:tooling: Shared tooling

Product Engineer needs to start every package from shared build and test tooling so that every package uses the same setup.

- **FR:tooling.@pkg** (P1): Interface: Package `@xerilium/genesis-core` at `packages/core`, built with TypeScript to `dist`
  - **FR:tooling.@pkg.areas** (P2): Package MUST hold each runtime area under `src/<area>/`
- **FR:tooling.tsconfig** (P1): Package `@xerilium/genesis-tsconfig` MUST offer these presets
  - **FR:tooling.tsconfig.base** (P1): `base.json` MUST turn on strict mode, ES2022, bundler resolution, and `noUncheckedIndexedAccess`
  - **FR:tooling.tsconfig.browser** (P2): `browser.json` MUST extend base with the DOM libraries
  - **FR:tooling.tsconfig.node** (P2): `node.json` MUST extend base with Node types
  - **FR:tooling.tsconfig.react** (P2): `react.json` MUST extend `browser.json` with the `react-jsx` transform
- **FR:tooling.prettier** (P3): Prettier MUST format every file in the repository with one configuration at the repository root
- **FR:tooling.install** (P2): Test run MUST fail with the remedy `pnpm install` when installed packages differ from the lockfile
  - **FR:tooling.install.crlf** (P3): Check MUST ignore line-ending differences
- **FR:tooling.sideeffects** (P2): Test MUST fail when a bare import loads a module that `sideEffects` does not name
- **FR:tooling.consoleguard** (P2): Test MUST fail when the lint configuration does not report `console` in shipped source

### Non-functional Requirements

- **NFR:core.deps** (P2): Core package MUST list a runtime dependency only when a runtime area needs it
- **NFR:core.coverage** (P3): Core package tests MUST cover 100% of lines, branches, functions, and statements

## Data Model

- **FR:$slot** (P2): **`Slot<T>`** — A typed key for one service.
  - `name` (string) — Shown in error messages; not unique
- **FR:$context-extension** (P2): **`ContextExtension`** — Adds values to a Context while `Genesis.create` runs.
  - `name` (string) — Shown in error messages
  - `install` (`(builder: ContextBuilder) => void`) — Registers values through the builder
- **FR:$context-builder** (P2): **`ContextBuilder`** — Collects the values of one Context while `Genesis.create` runs.
  - `provide` (`<T>(slot: Slot<T>, value: T) => ContextBuilder`) — Registers one value
  - `provideFactory` (`<T>(slot: Slot<T>, factory: (context: Context) => T) => ContextBuilder`) — Registers a factory
- **FR:$clock** (P2): **`Clock`** — Source of the current time.
  - `now` (`() => Date`) — Returns the current time
- **FR:$key-value-store** (P2): **`KeyValueStore`** — Key and string value store.
  - `getItem` (`(key: string) => string | null`) — Returns null for a key that is not set
  - `setItem` (`(key: string, value: string) => void`)
  - `removeItem` (`(key: string) => void`)

## Architecture Constraints

- Decision: A class with an injected Context holds each service. A module singleton breaks scoped use, such as server rendering, workers, and isolated tests. A namespace object that reads module state has the same limit.
- Decision: A namespace object is a valid unit when it holds no state. Its state lives on a class or the Context.
- Decision: Slots are typed key objects. A key object gives a typed read with no registry and no collision. A string or a global type augmentation gives neither.
- Decision: The Context is sealed after creation. A class that needs a late value takes it as a method argument.
- Decision: A test builds a fresh Context. A reset function hides shared state without removing it.
- Decision: Lint rules hold the pattern. Review catches only what lint cannot see.
- Decision: Genesis is the only composition root in the package. An application builds its Context once and passes it on.

## External Dependencies

- ESLint and typescript-eslint — lint rules and rule tests
- Vitest — tests, with the v8 coverage provider
- TypeScript — typecheck and build
