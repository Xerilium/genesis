# Blueprint: Genesis

Genesis is an open-source application framework for every interface: UI, content, CLI, MCP, and API. It holds the design system, themed components, and runtime capabilities. Themes customize it. One feature owns each purpose. Specs hold FR groups. A spec splits only when it grows too large.

## Architecture

An arrow points from a feature to a feature it depends on.

```mermaid
graph TD
  design_system[design-system]
  design_foundations[design-foundations]
  design_interaction[design-interaction]
  design_content[design-content]
  design_themes[design-themes]
  design_inclusion[design-inclusion]
  config_settings[config-settings]
  runtime_conventions[runtime-conventions]
  error_registry[error-registry]
  error_handling[error-handling]
  logging[logging]
  i18n[i18n]
  components[components]
  design_cli[design-cli]
  design_mcp[design-mcp]
  design_api[design-api]
  design_runtime[design-runtime]
  design_foundations --> design_system
  design_interaction --> design_system
  design_interaction --> design_content
  design_interaction --> design_foundations
  design_content --> design_system
  design_themes --> design_system
  design_themes --> design_foundations
  design_inclusion --> design_system
  design_inclusion --> design_foundations
  design_inclusion --> design_interaction
  design_inclusion --> design_themes
  config_settings --> runtime_conventions
  error_registry --> design_content
  error_handling --> error_registry
  error_handling --> logging
  error_handling --> runtime_conventions
  logging --> config_settings
  logging --> runtime_conventions
  components --> design_foundations
  components --> design_interaction
  components --> design_themes
  components --> design_inclusion
  i18n --> design_content
  i18n --> config_settings
  i18n --> runtime_conventions
  design_cli --> design_foundations
  design_cli --> design_content
  design_cli --> design_inclusion
  design_mcp --> design_content
  design_mcp --> design_inclusion
  design_api --> design_content
  design_api --> design_inclusion
  design_runtime --> design_system
  design_runtime --> design_foundations
  design_runtime --> design_themes
```

## Data Model

None

## Roadmap

```mermaid
gantt
  title Roadmap (relative size)
  dateFormat X
  axisFormat %s
  section Wave 1.1 Roots
    design-system :design_system, 0, 3
    runtime-conventions :runtime_conventions, 0, 1
    config-settings :config_settings, after runtime_conventions, 2
  section Wave 1.2 Design parts and logging
    design-foundations :design_foundations, after design_system, 3
    design-content :design_content, after design_system, 2
    logging :logging, after config_settings, 2
  section Wave 1.3 Themes, interaction, and runtime services
    design-interaction :design_interaction, after design_system design_content design_foundations, 2
    design-themes :design_themes, after design_system design_foundations, 2
    error-registry :error_registry, after design_content, 2
    i18n :i18n, after design_content config_settings, 2
  section Wave 1.4 Access, runtime, and error handling
    design-inclusion :design_inclusion, after design_system design_foundations design_interaction design_themes, 1
    error-handling :error_handling, after error_registry logging, 1
    design-runtime :design_runtime, after design_system design_foundations design_themes, 2
  section Wave 1.5 Components
    components :components, after design_foundations design_interaction design_themes design_inclusion, 3
  section Wave 2.1 CLI standards
    design-cli :design_cli, after design_foundations design_content design_inclusion, 2
  section Wave 3.1 MCP standards
    design-mcp :design_mcp, after design_content design_inclusion, 2
  section Wave 4.1 API standards
    design-api :design_api, after design_content design_inclusion, 2
```

`design-system` is the root. It states the scope, how the parts fit, and the consumer contract. The other features follow that contract.

A wave holds features that do not depend on each other. A wave starts after the waves it depends on finish. A check mark links a feature to its spec.

### Milestones

A milestone is a release. Each milestone lists the features it delivers. Milestones ship in order.

#### Milestone 0.1: Internal release

_Outcome: Products consume Genesis from one package and one hosted stylesheet._

- Features: sdk-css, sdk-react, docs-site, docs-playground, and the `component-*` specs.
- Package `@xerilium/genesis-react`: foundations, `gen-*` component CSS, and typed React components.
- Hosted CSS at `css/<MAJOR.MINOR>/genesis.css`, with `css/0/` and `css/latest/`.
- The docs site on GitHub Pages: static component mockups, each with a docs page and playground.
- Out: Runtime packages, which 0.2 owns. Components beyond those above, which 0.3 owns.

#### Milestone 0.2: Foundation code

_Outcome: Genesis runtime packages match proven code from the source codebase, with product specifics removed._

- Features: runtime-conventions, config-settings, logging, error-registry, error-handling, i18n, and other foundational code the source codebase proves, such as URL safety.
- Each package carries the latest behavior of its source feature, minus product-specific names, keys, and behavior.
- Every package follows `runtime-conventions`: classes grouped by namespace, with no loose exported functions.
- Out: Product-specific code, such as auth and analytics tied to one product.

#### Milestone 0.3: Product components

_Outcome: Genesis holds the components the first consuming product needs._

- Components from the source codebase, generalized to `gen-*` classes and `--gen-*` values.
- Each component has a `component-{name}` spec, a docs page, a playground, and tests.
- Open questions: Which components belong in the list. The consuming product confirms the list before work starts.

### Phase 1: UI

_Strategic intent: Define the visual design system, content standards, and runtime._

Direction: Genesis defines its own design system, with themes layered on top. The look is futuristic and AI-forward, with restrained colorful gradients, small rounded corners, and a high-design, professional finish. The language takes what works from Material 3, Carbon, and others, and improves what does not. See `design-system/spec.md`.

Open items: `OPEN:brand.mark`, mark artwork deferred. `OPEN:imagery`, imagery direction. `OPEN:chart.usage`, chart usage rules. `OPEN:governance`, design system governance. All in design-system `direction.md`.

#### Wave 1.1: Roots

- ✅ [design-system](./design-system/spec.md) (Large) — Shared visual contract: Values, brand assets, and the consumer contract.
- **config-settings** (Medium) — App configuration and feature flags.
  - Scope: In: Ordered provider pipeline of flat key/value layers, typed reads, querystring overrides. Out: Any one product's settings.
  - Dependencies: None
- **runtime-conventions** (Small) — One code pattern, shared Context, and enforcing tooling for runtime packages.
  - Scope: In: Class and namespace layout, naming, exports, the ban on loose functions, the Context that shares services, and the tooling that enforces them. Out: Any one package's behavior.
  - Dependencies: None

#### Wave 1.2: Design parts and logging

- ✅ [design-foundations](./design-foundations/spec.md) (Large) — Color, type, space, shape, elevation, icon, and gradient values.
- ✅ [design-content](./design-content/spec.md) (Medium) — Voice, terms, message wording, and strings for every interface.
- **logging** (Medium) — One Logger with pluggable providers.
  - Scope: In: Severity logs, structured telemetry, buffer, redaction, providers, consent level. Out: Any one product's events.
  - Dependencies: config-settings

#### Wave 1.3: Themes, interaction, and runtime services

- ✅ [design-interaction](./design-interaction/spec.md) (Medium) — Motion, states, AI-forward behavior, and patterns.
- ✅ [design-themes](./design-themes/spec.md) (Medium) — Theme and preset model for customization.
- **error-registry** (Medium) — Per-package error registries.
  - Scope: In: The message model (code, severity, message, next step), Markdown entries, generated typed codes and locale files, runtime composition. Out: Wording rules, which design-content owns.
  - Dependencies: design-content
- **i18n** (Medium) — Locale, strings, plurals, and formats.
  - Scope: In: String catalogs, language and region resolution, pseudo-locales, text direction resolved per language (mirrored values live in design-foundations), date, number, and currency formats. Out: Translations.
  - Dependencies: design-content, config-settings

#### Wave 1.4: Access, runtime, and error handling

- ✅ [design-inclusion](./design-inclusion/spec.md) (Small) — Access rules for people and agents, each linked to the part that owns it.
- **error-handling** (Small) — Coded errors and an error boundary.
  - Scope: In: Error classes, registry lookup, error boundary. Out: Error text and rendering per product.
  - Dependencies: error-registry, logging
- **design-runtime** (Medium) — Runtime that applies design values, themes, and modes in the UI package.
  - Scope: In: The value layer as CSS custom properties and a typed map, theme objects and the theme registry, theme and breakpoint hooks, forced-colors detection, contrast helpers, brand names. Out: Values and rules, which the design parts own.
  - Dependencies: design-system, design-foundations, design-themes

#### Wave 1.5: Components

- **components** (Large) — Themed components that read foundation values.
  - Scope: In: Component roles and anatomy, states from design-interaction, theme-driven styling, accessible behavior, usage guidance. Out: Product views and the values owned by design-foundations.
  - Dependencies: design-foundations, design-interaction, design-themes, design-inclusion

### Phase 2: CLI

_Strategic intent: Give command-line tools one look, voice, and grammar._

#### Wave 2.1: CLI standards

- **design-cli** (Medium) — Terminal output and command standards.
  - Scope: In: ANSI palette, symbols, no-color and non-TTY behavior, progress, command grammar, flags, help layout, exit codes. Out: Any one product's commands.
  - Dependencies: design-foundations, design-content, design-inclusion

### Phase 3: MCP

_Strategic intent: Give AI agents tools and results they use without guessing._

#### Wave 3.1: MCP standards

- **design-mcp** (Medium) — Tool and result standards written for agents.
  - Scope: In: Tool description and parameter rules, result shape, error mapping from the error registry. Out: Wire protocol and any one product's tools.
  - Dependencies: design-content, design-inclusion

### Phase 4: API

_Strategic intent: Give every API one structure and one error model._

#### Wave 4.1: API standards

- **design-api** (Medium) — Resource and error standards.
  - Scope: In: Resource structure, ids, paging, filtering, error fields and codes mapped from the error registry. Out: Transport and any one product's resources.
  - Dependencies: design-content, design-inclusion
