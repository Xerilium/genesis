---
id: design-system
title: Design System
description: Root scope, parts, value source, brand assets, and consumer contract for every interface
dependencies: []
---

<!-- markdownlint-disable single-title -->

# Feature: Design System

## Purpose

Give every interface one shared visual and verbal contract. The design system is the root of the design language: It sets the scope, the parts, and the rules every consumer follows. It ends at the contract; each part owns its own values and rules.

## Scenarios

### FR:scope: Scope and parts

Product Designer needs one defined scope and one owner for each rule so that every interface follows the same language.

- **FR:scope.interfaces** (P1): Design system MUST cover UI, CLI, MCP, and API with one voice, one set of terms, and one structure
  - **FR:scope.interfaces.principles** (P2): Design system MUST follow the design principles in `.xe/product.md`
- **FR:scope.parts** (P1): Design system MUST split into five parts, each with one purpose
  - **FR:scope.parts.foundations** (P1): Foundations part MUST own color, type, space, shape, elevation, icon, and gradient values
    > - @req FR:design-foundations/color
  - **FR:scope.parts.content** (P1): Content part MUST own voice, terms, messages, and shared strings
    > - @req FR:design-content/voice
  - **FR:scope.parts.inclusion** (P1): Inclusion part MUST own the access rules for people and agents
    > - @req FR:design-inclusion/wcag
  - **FR:scope.parts.interaction** (P1): Interaction part MUST own motion, states, AI behavior, and patterns
    > - @req FR:design-interaction/motion
  - **FR:scope.parts.themes** (P1): Themes part MUST own the theme model, the modes, and the presets
    > - @req FR:design-themes/theme
- **FR:scope.owner** (P2): Design system MUST give each rule exactly one owning part
- **FR:scope.boundary** (P3): Design system MUST leave component internals and runtime services to other features

### FR:values: Value source

Product Engineer needs one source of design values so that every package and platform shows the same product.

- **FR:values.@json** (P1): Interface: DTCG JSON files in the values package
- **FR:values.@css** (P1): Interface: CSS custom properties with the prefix `--gen-`, one per value
- **FR:values.@types** (P2): Interface: A typed map of every value name
- **FR:values.format** (P1): Values package MUST define every value in DTCG JSON
- **FR:values.naming** (P1): Values package MUST name each value as a lowercase kebab-case dot path
  - **FR:values.naming.path** (P1): Values package MUST order the path as category, role, variant, then state
  - **FR:values.naming.tiers** (P1): Values package MUST define two tiers: Ramp values hold raw data, role values alias ramp values
    - **FR:values.naming.tiers.contrast** (P1): Contrast mode MAY set role values as literals, as the one exception to aliasing
      > - @req FR:design-foundations/color.contrast-mode
  - **FR:values.naming.vocabulary** (P2): Values package MUST use "foundations" and "value", never "token"
- **FR:values.types** (P2): Values package MUST use these DTCG types: `color`, `dimension`, `fontFamily`, `fontWeight`, `duration`, `cubicBezier`, `number`, `shadow`, `gradient`, `typography`, and `strokeStyle`
- **FR:values.modes** (P1): Values package MUST define the same value names in light, dark, and contrast modes
- **FR:values.generate** (P1): Values package MUST generate all CSS and typed output from the JSON
- **FR:values.sync** (P1): Build MUST fail when a generated file differs from its source
- **FR:values.validate** (P1): Build MUST validate every values file against the DTCG schema
- **FR:values.pin** (P2): Values package MUST treat a renamed or removed value as a breaking change
- **FR:values.deprecate** (P3): Values package MUST keep a deprecated value, with its replacement, for one major version
- **FR:values.semver** (P3): Values package MUST add values in minor versions and change them in major versions
- **FR:values.cascade** (P1): Values package MUST generate CSS that sets light values on `:root`
  - **FR:values.cascade.mode** (P1): Generated CSS MUST override values per `[data-gen-mode]` for `dark` and `contrast`
  - **FR:values.cascade.auto** (P1): Generated CSS MUST support the `auto` mode in the resolution order that themes define
    > - @req FR:design-themes/mode.auto

### FR:brand: Brand assets

Product Designer needs a fixed set of brand assets so that the brand looks the same in every product.

- **FR:brand.set** (P2): Brand assets MUST include the mark, wordmark, lockup, favicon, app icon, and social image
- **FR:brand.mark** (P2): Mark MUST meet these properties whichever artwork fills it
  - **FR:brand.mark.small** (P2): Mark MUST stay legible at 16px
  - **FR:brand.mark.modes** (P2): Mark MUST have a light variant and a dark variant
  - **FR:brand.mark.placeholder** (P2): Brand assets MUST use a plain square in neutral 400 as the mark until artwork meets every mark property
- **FR:brand.variants** (P2): Mark, wordmark, and lockup MUST ship in light, dark, and single-color variants as SVG
  - **FR:brand.variants.platform** (P2): Favicon, app icon, and social image MUST ship as PNG at each platform size
    - **FR:brand.variants.platform.favicon** (P2): Favicon MUST also ship as ICO and SVG
- **FR:brand.build** (P3): Mark MUST sit on the 4px grid and work in one color before it uses a gradient
- **FR:brand.clear-space** (P2): Brand assets MUST keep clear space of half the mark height on every side
- **FR:brand.min-size** (P2): Brand assets MUST NOT render below 16px for the mark and 80px wide for the wordmark
- **FR:brand.name** (P3): Brand assets MUST be replaceable by name through a theme
- **FR:brand.alt** (P2): Brand assets MUST have a text alternative or be marked decorative

### FR:contract: Consumer contract

Product Engineer needs one contract to follow so that products re-skin through a theme and never fork the framework.

- **FR:contract.roles** (P1): Consumer MUST read role values only, never ramp values or raw literals
- **FR:contract.customize** (P1): Consumer MUST customize the look through a theme and nowhere else
- **FR:contract.mode** (P1): Consumer MUST select the mode with the `data-gen-mode` attribute: `light`, `dark`, `contrast`, or `auto`
- **FR:contract.theme** (P2): Consumer MUST select the theme with the `data-gen-theme` attribute on any element
- **FR:contract.generated** (P2): Consumer MUST use the generated output for its platform
  - **FR:contract.generated.own** (P2): Consumer MUST NOT define its own value
- **FR:contract.parts** (P2): Consumer MUST follow every part of the design system as one contract
- **FR:contract.agents** (P2): Design system MUST publish its rules as plain Markdown that an AI agent reads without guessing

### Non-functional Requirements

- **NFR:values.size** (P4): Generated CSS for all modes MUST stay under 12 KB gzipped
- **NFR:values.runtime** (P4): Generated output MUST have no runtime dependency
- **NFR:values.deterministic** (P3): Build MUST produce byte-identical output for identical input
- **NFR:values.parity** (P2): Tests MUST fail when light, dark, and contrast modes define different names

## Data Model

- **FR:$value** (P2): **`Value`** — One named design value, in DTCG form.
  - `Name` (string) — Dot path, for example `color.surface.base`
  - `Type` (string) — A DTCG type from the allowed types
  - `Value` (object) — A literal, or an alias to another value in braces
  - `Description` (string?) — One plain sentence
  - `Deprecated` (string?) — Name of the replacement value
  - Relationships: A role `Value` aliases one ramp `Value`. A mode may override a role `Value`.

## Architecture Constraints

- Decision: Fluent 2 is the base design language and the Microsoft Writing Style Guide is the base for content. Extend both where they fall short of the 2035 vision: Mono type for data, intelligence treatments, luminosity, motion that feels alive, deep neutrals, and small corner radii. Customers work in the Microsoft ecosystem and expect a familiar feel. Rejected: Adopting Fluent 2 as is, which sets no futuristic look; rebuilding every Fluent component, which costs too much; generic purple AI gradients, neon glow, and large radii, which look cheap.
- Decision: Fluent UI is the starting component library for reuse and time to market. Genesis may diverge from it, or adopt another library, to meet design, speed, or performance goals while keeping the Microsoft-aligned feel.
- Decision: Genesis lives five years and is revisited in 2031 with a new ten-year vision. A short lifespan keeps the system current.
- Decision: One values package is the only source. Rejected: Per-platform definitions, which drift.
- Decision: Two tiers (ramp, role). Components read roles, so a theme re-skins by changing aliases.
- Decision: CSS prefix `--gen-` and attribute prefix `data-gen-`; "gen" is short for Genesis. It is short and avoids clashes with product variables.
- Decision: Names follow Fluent 2 shape with a variant added (category, role, variant, state) so Fluent knowledge carries over.
- Decision: Mode lives in an attribute, not a class, so any element can scope a mode.

## External Dependencies

None
