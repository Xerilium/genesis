---
id: error-registry
title: Error Registry
description: Error codes written as Markdown, built into typed modules and locale catalogs, and composed on a Context at run time
dependencies:
  - runtime-conventions
---

<!-- markdownlint-disable single-title -->

# Feature: Error Registry

## Purpose

Give every package one place to declare its error codes, with a message and a next step for each. Writers edit Markdown; tools turn it into typed code and locale catalogs; the runtime composes the codes of every package on one Context. Ends at codes and their text; throwing an error belongs to error handling.

## Scenarios

### FR:registry: Write an error code

Product Engineer needs to declare an error code in one Markdown file so that the message, the next step, and the internal notes live together and are reviewed as prose.

- **FR:registry.@md** (P1): Interface: file `codes/{Code}.md` in the package that owns the code
- **FR:registry.input** (P1): File content
  - Front matter (`code`, `message`, `severity`, `category`; optional `source`, `since`, `related`) — see `FR:$error-metadata`
  - Heading — a level-1 heading that holds the code
  - Description — prose between the heading and the first level-2 heading
  - Mitigation — the level-2 section `## Mitigation`; required
  - Internal notes — the level-2 section `## Internal notes`; optional
- **FR:registry.filename** (P1): Parser MUST reject a file whose name differs from `{code}.md`
- **FR:registry.frontmatter** (P1): Parser MUST reject an entry that lacks a required field or holds an invalid value
  - **FR:registry.frontmatter.code** (P1): Parser MUST reject a code that is not PascalCase
  - **FR:registry.frontmatter.severity** (P1): Parser MUST reject a severity other than `critical`, `major`, `minor`, `warning`, or `informational`
  - **FR:registry.frontmatter.message** (P1): Parser MUST reject a message that spans more than one line
- **FR:registry.h1** (P2): Parser MUST reject a body that does not open with a level-1 heading equal to the code
- **FR:registry.sections** (P1): Parser MUST read the description, the mitigation, and the internal notes from the body
  - **FR:registry.sections.required** (P1): Parser MUST reject an entry that has no description or no mitigation
- **FR:registry.line-endings** (P2): Parser MUST treat Windows and Unix line endings as the same
- **FR:registry.parseable** (P1): Parser MUST return an entry with its metadata and its content for every valid file
- **FR:registry.uniqueness** (P1): Validator MUST report a code that more than one file declares

### FR:build: Build the generated outputs

Product Engineer needs one build call that turns the Markdown codes into typed modules and catalogs so that nobody edits generated files.

- **FR:build.@api** (P1): Interface: `RegistryBuilder.build(options)` from `@xerilium/genesis-core/error-registry/build`
- **FR:build.input** (P1): Options
  - Package name (string) — PascalCase prefix for the generated names
  - Augment module (string) — the module that declares `RegisteredErrorCodes`
  - Codes folder (string) — where the `{Code}.md` files live
  - Output folder (string) — where `codes.ts` and `codes.json` go
  - Locales folder (string) — where `errors.json` goes
- **FR:build.invocation** (P2): Package MUST run the build from a `build:codes` script before its build, typecheck, and test runs
- **FR:build.output** (P1): Files `codes.ts`, `codes.json`, and `errors.json`; the count of entries
  - **FR:build.output.missing** (P2): Builder MUST write empty outputs when the codes folder is missing
- **FR:build.drift** (P2): Test MUST fail when the committed `locales/en/errors.json` differs from the generated one

### FR:codes: Typed codes module

Product Engineer needs a generated module of typed codes so that `AppError` rejects a wrong code or a wrong set of params at compile time.

- **FR:codes.@interface** (P1): Interface: generated file `codes.ts` that declares the code unions, the dictionaries, and a module augmentation of `RegisteredErrorCodes`
  - **FR:codes.@interface.target** (P1): Generator MUST augment the module that the build options name
- **FR:codes.input** (P1): Entries from the codes folder
- **FR:codes.sort** (P2): Generator MUST sort entries by code
- **FR:codes.@union-type** (P1): Interface: exported union of every code
  - **FR:codes.@union-type.simple** (P1): Interface: exported union of the codes whose message has no `{name}` placeholder
  - **FR:codes.@union-type.formatted** (P1): Interface: exported union of the codes whose message has at least one `{name}` placeholder
- **FR:codes.@params** (P1): Interface: exported type that maps each formatted code to an object with one `string | number` value for each placeholder
- **FR:codes.@dictionary** (P1): Interface: one exported constant dictionary for each of these
  - **FR:codes.@dictionary.codes** (P2): Codes, where each key equals its value
  - **FR:codes.@dictionary.messages** (P1): Messages, keyed by code
  - **FR:codes.@dictionary.mitigations** (P1): Mitigations, keyed by code
- **FR:codes.@default-export** (P1): Interface: default export, an object with the `messages` and `mitigations` dictionaries
- **FR:codes.output** (P1): Generated TypeScript file; each message and mitigation is escaped

### FR:catalog: Catalog and locale files

Writers and translators need plain JSON of the codes so that tools and locale files read the same text.

- **FR:catalog.@json** (P2): Interface: generated file `codes.json`
- **FR:catalog.input** (P2): Entries from the codes folder
- **FR:catalog.shape** (P2): Generator MUST write the package name, a version, and the entries sorted by code
  - **FR:catalog.shape.entry** (P2): Entry MUST hold the code, message, severity, category, description, and mitigation
  - **FR:catalog.shape.optional** (P2): Entry MUST hold `source`, `since`, and `related` only when the file sets them
- **FR:catalog.internal-notes-excluded** (P1): Generator MUST NOT write internal notes to any generated file
- **FR:loc.@json** (P1): Interface: generated file `locales/en/errors.json`
- **FR:loc.input** (P1): Entries from the codes folder
- **FR:loc.shape** (P1): Generator MUST write one flat object, sorted by code
  - **FR:loc.shape.placeholders** (P1): Generator MUST keep each `{name}` placeholder in the message as written
  - **FR:loc.shape.mitigation** (P1): Generator MUST write the mitigation under the key `{code}_mitigation`
  - **FR:loc.shape.description** (P2): Generator MUST write the description under the key `{code}_description`
- **FR:loc.regenerate** (P2): Builder MUST overwrite `errors.json` on every run

### FR:validate: Check codes against source

Product Engineer needs a check that source and codes agree so that a typo fails a test before it ships as a "code not registered" error.

- **FR:validate.@test** (P2): Interface: `RegistryValidator.findIssues(input)` and `RegistryValidator.extractSourceCodes(source)`
- **FR:validate.input** (P2): Entries (the metadata of each code) and the set of codes that source references
  - **FR:validate.input.forms** (P2): Extractor MUST read a code from `AppError.create`, `new AppError`, the registry `create` call, and a `*ErrorCodes` constant
- **FR:validate.frontmatter** (P2): Test MUST fail for an entry with invalid metadata
- **FR:validate.coverage** (P2): Validator MUST report a code that source references and no entry declares
- **FR:validate.orphans** (P2): Validator MUST report an owned entry that no source references
  - An entry is owned when its `source` is unset or starts with `feature:`
- **FR:validate.output** (P2): List of issues; empty when none

### FR:compose: Compose codes on a Context

Product Engineer needs every package to register its codes on one Context so that `AppError` finds the text for any code that is installed.

- **FR:compose.@api** (P1): Interface: class `ErrorRegistry`, read from the Context with `ErrorSlots.registry`
- **FR:compose.slot** (P1): Interface: `ErrorRegistryExtension` installs the registry in `ErrorSlots.registry`
  - > - @req FR:runtime-conventions/context.install.extension
- **FR:compose.@function** (P1): Interface: `registerCodes(messages)`, which adds message templates by code
- **FR:compose.@function.mitigations** (P1): Interface: `registerMitigations(mitigations)`, which adds next steps by code
- **FR:compose.@function.catalog** (P2): Interface: `buildCatalog()`, which returns the flat catalog of every registered message and mitigation
- **FR:compose.input** (P1): Messages or mitigations — an object of text by code
- **FR:compose.merge** (P1): Registry MUST add each registration to the codes it already holds
- **FR:compose.duplicates** (P1): Registry MUST throw when a code is registered again with different text
  - **FR:compose.duplicates.idempotent** (P2): Registry MUST accept a repeat registration with the same text
  - **FR:compose.duplicates.mitigations** (P2): Registry MUST apply the same rules to mitigations
- **FR:compose.lookup** (P1): Registry MUST return the registered message for a code, or undefined when none
  - **FR:compose.lookup.mitigation** (P1): Registry MUST return the registered mitigation for a code, or undefined when none
- **FR:compose.auto-register** (P1): Extension MUST register the codes that core owns when it creates the registry
  - **FR:compose.auto-register.mitigations** (P1): Extension MUST register the mitigations of those codes
- **FR:compose.isolated** (P1): Registry MUST share no codes with the registry of another Context
  - > - @req FR:runtime-conventions/context.create.isolated
- **FR:compose.collaborators** (P2): Extension options
  - Logger (function?) — takes the Context and a source; returns an `ErrorLogger`; default no logging
  - Translator (function?) — takes the Context; returns the active `ErrorTranslator` or undefined; default none
  - **FR:compose.collaborators.lazy** (P1): Registry MUST call each option on use, not on install

## Data Model

- **FR:$error-metadata** (P2): **`ErrorMetadata`** — The front matter of a code file.
  - `code` (string) — PascalCase; equals the file name
  - `message` (string) — One line; may hold `{name}` placeholders
  - `severity` (string) — One of `critical`, `major`, `minor`, `warning`, `informational`
  - `category` (string) — Group for readers
  - `source` (string?) — `feature:{id}` for a code that this package raises; any other value for an external code
  - `since` (string?) — Version that added the code
  - `related` (string[]?) — Codes that readers may need next
- **FR:$error-content** (P2): **`ErrorContent`** — The body of a code file.
  - `description` (string) — What happened
  - `mitigation` (string) — Next steps as Markdown
  - `internalNotes` (string?) — For engineers; never written to a generated file
- **FR:$error-code** (P1): **`RegisteredErrorCodes`** — Interface that each generated module extends.
  - Key — a code
  - Value — the params object, or `never` for a code without params
  - `ErrorCode` — the union of the keys
- **FR:$mitigation-key** (P2): **Mitigation key** — `{code}_mitigation`; a sibling key in a locale catalog.
- **FR:$description-key** (P3): **Description key** — `{code}_description`; written for translators and tools; the runtime never reads it.
- **FR:$error-logger** (P2): **`ErrorLogger`** — The logger view that errors write to.
  - `warn(action, error, data?)` — Log a warning; error is undefined for a warning with no error
  - `error(action, error)` — Log an error
- **FR:$error-translator** (P2): **`ErrorTranslator`** — The active-locale view that errors read.
  - `language` (string) — Active language tag
  - `exists(key)` (boolean) — True when the catalog holds the key
  - `t(key, options?)` (unknown) — Value for the key

## Architecture Constraints

- Decision: The registry is a class on the Context, not module state. A module map cannot hold two sets of codes, so it breaks server rendering, workers, and isolated tests. Each Context builds its own registry.
- Decision: The registry reads the logger and the locale through options that the composition root supplies. The registry names neither area, so no import cycle forms.
- Decision: The generated `codes.ts` goes to a gitignored folder and is rebuilt before each build, typecheck, and test. The generated `errors.json` is committed, because translators read it.
- Decision: The build tooling depends on `gray-matter`, declared as an optional peer dependency, so the runtime keeps no dependency.

## External Dependencies

- `gray-matter` — front matter parser; build tooling only
- `fast-glob` — source scan in tests only
