---
id: config-settings
title: Config Settings
description: Layered key/value settings and feature flags with sealing, URL overrides, per-user preferences, and Context wiring
dependencies: [runtime-conventions]
---

<!-- markdownlint-disable single-title -->

# Feature: Config Settings

## Purpose

Give every part of an app one layered source for settings and feature flags. The mandate ends at the mechanism: what each setting means belongs to the feature that reads it.

## Scenarios

### FR:load: Load the provider stack

Product Engineer needs to load an ordered stack of providers so that every setting is available before the first read.

- **FR:load.@function** (P1): Interface: `Config.load(providers)`
- **FR:load.input** (P1):
  - Providers (@req FR:$dict) — one per layer, lowest priority first
- **FR:load.stack** (P1): Config MUST use the providers of the latest call as its provider stack
- **FR:load.normalize** (P1): Config MUST lowercase every key of a provider on load, in place

### FR:read: Read a setting

Product Engineer needs to read a setting as text, number, date, or flag so that a component changes behavior from one consistent source.

- **FR:read.@function** (P1): Interface: `Config` methods
  - **FR:read.@function.get** (P1): Interface: `get(key): string`
  - **FR:read.@function.get-number** (P2): Interface: `getNumber(key): number`
  - **FR:read.@function.get-date** (P2): Interface: `getDate(key): Date | undefined`
  - **FR:read.@function.is-enabled** (P2): Interface: `isEnabled(key): boolean`
  - **FR:read.@function.export** (P2): Interface: `export(): Array<{ key, value }>`
  - **FR:read.@function.is-sealed** (P2): Interface: `isSealed(key): boolean`
- **FR:read.input** (P1):
  - Key (string) — the setting name
- **FR:read.layering** (P1): Config MUST resolve a key to the value in the highest provider that holds it
- **FR:read.sealed** (P1): Config MUST resolve a sealed key to the value in the lowest provider that seals it
  - **FR:read.sealed.prefix** (P1): Config MUST treat a key with a `$` prefix in a provider as sealed
  - Sealing locks behavior. It is not a security control, and no setting may hold a secret.
- **FR:read.normalize** (P1): Config MUST resolve keys without regard to letter case
- **FR:read.native-storage** (P1): Config MUST keep each value in its native type
- **FR:read.coerce** (P1): Config MUST convert the resolved value to the type that the method returns
  - **FR:read.coerce.get** (P1): Config MUST return the resolved value as a string from `get`
  - **FR:read.coerce.get-number** (P2): Config MUST return a number from `getNumber`
    - **FR:read.coerce.get-number.string** (P2): Config MUST parse a numeric string
    - **FR:read.coerce.get-number.boolean** (P2): Config MUST return `0` or `1` for a boolean
    - **FR:read.coerce.get-number.non-finite** (P2): Config MUST return `0` for a non-finite result
  - **FR:read.coerce.get-date** (P2): Config MUST return a `Date` from `getDate`, or `undefined` for an invalid date
  - **FR:read.coerce.is-enabled** (P2): Config MUST return `true` from `isEnabled` only for `true` or the string `true` in any letter case
- **FR:read.unknown** (P2): Config MUST return the zero value of the method (`''`, `0`, `undefined`, or `false`) for an unknown key
- **FR:read.export** (P2): Config MUST list every effective key and value from `export`, sorted by key
  - **FR:read.export.sealed** (P2): Config MUST list a sealed key under its name without the `$` prefix
- **FR:read.sealed-check** (P2): Config MUST report from `isSealed` whether a provider seals the key
- **FR:read.output** (P1):
  - Value (@req FR:$value) — the resolved value, converted to the return type of the method

### FR:querystring: Override settings from the URL

Product Engineer needs to override settings from the URL so that a person tests a setting in a running page without a deploy.

- **FR:querystring.@function** (P2): Interface: `Querystring.load()`, `Querystring.overrides()`, and `Querystring.clearOverride(key)`
- **FR:querystring.input** (P2):
  - Search string (string) — read from the registered `ConfigEnvironment`
  - Key (string) — the override that `clearOverride` removes
- **FR:querystring.parse** (P2): Querystring MUST parse the page search string into a flat dict, with a bare `?key` as boolean `true`
  - **FR:querystring.parse.normalize** (P2): Querystring MUST lowercase each key
  - **FR:querystring.parse.malformed** (P2): Querystring MUST skip a pair whose percent-encoding is malformed
- **FR:querystring.persist** (P2): Querystring MUST mirror each persistable URL value into per-tab storage
  - **FR:querystring.persist.prefix** (P2): Querystring MUST store each mirrored key under the storage prefix plus the key
  - **FR:querystring.persist.namespaced** (P2): Querystring MUST persist only a key that contains a `.` or that is on the opt-in list
    - **FR:querystring.persist.namespaced.current-load** (P2): Querystring MUST still return every other URL key for the current load
  - **FR:querystring.persist.opt-in** (P2): Querystring MUST persist a bare key that its options list
  - **FR:querystring.persist.transient** (P2): Querystring MUST NOT let a non-persistable key outlive the load that carried it
  - **FR:querystring.persist.set** (P2): Querystring MUST store a non-empty `?key=value` of a persistable key and return it
  - **FR:querystring.persist.clear** (P3): Querystring MUST treat `?key=` as a clear, which deletes the stored entry and omits the key
  - **FR:querystring.persist.flag** (P3): Querystring MUST return a bare `?key` as `true`
    - **FR:querystring.persist.flag.not-stored** (P3): Querystring MUST NOT persist a bare flag
  - **FR:querystring.persist.error** (P2): Querystring MUST return the URL values when a storage call fails
- **FR:querystring.overlay** (P2): Querystring MUST return the stored values overlaid with the URL values
- **FR:querystring.sealed** (P2): Config MUST ignore a URL value for a key that a lower provider seals
  - **FR:querystring.sealed.no-filter** (P2): Querystring MUST return a sealed key unfiltered
- **FR:querystring.overrides** (P3): Querystring MUST list the keys that this tab overrides from `overrides`
  - **FR:querystring.overrides.error** (P2): Querystring MUST return the keys it collected when storage fails
- **FR:querystring.clear-override** (P3): Querystring MUST delete the stored override of a key from `clearOverride`
  - **FR:querystring.clear-override.normalize** (P3): Querystring MUST lowercase the key to match the stored key
  - **FR:querystring.clear-override.live** (P2): Querystring MUST remove the key from the topmost loaded provider that holds it
    - Lower layers then show again.
    - **FR:querystring.clear-override.live.no-override** (P2): Querystring MUST leave every provider unchanged when this tab has no live override of the key
  - **FR:querystring.clear-override.error** (P2): Querystring MUST clear the live layer when a storage call fails
- **FR:querystring.output** (P2):
  - Overrides (@req FR:$dict) — from `load`, ready to pass to `Config.load`
  - Keys (string[]) — from `overrides`

### FR:domain: Select settings by host

Product Engineer needs to select settings by the host that serves the app so that one build serves many hosts.

- **FR:domain.@function** (P1): Interface: `DomainConfig.load(domains, host?, allowOverride?)`
- **FR:domain.input** (P1):
  - Domains (@req FR:$dict) — one per host or first host label
  - Host (string) — optional; defaults to the page host
  - Allow override (boolean) — optional; defaults to `false`
- **FR:domain.override** (P1): DomainConfig MUST use the `config.domain` querystring value in place of the host when the caller allows it
  - **FR:domain.override.dev-only** (P1): DomainConfig MUST ignore `config.domain` unless the caller allows it
  - **FR:domain.override.string-only** (P2): DomainConfig MUST ignore a `config.domain` value that is not a non-empty string
- **FR:domain.match** (P1): DomainConfig MUST match keys without regard to letter case
  - **FR:domain.match.exact** (P1): DomainConfig MUST select the entry whose key equals the host
  - **FR:domain.match.label** (P1): DomainConfig MUST select the entry whose key equals the first label of the host when no key equals the host
  - **FR:domain.match.none** (P1): DomainConfig MUST return an empty dict when no entry matches
- **FR:domain.output** (P1):
  - Provider (@req FR:$dict) — the matching entry, with sealed keys intact, ready to pass to `Config.load`

### FR:user-load: Layer user preferences

Product Engineer needs to layer per-user preferences so that each person's choices stay private to them on a device.

- **FR:user-load.@function** (P1): Interface: `UserSettings.load(defaults?)`, `UserSettings.hydrate(accountKey)`, and `UserSettings.clear()`
- **FR:user-load.@event** (P1): Interface: DOM event `genesis:user-settings-changed`, named by `UserSettings.changeEvent`
- **FR:user-load.input** (P1):
  - Defaults (@req FR:$dict) — optional; keys with a `$` prefix name the settings to seal
  - Account key (string) — names the account whose store `hydrate` reads
- **FR:user-load.singleton** (P1): UserSettings MUST return the same dict instance on every call
- **FR:user-load.identity** (P1): UserSettings MUST scope the store by account key
- **FR:user-load.store** (P1): UserSettings MUST keep the store in the Context storage under the storage prefix plus the account key
  - **FR:user-load.store.format** (P2): UserSettings MUST write the store as JSON with a version `v` of `1` and a `settings` object
  - **FR:user-load.store.unscoped** (P1): UserSettings MUST keep an unscoped dict in memory only, before hydrate and after clear
- **FR:user-load.hydrate** (P1): UserSettings MUST fill the live dict in place from the account store on `hydrate(accountKey)`
  - **FR:user-load.hydrate.normalize** (P1): UserSettings MUST lowercase each key that it reads from the store
  - **FR:user-load.hydrate.no-seal** (P1): UserSettings MUST ignore a stored key that has a `$` prefix
  - **FR:user-load.hydrate.primitive** (P2): UserSettings MUST ignore a stored value that is not a string, number, or boolean
  - **FR:user-load.hydrate.unreadable** (P1): UserSettings MUST log one warning, with no stored content, when the store cannot be read
- **FR:user-load.seal** (P1): UserSettings MUST seal a saved setting that the defaults list with a `$` prefix
  - **FR:user-load.seal.keep** (P1): UserSettings MUST keep the current seals when `load` gets no defaults
  - **FR:user-load.seal.mirror** (P2): UserSettings MUST NOT write the `$` mirror of a sealed setting to the store
- **FR:user-load.signout** (P1): UserSettings MUST clear the live dict in place and become unscoped on `clear()`
- **FR:user-load.notify** (P1): UserSettings MUST dispatch the change event on every operation that mutates the live dict
  - **FR:user-load.notify.silent** (P1): UserSettings MUST NOT dispatch the event when nothing changed
  - **FR:user-load.notify.ordering** (P1): UserSettings MUST dispatch the event after the mutation
- **FR:user-load.output** (P1):
  - Live dict (@req FR:$dict) — one instance for each Context, ready to pass to `Config.load`

### FR:user-write: Write a user setting

Product Engineer needs to save a preference so that it persists and applies at once.

- **FR:user-write.@function** (P1): Interface: `UserSettings.set(key, value)`
- **FR:user-write.@event** (P1): Interface: DOM event `genesis:user-settings-persist-error`, named by `UserSettings.persistErrorEvent`
- **FR:user-write.input** (P1):
  - Key (string) — the setting name
  - Value (@req FR:$value) — a `Date` is also accepted
- **FR:user-write.date-coerce** (P1): UserSettings MUST store a `Date` as an ISO 8601 string
- **FR:user-write.normalize** (P1): UserSettings MUST lowercase the key
- **FR:user-write.persist** (P1): UserSettings MUST write the store on each call
- **FR:user-write.live** (P1): UserSettings MUST update the live dict on each write
  - Config then resolves the value with no reload.
- **FR:user-write.error** (P1): UserSettings MUST keep the in-memory value when the store write fails
  - **FR:user-write.error.log** (P1): UserSettings MUST log the failure through the injected logger
    - **FR:user-write.error.mapped** (P2): UserSettings MUST pass the failure through the injected error mapper before it logs the failure
  - **FR:user-write.error.silent** (P1): UserSettings MUST NOT throw the failure to the caller
  - **FR:user-write.error.notify** (P1): UserSettings MUST dispatch the persist-error event
- **FR:user-write.observable** (P2): UserSettings MUST trace `ChangeSetting` through the injected logger before it changes the dict
  - **FR:user-write.observable.key** (P1): UserSettings MUST reduce a key to `*` unless it is on the injected traceable-key list
    - **FR:user-write.observable.key.family** (P1): UserSettings MUST reduce a key under an injected opaque-tail prefix to `{prefix}.*`
  - **FR:user-write.observable.payload** (P2): UserSettings MUST trace the reduced key and the value shape
    - **FR:user-write.observable.payload.shape** (P2): UserSettings MUST trace the primitive type, and the length of a string
    - **FR:user-write.observable.payload.value** (P2): UserSettings MUST trace a value only when it is a boolean or an enum-like string of a value-safe key
      - **FR:user-write.observable.payload.value.length** (P2): UserSettings MUST treat a string of more than 24 characters as not enum-like
      - **FR:user-write.observable.payload.value.charset** (P2): UserSettings MUST treat a string as enum-like only when it starts with a letter or digit
      - **FR:user-write.observable.payload.value.symbols** (P2): UserSettings MUST treat a string with a character other than a letter, digit, `.`, `_`, or `-` as not enum-like
      - **FR:user-write.observable.payload.value.letter** (P2): UserSettings MUST treat a string with no letter as not enum-like
      - **FR:user-write.observable.payload.value.hex** (P2): UserSettings MUST treat a hex string of 16 or more characters as not enum-like

### FR:user-delete: Delete a user setting

Product Engineer needs to clear a preference so that lower layers apply again.

- **FR:user-delete.@function** (P1): Interface: `UserSettings.delete(key)`
- **FR:user-delete.input** (P1):
  - Key (string) — the setting name
- **FR:user-delete.normalize** (P1): UserSettings MUST lowercase the key
- **FR:user-delete.live** (P1): UserSettings MUST remove the key from the live dict
- **FR:user-delete.persist** (P1): UserSettings MUST remove the key from the store on the same call
- **FR:user-delete.unknown** (P1): UserSettings MUST do nothing for an unknown key
- **FR:user-delete.error** (P1): UserSettings MUST remove the key in memory when the store write fails
  - **FR:user-delete.error.log** (P1): UserSettings MUST log the failure through the injected logger
  - **FR:user-delete.error.silent** (P1): UserSettings MUST NOT throw the failure to the caller
  - **FR:user-delete.error.notify** (P1): UserSettings MUST dispatch the persist-error event
- **FR:user-delete.observable** (P2): UserSettings MUST trace `ChangeSetting` before it removes the key
  - **FR:user-delete.observable.payload** (P2): UserSettings MUST trace the reduced key with `value: undefined`
  - **FR:user-delete.observable.silent** (P2): UserSettings MUST NOT trace the delete of an unknown key

### FR:context: Read settings from the Context

Product Engineer needs to read settings from the Context so that classes share one source and tests build their own.

- **FR:context.@function** (P1): Interface: `new ConfigExtension(options?)` and `new BrowserEnvironment(window)`
- **FR:context.@api** (P1): Interface: `ConfigSlots.environment`, `ConfigSlots.config`, `ConfigSlots.querystring`, `ConfigSlots.domainConfig`, and `ConfigSlots.userSettings`
- **FR:context.input** (P2):
  - Options (@req FR:$config-options) — optional
- **FR:context.slots** (P1): ConfigExtension MUST register each config service in its slot of `ConfigSlots`, built on first read
  > - @req FR:runtime-conventions/context.install.extension
  > - @req FR:runtime-conventions/context.provide.factory
  - **FR:context.config** (P1): ConfigExtension MUST register one `Config` for each Context
  - **FR:context.querystring** (P1): ConfigExtension MUST register one `Querystring` for each Context
  - **FR:context.domain** (P1): ConfigExtension MUST register one `DomainConfig` for each Context
  - **FR:context.user-settings** (P1): ConfigExtension MUST register one `UserSettings` that reads and writes the Context storage
    > - @req FR:runtime-conventions/builtin.storage
- **FR:context.options** (P2): ConfigExtension MUST give its querystring options to `Querystring` and its user settings options to `UserSettings`
- **FR:context.environment** (P1): ConfigExtension MUST register the environment from its options in `ConfigSlots.environment`
  - **FR:context.environment.none** (P1): ConfigExtension MUST leave `ConfigSlots.environment` empty when its options give none
    - **FR:context.environment.none.querystring** (P1): Querystring MUST return an empty dict when no environment is registered
    - **FR:context.environment.none.user-settings** (P1): UserSettings MUST dispatch no event when no environment is registered
    - **FR:context.environment.none.domain** (P1): DomainConfig MUST return an empty dict when no environment is registered and the caller gives no host
- **FR:context.browser** (P2): BrowserEnvironment MUST read each page value from the window object when asked
  > - @req FR:runtime-conventions/pattern.global
  - **FR:context.browser.dispatch** (P2): BrowserEnvironment MUST dispatch each event on the window object
- **FR:context.logger** (P2): UserSettings MUST call only `trace`, `warn`, and `error` on its logger

## Data Model

- **FR:$value** (P2): **`Value`** — One setting value: `string | number | boolean`.
- **FR:$dict** (P2): **`Dict`** — One provider layer: `Record<string, Value>`.
- **FR:$config-environment** (P2): **`ConfigEnvironment`** — What config reads from a page.
  - `search` (string) — the URL search string
  - `hostname` (string) — the serving host
  - `session` (`SessionStore`) — per-tab store that lists its keys
  - `dispatch` (function) — fires a DOM event by name
- **FR:$config-logger** (P2): **`ConfigLogger`** — The narrow logger that config writes to.
  - `trace` (function) — records a named action with data
  - `warn` (function) — records a named warning
  - `error` (function) — records a named error with its cause and data
- **FR:$config-options** (P2): **`ConfigOptions`** — What `ConfigExtension` accepts.
  - `environment` (`ConfigEnvironment`?) — the page to read; omitted when no page exists
  - `querystring.storagePrefix` (string?) — Default: `genesis.config.querystring.`
  - `querystring.persistKeys` (string[]?) — bare keys that persist. Default: none.
  - `userSettings.storagePrefix` (string?) — Default: `genesis.settings.user.`
  - `userSettings.logger` (`ConfigLogger`?) — Default: none.
  - `userSettings.persistError` (function?) — maps a storage failure to the logged error. Default: the failure itself.
  - `userSettings.traceableKeys` (string[]?) — lowercase keys that trace by name. Default: none.
  - `userSettings.opaqueTailKeys` (string[]?) — key prefixes whose tail never traces. Default: none.
  - `userSettings.valueSafeKeys` (string[]?) — keys whose value may trace. Default: none.

## Architecture Constraints

- Keys are flat. Dots group related settings by name only.
- Config reads the page only through the injected `ConfigEnvironment`, so a server runs the same code with no page.
- Telemetry lists default to none. A setting that nobody listed is a missing row in a report, not a leak.
- Config does not import the logging or errors areas. It takes a logger and an error mapper through narrow interfaces.
- Sealing is a behavior lock, not security. A frontend holds no secret.

## External Dependencies

None
