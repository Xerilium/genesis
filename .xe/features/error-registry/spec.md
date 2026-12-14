---
id: error-registry
title: Error Registry
description: Error codes declared in Markdown, built into typed modules and locale files, and composed on a Context
dependencies:
  - runtime-conventions
---

<!-- markdownlint-disable single-title -->

# Feature: Error Registry

## Purpose

Give every package one place to declare its error codes, each with a message and a next step. Ends at the codes and their text. Throwing and showing errors are out of scope.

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
- **FR:registry.uniqueness** (P2): Test MUST fail when more than one file declares the same code
- **FR:registry.output** (P1): Entry (object) — the metadata (@req FR:$error-metadata) and the content (@req FR:$error-content) of a valid file

### FR:build: Build the generated outputs

Product Engineer needs to turn the Markdown codes into typed modules and catalogs with one build call so that nobody edits generated files.

- **FR:build.@api** (P1): Interface: `RegistryBuilder.build(options)` from `@xerilium/genesis-core/error-registry/build`
- **FR:build.@script** (P2): Interface: script `build:codes` in the `package.json` of the package that owns the codes
- **FR:build.input** (P1): Options
  - Package name (string) — PascalCase prefix for the generated names
  - Augment module (string) — the module that declares `RegisteredErrorCodes`
  - Codes folder (string) — where the `{Code}.md` files live
  - Output folder (string) — where `codes.ts` and `codes.json` go
  - Locales folder (string) — where `errors.json` goes
- **FR:build.invocation** (P2): Package scripts MUST run `build:codes` before `build`, `typecheck`, and `test`
- **FR:build.missing** (P2): Builder MUST write empty outputs when the codes folder is missing
- **FR:build.internal-notes** (P1): Builder MUST NOT write internal notes to any generated file
- **FR:build.drift** (P2): Test MUST fail when the committed `locales/en/errors.json` differs from the generated one
- **FR:build.output** (P1): Result
  - Generated files (files) — `codes.ts` and `codes.json` in the output folder, and `errors.json` in the locales folder
  - Count (number) — the number of entries built

### FR:codes: Typed codes module

Product Engineer needs a generated module of typed codes so that a wrong code or a wrong set of params fails at compile time.

- **FR:codes.@interface** (P1): Interface: generated file `codes.ts` that declares the code unions, the dictionaries, and a module augmentation of `RegisteredErrorCodes`
- **FR:codes.@union-type** (P1): Interface: exported union of every code
  - **FR:codes.@union-type.simple** (P1): Interface: exported union of the codes whose message has no `{name}` placeholder
  - **FR:codes.@union-type.formatted** (P1): Interface: exported union of the codes whose message has at least one `{name}` placeholder
- **FR:codes.@params** (P1): Interface: exported type that maps each formatted code to an object with one `string | number` value for each placeholder
- **FR:codes.@dictionary** (P1): Interface: one exported constant dictionary for each of these
  - **FR:codes.@dictionary.codes** (P2): Codes, where each key equals its value
  - **FR:codes.@dictionary.messages** (P1): Messages, keyed by code
  - **FR:codes.@dictionary.mitigations** (P1): Mitigations, keyed by code
- **FR:codes.@default-export** (P1): Interface: default export, an object with the `messages` and `mitigations` dictionaries
- **FR:codes.input** (P1): Entries (object[]) — the parsed files of the codes folder
- **FR:codes.target** (P1): Generator MUST augment the module that the build options name
- **FR:codes.sort** (P2): Generator MUST sort entries by code
- **FR:codes.escape** (P1): Generator MUST escape each message and mitigation for a TypeScript string
- **FR:codes.output** (P1): Module (string) — the TypeScript source of `codes.ts`

### FR:catalog: JSON catalog of codes

Product Engineer needs a JSON catalog of every code so that tools read the full entries without the internal notes.

- **FR:catalog.@json** (P2): Interface: generated file `codes.json`
- **FR:catalog.input** (P2): Entries (object[]) — the parsed files of the codes folder
- **FR:catalog.shape** (P2): Generator MUST write the package name, a version, and the entries
  - **FR:catalog.shape.sorted** (P2): Generator MUST sort the entries by code
  - **FR:catalog.shape.entry** (P2): Generator MUST write the code, message, severity, category, description, and mitigation of each entry
  - **FR:catalog.shape.optional** (P2): Generator MUST omit `source`, `since`, and `related` from an entry that does not set them

### FR:loc: English locale file

Product Engineer needs an English locale file of every code so that translators and the runtime read the same text.

- **FR:loc.@json** (P1): Interface: generated file `locales/en/errors.json`
- **FR:loc.input** (P1): Entries (object[]) — the parsed files of the codes folder
- **FR:loc.shape** (P1): Generator MUST write one flat object
  - **FR:loc.shape.sorted** (P1): Generator MUST sort the keys by code
  - **FR:loc.shape.placeholders** (P1): Generator MUST keep each `{name}` placeholder in the message as written
  - **FR:loc.shape.mitigation** (P1): Generator MUST write the mitigation under the key `{code}_mitigation`
  - **FR:loc.shape.description** (P2): Generator MUST write the description under the key `{code}_description`
- **FR:loc.regenerate** (P2): Builder MUST overwrite `errors.json` on every run

### FR:validate: Check codes against source

Product Engineer needs to check that source and codes agree so that a typo fails a test before it ships as a "code not registered" error.

- **FR:validate.@api** (P2): Interface: `RegistryValidator.findIssues(input)` and `RegistryValidator.extractSourceCodes(source)`
- **FR:validate.input** (P2): Input
  - Entries (@req FR:$error-metadata) — the metadata of each code
  - Source codes (string[]) — the codes that source references
- **FR:validate.forms** (P2): Validator MUST read a code from `AppError.create`, `new AppError`, the registry `create` call, and a `*ErrorCodes` constant
- **FR:validate.frontmatter** (P2): Test MUST fail for an entry with invalid metadata
- **FR:validate.coverage** (P2): Validator MUST report a code that source references and no entry declares
- **FR:validate.orphans** (P2): Validator MUST report an owned entry that no source references
  - **FR:validate.orphans.owned** (P2): Validator MUST treat an entry as owned when its `source` is unset or starts with `feature:`
- **FR:validate.output** (P2): Issues (object[]) — one for each problem found; empty when none

### FR:compose: Compose codes on a Context

Product Engineer needs to register the codes of every package on one Context so that a lookup finds the text for any installed code.

- **FR:compose.@api** (P1): Interface: class `ErrorRegistry`, read from the Context with `ErrorSlots.registry`
- **FR:compose.slot** (P1): Interface: `ErrorRegistryExtension`, which installs the registry in `ErrorSlots.registry`
  > - @req FR:runtime-conventions/context.install.extension
- **FR:compose.@function** (P1): Interface: `registerCodes(messages)`, which adds messages by code
  - **FR:compose.@function.mitigations** (P1): Interface: `registerMitigations(mitigations)`, which adds mitigations by code
  - **FR:compose.@function.lookup** (P1): Interface: `lookupMessage(code)` and `lookupMitigation(code)`
  - **FR:compose.@function.catalog** (P2): Interface: `buildCatalog()`, which returns the flat catalog of every registered message and mitigation
  - **FR:compose.@function.collaborators** (P1): Interface: `translator()` and `logger(source)`, which return the collaborators that errors use
- **FR:compose.input** (P1): Input
  - Messages (object) — text by code, for `registerCodes`
  - Mitigations (object) — text by code, for `registerMitigations`
  - Logger (function?) — takes the Context and a source; returns an `ErrorLogger`; default no logging
  - Translator (function?) — takes the Context; returns the active `ErrorTranslator` or undefined; default none
- **FR:compose.merge** (P1): Registry MUST add each registration to the codes it already holds
- **FR:compose.duplicates** (P1): Registry MUST throw when a code is registered again with a different message
  - **FR:compose.duplicates.idempotent** (P2): Registry MUST accept a repeat registration with the same text
  - **FR:compose.duplicates.mitigations** (P2): Registry MUST throw when a code is registered again with a different mitigation
- **FR:compose.lookup** (P1): Registry MUST return the registered message for a code, or undefined when none
  - **FR:compose.lookup.mitigation** (P1): Registry MUST return the registered mitigation for a code, or undefined when none
- **FR:compose.auto-register** (P1): Extension MUST register the codes that core owns when it creates the registry
  - **FR:compose.auto-register.mitigations** (P1): Extension MUST register the mitigations of those codes
- **FR:compose.isolated** (P1): Registry MUST share no codes with the registry of another Context
  > - @req FR:runtime-conventions/context.create.isolated
- **FR:compose.lazy** (P1): Registry MUST call the logger and translator options on use, not on install

## Data Model

- **FR:$error-metadata** (P2): **`ErrorMetadata`** — The front matter of a code file.
  - `code` (string) — PascalCase; equals the file name
  - `message` (string) — One line; may hold `{name}` placeholders
  - `severity` (string) — One of `critical`, `major`, `minor`, `warning`, `informational`
  - `category` (string) — Group for readers
  - `source` (string?) — `feature:{id}` for a code that this package raises; any other value for an external code
  - `since` (string?) — Version that introduced the code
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
- `tsx` — runs the build script
