---
id: config-settings
title: Config Settings
description: Ordered provider pipeline of flat key/value layers with typed reads, feature flags, and querystring overrides
dependencies: []
---

<!-- markdownlint-disable single-title -->

# Feature: Config Settings

## Purpose

Give every Genesis runtime package and every product one way to read settings and feature flags. Layers of flat key/value pairs merge in a set order, and typed reads return a checked value. Ends at the mechanism; the settings of any one product belong to that product.

## Scenarios

### FR:create: Build a config

Product Engineer needs to build one config from ordered providers so that every setting has one winning value.

- **FR:create.@function** (P1): Interface: `createConfig(providers)` in `packages/config`, which returns a `GenConfig`
- **FR:create.input** (P1): Providers (@req FR:$provider) — an array, in order from lowest to highest priority
- **FR:create.order** (P1): Config MUST return the value from the last provider that defines the key
- **FR:create.snapshot** (P2): Config MUST read each provider once at creation and keep that snapshot
- **FR:create.keys** (P1): Config MUST reject a provider key that is not a valid key
  - **FR:create.keys.format** (P1): A valid key MUST be dot-separated segments, each segment lowercase kebab-case that starts with a letter
  - **FR:create.keys.error** (P1): Config MUST name the provider and the key in the error
- **FR:create.values** (P1): Config MUST reject a provider value that is not a string, number, or boolean
  - **FR:create.values.error** (P1): Config MUST name the provider and the key in the error
- **FR:create.reload** (P2): Config MUST return a new `GenConfig` from `reload()` that reads every provider again
  - **FR:create.reload.same** (P2): `reload()` MUST NOT change the `GenConfig` it is called on
- **FR:create.output** (P1): Config (@req FR:$config) — read-only, with no way to set a value

### FR:read: Read typed values

Product Engineer needs to read a setting as a string, number, or boolean so that the code gets a checked value, never a guess.

- **FR:read.@function** (P1): Interface: `config.get(key)`, `config.has(key)`, `config.getString(key, default?)`, `config.getNumber(key, default?)`, and `config.getBoolean(key, default?)`
- **FR:read.input** (P1):
  - Key (string) — a valid key
  - Default (string, number, or boolean) — optional; matches the read type
- **FR:read.get** (P1): Config MUST return the raw value for a key, or `undefined` when no provider defines it
- **FR:read.has** (P2): Config MUST report whether any provider defines a key
- **FR:read.key** (P1): Config MUST reject a read of a key that is not a valid key
- **FR:read.string** (P1): Config MUST return a number or boolean value as its text form from `getString`
- **FR:read.number** (P1): Config MUST return a number value, or a string value that is a finite number, from `getNumber`
  - **FR:read.number.invalid** (P1): Config MUST reject a value that is empty, not numeric, or not finite
- **FR:read.boolean** (P1): Config MUST return a boolean value, or the string `true` or `false` in any letter case, from `getBoolean`
  - **FR:read.boolean.invalid** (P1): Config MUST reject any other string and any number
- **FR:read.default** (P2): Config MUST return the default when no provider defines the key
  - **FR:read.default.present** (P2): Config MUST NOT use the default when a provider defines the key
- **FR:read.missing** (P1): Config MUST reject a typed read of an undefined key when no default is set
- **FR:read.output** (P1): The typed value (string, number, or boolean)

### FR:flags: Read feature flags

Product Engineer needs to check a feature flag so that unfinished or optional behavior turns on without a code change.

- **FR:flags.@function** (P1): Interface: `config.isEnabled(flag)`
- **FR:flags.input** (P1): Flag (string) — one lowercase kebab-case segment
- **FR:flags.key** (P1): Config MUST read the flag from the key `flags.{flag}` with the rules of `getBoolean`
- **FR:flags.default** (P1): Config MUST treat an undefined flag as off
- **FR:flags.invalid** (P2): Config MUST reject a flag name that is not one valid segment
- **FR:flags.output** (P1): Enabled state (boolean)

### FR:object: Object provider

Product Engineer needs to supply defaults and file contents as a provider so that a plain object becomes a layer.

- **FR:object.@function** (P1): Interface: `objectProvider(name, values)`, which returns a provider
- **FR:object.input** (P2):
  - Name (string) — the provider name used in errors
  - Values (flat object of string, number, or boolean) — one entry per key
- **FR:object.copy** (P2): Provider MUST copy the values at creation
- **FR:object.flat** (P1): Provider MUST reject a nested object or array as a value, with the same error as an invalid provider value

### FR:env: Environment provider

Product Engineer needs to read settings from environment variables so that a deployment sets values without a code change.

- **FR:env.@function** (P1): Interface: `envProvider(env, prefix?)`, which returns a provider
- **FR:env.input** (P2):
  - Env (object of string or undefined) — the variables to read; the caller passes them in
  - Prefix (string) — optional; default `GEN_`
- **FR:env.select** (P1): Provider MUST read only variables whose name starts with the prefix
- **FR:env.key** (P1): Provider MUST map a variable name to a key
  - **FR:env.key.prefix** (P1): Provider MUST drop the prefix
  - **FR:env.key.case** (P1): Provider MUST use lowercase letters
  - **FR:env.key.dot** (P1): Provider MUST turn `__` into `.`
  - **FR:env.key.dash** (P1): Provider MUST turn `_` into `-`
  - **FR:env.key.example** (P3): `GEN_LOGGING__LEVEL` maps to `logging.level`, and `GEN_ERROR_HANDLING__STRICT` maps to `error-handling.strict`
- **FR:env.value** (P1): Provider MUST return every value as a string
- **FR:env.unset** (P2): Provider MUST skip a variable whose value is `undefined`

### FR:query: Querystring provider

Product Engineer needs to let a querystring override chosen settings so that a person tests a flag or level in a running page without a deploy.

- **FR:query.@function** (P1): Interface: `queryProvider(search, allow, prefix?)`, which returns a provider
- **FR:query.input** (P2):
  - Search (string) — a querystring, with or without the leading `?`
  - Allow (string[]) — the keys a querystring MAY set
  - Prefix (string) — optional; default `gen.`
- **FR:query.allow** (P1): Provider MUST return only keys in the allow list
  - **FR:query.allow.ignore** (P1): Provider MUST ignore every other parameter without an error
  - **FR:query.allow.keys** (P1): Provider MUST reject an allow-list entry that is not a valid key
- **FR:query.key** (P1): Provider MUST map a parameter to a key by dropping the prefix
  - **FR:query.key.example** (P3): With the default prefix, `?gen.logging.level=debug` sets `logging.level`
- **FR:query.value** (P1): Provider MUST return every value as a string
- **FR:query.last** (P3): Provider MUST use the last value of a repeated parameter

### FR:error: Config errors

Product Engineer needs one error type with a code so that code handles a failure by code, not by message text.

- **FR:error.@function** (P1): Interface: `GenConfigError`, a subclass of `Error` with `code`, `key`, and `provider` fields
- **FR:error.codes** (P1): Config MUST set `code` to one of `invalid-key`, `invalid-value`, `invalid-type`, or `missing`
  - **FR:error.codes.key** (P1): Config MUST use `invalid-key` for a key that is not valid
  - **FR:error.codes.value** (P1): Config MUST use `invalid-value` for a provider value that is not a string, number, or boolean
  - **FR:error.codes.type** (P1): Config MUST use `invalid-type` for a value that does not convert to the read type
  - **FR:error.codes.missing** (P1): Config MUST use `missing` for a typed read of an undefined key with no default
- **FR:error.message** (P2): Config MUST write each message in two sentences
  - **FR:error.message.what** (P2): The first sentence MUST say what happened
  - **FR:error.message.next** (P2): The second sentence MUST say what to do, in the imperative
- **FR:error.safe** (P1): Config MUST NOT put a value in an error message
  - A value can be a secret. The message names the key only.

### Non-functional Requirements

- **NFR:config.deps** (P3): The `config` package MUST have no runtime dependencies
- **NFR:config.neutral** (P2): The `config` package MUST NOT read a runtime global
  - Globals include `process`, `window`, and `location`. The package runs in any JavaScript runtime.
- **NFR:config.pure** (P2): Config MUST return the same result for the same providers, with no input from clock or randomness

## Data Model

- **FR:$value** (P1): **`GenConfigValue`** — One setting value.
  - Type: `string | number | boolean`
- **FR:$provider** (P1): **`GenConfigProvider`** — One layer source.
  - `name` (string) — Non-empty; used in errors
  - `read` (function) — Returns a flat object of `GenConfigValue` by key; called once for each `GenConfig`
- **FR:$config** (P1): **`GenConfig`** — A read-only config built from providers.
  - `get`, `has`, `getString`, `getNumber`, `getBoolean`, `isEnabled`, and `reload` are its only members
  - Relationships: A `GenConfig` holds one snapshot of each `GenConfigProvider`.

## Architecture Constraints

- Decision: A provider is a name and a `read` function. Files, remote stores, and other sources are providers, so the core needs no I/O.
- Decision: Keys are flat. Dots in a key group related settings by name only. Nested objects add merge rules and no value.
- Decision: The querystring provider needs an allow list. A querystring comes from outside the product and MUST NOT set a key the product did not open.
- Decision: The env provider takes the variables as an argument. The core never reads a global, so the same code runs in Node, a browser, and an edge runtime.
- Decision: `reload()` returns a new `GenConfig`. A `GenConfig` never changes after creation, so a read is safe in any order.
- Decision: Flags are booleans under `flags.`. One lookup path serves settings and flags.
- Decision: Errors carry a code and a key, never a value. The shared message model belongs to `error-registry`, which sits above this feature.

## External Dependencies

None
