---
id: config-settings
title: Config Settings
description: Layered flat key/value settings with sealing, querystring and user providers, and Context wiring
dependencies: [runtime-conventions]
---

<!-- markdownlint-disable single-title -->

# Feature: Config Settings

## Purpose

Let any part of an app read settings and feature flags from one layered source, where a later layer overrides an earlier one unless a setting is sealed. What each setting means belongs to the feature that reads it.

## Scenarios

### FR:load: Load the provider stack

Product Engineer needs to load an ordered stack of providers so that every setting is available before the first read.

- **FR:load.@function** (P1): Interface: `Config.load(providers: Dict[])`
- **FR:load.input** (P1): Providers (`Dict[]`) — flat dicts of `string`, `number`, or `boolean` values, lowest priority first; dates are ISO strings
- **FR:load.stack** (P1): Config MUST replace the active provider stack with the given array on each call
- **FR:load.normalize** (P1): Config MUST lowercase every key on load, in place

### FR:read: Read a setting

Product Engineer needs to read a setting as text, number, date, or flag so that a component changes behavior from one consistent source.

- **FR:read.@function** (P1): Interface: `Config` methods
  - **FR:read.@function.get** (P1): Interface: `get(key): string`
  - **FR:read.@function.get-number** (P2): Interface: `getNumber(key): number`
  - **FR:read.@function.get-date** (P2): Interface: `getDate(key): Date | undefined`
  - **FR:read.@function.is-enabled** (P2): Interface: `isEnabled(key): boolean`
  - **FR:read.@function.export** (P2): Interface: `export(): Array<{ key, value }>` — every effective pair, lowercased, sorted by key, with sealing applied
  - **FR:read.@function.is-sealed** (P2): Interface: `isSealed(key): boolean`
- **FR:read.input** (P1): Key (`string`) — the setting name
- **FR:read.layering** (P1): Config MUST return the first sealed value, or else the last value, from the providers walked lowest to highest
- **FR:read.sealed** (P1): Config MUST ignore a key in every higher provider when a provider seals it with a `$` prefix
  - Sealing locks behavior. It is not a security control, and no setting may hold a secret.
- **FR:read.normalize** (P1): Config MUST resolve keys without regard to letter case
- **FR:read.native-storage** (P1): Config MUST keep each value in its native type and coerce only at read time
- **FR:read.coerce** (P1): Config MUST coerce the resolved value by the method called
  - `get` returns `String(raw)`
  - `getNumber` passes a number through, parses a string, maps a boolean to `0` or `1`, and maps a non-finite result to `0`
  - `getDate` parses a string and returns `undefined` for an invalid date
  - `isEnabled` returns `true` only for `true` or the string `true` in any letter case
- **FR:read.unknown** (P2): Config MUST return the zero value (`''`, `0`, `undefined`, `false`) for an unknown key and never throw
- **FR:read.output** (P1): The resolved value, coerced to the method's return type

### FR:querystring: Querystring provider

Product Engineer needs the URL to override settings so that a person tests a setting in a running page without a deploy.

- **FR:querystring.@function** (P2): Interface: `Querystring.load(): Record<string, string | boolean>`
- **FR:querystring.parse** (P2): Querystring MUST parse the page search string into a flat dict, with a bare `?key` as boolean `true`
- **FR:querystring.persist** (P2): Querystring MUST mirror persistable URL values into per-tab storage and return the stored values overlaid with the URL values
  - **FR:querystring.persist.namespaced** (P2): Querystring MUST persist only a key that contains a `.` or that is on the opt-in list
    - **FR:querystring.persist.namespaced.current-load** (P2): Querystring MUST still return every other URL key for the current load
  - **FR:querystring.persist.opt-in** (P2): Querystring MUST take the opt-in list of bare keys that persist from its options, with none by default
  - **FR:querystring.persist.transient** (P2): Querystring MUST NOT let a non-persistable key outlive the load that carried it
  - **FR:querystring.persist.set** (P2): Querystring MUST store a non-empty `?key=value` of a persistable key and return it
  - **FR:querystring.persist.clear** (P3): Querystring MUST treat `?key=` as a clear: delete the stored entry and omit the key
  - **FR:querystring.persist.flag** (P3): Querystring MUST return a bare `?key` as `true`
    - **FR:querystring.persist.flag.not-stored** (P3): Querystring MUST NOT persist a bare flag
  - **FR:querystring.persist.sealed** (P2): A lower-priority static provider MUST seal each key that the URL must not override
    - **FR:querystring.persist.sealed.no-filter** (P2): Querystring MUST NOT filter sealed keys
      - Config owns sealing.
  - **FR:querystring.persist.error** (P2): Querystring MUST swallow a storage failure and still return the URL values
  - **FR:querystring.persist.encapsulated** (P2): Querystring MUST keep its storage layout private
    - **FR:querystring.persist.encapsulated.no-write-api** (P2): Querystring MUST NOT offer an API that writes overrides
- **FR:querystring.output** (P2): `Record<string, string | boolean>`, ready to pass to `Config.load`
- **FR:querystring.overrides** (P3): Interface: `Querystring.overrides(): string[]` — the keys that this tab overrides
  - **FR:querystring.overrides.error** (P2): Querystring MUST return the keys it collected when storage fails
- **FR:querystring.clear-override** (P3): Interface: `Querystring.clearOverride(key)` — delete a key's stored override
  - **FR:querystring.clear-override.normalize** (P3): Querystring MUST lowercase the key to match the stored key
  - **FR:querystring.clear-override.live** (P2): Querystring MUST remove the key from the topmost loaded provider that holds it
    - Config offers `removeTopmost(key)` for this walk, because it owns the provider stack.
    - Lower layers then show again.
  - **FR:querystring.clear-override.error** (P2): Querystring MUST swallow a storage failure and still clear the live layer

### FR:domain: Provider by host

Product Engineer needs to pick settings by the host that serves the app so that one build serves many hosts.

- **FR:domain.@function** (P1): Interface: `DomainConfig.load(domains, host?, allowOverride?): Dict`
- **FR:domain.input** (P1): Domain map keyed by host or first host label; host (default the page host); allow override (default `false`)
- **FR:domain.override** (P1): DomainConfig MUST use the `config.domain` querystring value in place of the host when the caller allows it
  - **FR:domain.override.dev-only** (P1): DomainConfig MUST ignore `config.domain` unless the caller allows it
- **FR:domain.match** (P1): DomainConfig MUST match keys without regard to letter case
  - **FR:domain.match.exact** (P1): DomainConfig MUST select the entry whose key equals the host
  - **FR:domain.match.label** (P1): DomainConfig MUST select the entry whose key equals the first label of the host when no key equals the host
  - **FR:domain.match.none** (P1): DomainConfig MUST return an empty dict when no entry matches
- **FR:domain.output** (P1): Provider dict, ready to pass to `Config.load`

### FR:user-load: User settings provider

Product Engineer needs a per-user preference layer so that each person's choices stay private to them on a device.

- **FR:user-load.@function** (P1): Interface: `UserSettings.load(defaults?: Dict): Dict`
- **FR:user-load.@event** (P1): Interface: DOM event `genesis:user-settings-changed`, named by `UserSettings.changeEvent`
- **FR:user-load.defaults** (P1): Defaults (`Dict`, optional) — the `$`-prefixed key names seal saved settings
  - Omitting it keeps the current seals.
- **FR:user-load.singleton** (P1): UserSettings MUST return the same dict instance on every call
- **FR:user-load.output** (P1): The live dict, ready to pass to `Config.load`
- **FR:user-load.identity** (P1): UserSettings MUST scope the store by account key
- **FR:user-load.store** (P1): UserSettings MUST keep the store in the Context storage under the storage prefix plus the account key
  - **FR:user-load.store.unscoped** (P1): UserSettings MUST keep an unscoped dict in memory only, before hydrate and after clear
- **FR:user-load.hydrate** (P1): UserSettings MUST fill the live dict in place from the account store on `hydrate(accountKey)`
  - **FR:user-load.hydrate.unreadable** (P1): UserSettings MUST log one warning, with no stored content, when the store cannot be read
- **FR:user-load.seal** (P1): UserSettings MUST seal a saved setting that the defaults list with a `$` prefix
- **FR:user-load.signout** (P1): UserSettings MUST clear the live dict in place and become unscoped on `clear()`
- **FR:user-load.notify** (P1): UserSettings MUST dispatch the change event on every operation that mutates the live dict
  - **FR:user-load.notify.silent** (P1): UserSettings MUST NOT dispatch the event when nothing changed
  - **FR:user-load.notify.ordering** (P1): UserSettings MUST dispatch the event after the mutation

### FR:user-write: Write a user setting

Product Engineer needs to save a preference so that it persists and applies at once.

- **FR:user-write.@function** (P1): Interface: `UserSettings.set(key, value: Value | Date)`
- **FR:user-write.input** (P1): Key (`string`) and value (`string`, `number`, `boolean`, or `Date`)
- **FR:user-write.date-coerce** (P1): UserSettings MUST store a `Date` as an ISO 8601 string
- **FR:user-write.normalize** (P1): UserSettings MUST lowercase the key, also for keys it reads from storage
- **FR:user-write.persist** (P1): UserSettings MUST write the store on each call
- **FR:user-write.live** (P1): UserSettings MUST update the live dict on each write
  - Config then resolves the value with no reload.
- **FR:user-write.error** (P1): UserSettings MUST keep the in-memory value when the store write fails
  - **FR:user-write.error.@event** (P1): Interface: DOM event `genesis:user-settings-persist-error`, named by `UserSettings.persistErrorEvent`
  - **FR:user-write.error.log** (P1): UserSettings MUST log the failure through the injected logger
  - **FR:user-write.error.silent** (P1): UserSettings MUST NOT throw the failure to the caller
  - **FR:user-write.error.notify** (P1): UserSettings MUST dispatch the persist-error event
- **FR:user-write.observable** (P2): UserSettings MUST trace `ChangeSetting` through the injected logger before it changes the dict
  - **FR:user-write.observable.key** (P1): UserSettings MUST reduce a key to `*` unless it is on the injected traceable-key list
    - **FR:user-write.observable.key.family** (P1): UserSettings MUST reduce a key under an injected opaque-tail prefix to `{prefix}.*`
  - **FR:user-write.observable.payload** (P2): UserSettings MUST trace the reduced key and the value shape, and the value only as the next rules allow
    - **FR:user-write.observable.payload.shape** (P2): UserSettings MUST trace the primitive type, and the length of a string
    - **FR:user-write.observable.payload.value** (P2): UserSettings MUST trace a value only when it is a boolean or an enum-like string of a value-safe key

### FR:user-delete: Delete a user setting

Product Engineer needs to clear a preference so that lower layers apply again.

- **FR:user-delete.@function** (P1): Interface: `UserSettings.delete(key)`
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

### FR:context: Context wiring

Product Engineer needs the config area on the Context so that classes read settings from one place and tests build their own.

- **FR:context.extension** (P1): Interface: `ConfigExtension(options?)`, a Context extension
- **FR:context.slots** (P1): ConfigExtension MUST register the slots of `ConfigSlots`, each built on first read
  - **FR:context.config** (P1): `ConfigSlots.config` MUST hold one `Config` for each Context
  - **FR:context.user-settings** (P1): `ConfigSlots.userSettings` MUST hold one `UserSettings` that reads the Context storage
- **FR:context.options** (P2): ConfigExtension MUST accept the options for the page, the querystring storage prefix and opt-in keys, and the user settings
  - Storage prefix, logger, error factory, traceable keys, opaque-tail keys, and value-safe keys
- **FR:context.environment** (P1): ConfigExtension MUST take the page through a `ConfigEnvironment`
  - **FR:context.environment.none** (P1): Querystring and UserSettings MUST do nothing with the page when none is registered
  - `BrowserEnvironment` builds one from a window object that the caller passes in
- **FR:context.logger** (P2): UserSettings MUST write only to the narrow `ConfigLogger` interface
  - Config then depends on no logging code.

### FR:schema: Schema and JSON app config (follow-up)

Product Engineer needs one schema for every setting and for the JSON app config so that keys are typed and a typo fails the build.

- **FR:schema.@json** (P3): Interface: a JSON schema file that declares each key
- **FR:schema.key** (P3): Schema MUST give each key a type, a default, the layers that may write it, and a sealed flag
- **FR:schema.accessors** (P3): Build MUST generate typed accessors from the schema
- **FR:schema.app-config** (P3): Build MUST validate structured JSON app config against the schema, with settings referenced by typed key
- **FR:schema.flat** (P3): Config MUST keep the flat dotted key as the runtime, URL, and user surface

### Non-functional Requirements

- **NFR:config.deps** (P2): The config area MUST have no runtime dependency
- **NFR:config.state** (P1): The config area MUST hold no module-level mutable state

## Data Model

- **FR:$value** (P2): **`Value`** — One setting value: `string | number | boolean`.
- **FR:$dict** (P2): **`Dict`** — One provider layer: `Record<string, Value>`.
- **FR:$config-environment** (P2): **`ConfigEnvironment`** — What config reads from a page.
  - `search` (string) — the URL search string
  - `hostname` (string) — the serving host
  - `session` (`SessionStore`) — per-tab store that lists its keys
  - `dispatch` (function) — fires a DOM event by name

## Architecture Constraints

- Decision: Keys are flat. Dots group related settings by name only. Nested objects bring merge rules for arrays and objects, and let a URL or a user write structure, with no use case.
- Decision: The flat settings and the JSON app config share one schema. The schema generates the typed accessors and validates the structure, so side lists of keys collapse into it. The schema tier is a follow-up, and the flat layer ships first.
- Decision: Config reads the page through an injected `ConfigEnvironment`. Core reads no global, and a server runs the same code with no page.
- Decision: Telemetry lists (traceable, opaque-tail, and value-safe keys) are injected, and default to none. A setting that nobody listed is a missing row in a report, not a leak.
- Decision: The logger and the error factory are injected through narrow interfaces. Config does not import the logging or errors areas.
- Decision: Sealing is a behavior lock, not security. A frontend holds no secret.

## External Dependencies

- `runtime-conventions` — Context, slots, and the storage service
