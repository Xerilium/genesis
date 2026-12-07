---
id: design-themes
title: Design Themes
description: Theme and preset model with light, dark, and contrast modes and contrast validation
dependencies:
  - design-foundations
  - design-system
---

<!-- markdownlint-disable single-title -->

# Feature: Design Themes

## Purpose

Let any product re-skin the whole framework by overriding values, with no fork and no loss of access. A theme changes the look; it never changes the structure, the behavior, or the access floor.

## Scenarios

### FR:theme: Theme file

Product Designer needs a theme file so that one file re-skins every interface.

- **FR:theme.@json** (P1): Interface: A DTCG JSON file named `{theme-id}.json`
- **FR:theme.input** (P1): Theme — overrides values by name
  > - @req FR:design-system/$value
- **FR:theme.id** (P2): Theme MUST use a lowercase kebab-case id
- **FR:theme.override** (P1): Theme MUST override values by their names
  - **FR:theme.override.add** (P1): Theme MUST NOT add a name that the foundations lack
  - **FR:theme.override.assets** (P2): Theme MUST swap a brand asset by supplying a file with the same name as the asset
    > - @req FR:design-system/brand.name
- **FR:theme.extends** (P2): Theme MAY extend one other theme
  - **FR:theme.extends.default** (P2): Theme MUST extend no theme when it names none, and then inherit the foundations
  - **FR:theme.extends.order** (P2): Theme MUST resolve in the order foundations, preset, product theme
- **FR:theme.inherit** (P2): Theme MUST inherit every value that it does not override
- **FR:theme.output** (P1): Generated CSS and typed map — one set per theme
  > - @req FR:design-system/values.generate
- **FR:theme.validate** (P1): Build MUST validate the theme file against the DTCG schema

### FR:scope: Override scope

Product Designer needs clear limits on what a theme changes so that no theme breaks access or consistency.

- **FR:scope.open** (P1): Theme MAY override these values
  - **FR:scope.open.brand** (P1): Theme MAY override the brand ramp
  - **FR:scope.open.neutral** (P1): Theme MAY override the neutral tint
  - **FR:scope.open.accent** (P1): Theme MAY override the accent ramp
  - **FR:scope.open.status** (P1): Theme MAY override the status hue within 20 degrees
  - **FR:scope.open.chart** (P1): Theme MAY override the chart ramp
  - **FR:scope.open.families** (P1): Theme MAY override the font families
  - **FR:scope.open.scale** (P1): Theme MAY override the radius scale
  - **FR:scope.open.gradient** (P1): Theme MAY override the accent gradient stops and the luminous edge stops
  - **FR:scope.open.assets** (P1): Theme MAY override the brand assets
  - **FR:scope.open.density** (P1): Theme MAY set the density default to default or comfortable
  - **FR:scope.open.default** (P1): Theme MUST keep the Xe value for each open value that it does not override
  - **FR:scope.open.radius** (P2): Theme MUST keep each radius at 8px or less, except full
  - **FR:scope.open.fonts** (P2): Theme MUST name a fallback stack and an open-license font for each family
- **FR:scope.locked** (P1): Theme MUST NOT override these values
  - **FR:scope.locked.grid** (P1): Theme MUST NOT override the 4px grid
  - **FR:scope.locked.text** (P1): Theme MUST NOT override the minimum text size
  - **FR:scope.locked.focus** (P1): Theme MUST NOT override the focus ring thickness
  - **FR:scope.locked.target** (P1): Theme MUST NOT override the 24px and 44px target minimums
  - **FR:scope.locked.roles** (P1): Theme MUST NOT override role names
  - **FR:scope.locked.motion** (P1): Theme MUST NOT override motion reduction
  - **FR:scope.locked.contrast** (P1): Theme MUST NOT override contrast thresholds
- **FR:scope.status** (P1): Theme MUST keep status colors recognizable as green, amber, red, and blue
- **FR:scope.ai** (P2): Theme MUST keep the AI glow limits
  > - @req FR:design-foundations/gradient.glow.cap

### FR:mode: Modes

Product Engineer needs light, dark, and contrast modes so that every person gets a readable product.

- **FR:mode.set** (P1): Theme MUST define light, dark, and contrast modes with the same value names
- **FR:mode.derive** (P2): Theme MUST derive role values for each mode from its ramps unless it overrides them
- **FR:mode.auto** (P1): Product MUST resolve the `auto` mode in this order
  - **FR:mode.auto.forced** (P1): Product MUST apply system colors first when forced colors is active
  - **FR:mode.auto.contrast** (P1): Product MUST resolve prefers more contrast to contrast second
  - **FR:mode.auto.dark** (P1): Product MUST resolve prefers dark color scheme to dark third
  - **FR:mode.auto.light** (P1): Product MUST resolve light otherwise
- **FR:mode.choose** (P2): Product MUST let a person select a mode
  - **FR:mode.choose.remember** (P2): Product MUST remember the choice
- **FR:mode.switch** (P1): Product MUST switch mode and theme without a reload
  - **FR:mode.switch.flash** (P1): Product MUST NOT flash the wrong mode at first paint
- **FR:mode.scope** (P2): Product MUST apply a theme or mode to any element through its attribute, for nested previews
- **FR:mode.contrast** (P1): Contrast mode MUST use these values
  - **FR:mode.contrast.surface** (P1): Contrast mode MUST use black and white surfaces
  - **FR:mode.contrast.text** (P1): Contrast mode MUST use 7:1 text
  - **FR:mode.contrast.border** (P1): Contrast mode MUST use 2px borders on every control
  - **FR:mode.contrast.shadow** (P1): Contrast mode MUST use no shadows
    > - @req FR:design-foundations/shape.elevation.contrast
    > - @req FR:design-foundations/gradient.contrast
- **FR:mode.dark** (P2): Dark mode MUST use the deep neutral surfaces
  - **FR:mode.dark.black** (P2): Dark mode MUST NOT use pure black for the base surface
- **FR:mode.forced** (P1): Theme MUST give way to system colors when `forced-colors` is active

### FR:preset: Presets

Product Designer needs ready presets so that products start from a finished look.

- **FR:preset.xe** (P1): Genesis MUST ship the Xe preset as the default, with the values as defined
- **FR:preset.violet** (P2): Genesis MUST ship a second example preset, the violet preset
  - **FR:preset.violet.diff** (P2): The violet preset MUST differ from Xe in brand ramp and font families only
  - **FR:preset.violet.brand** (P2): The violet preset MUST set the brand ramp to one violet in 12 steps
    - Steps: 10 `#F6F1FD`, 20 `#E9DFFB`, 30 `#D4BFF8`, 40 `#BB9AF4`, 50 `#A275F0`, 60 `#8347EB`, 70 `#6A23E7`, 80 `#5816CA`, 90 `#4812A5`, 100 `#3A0F85`, 110 `#2C0B65`, 120 `#200849`
  - **FR:preset.violet.fonts** (P2): The violet preset MUST set the text family to Noto Sans and the data family to Noto Sans Mono
    - **FR:preset.violet.fonts.fallback** (P2): The violet preset MUST keep the Xe fallback stacks
  - **FR:preset.violet.roles** (P2): The violet preset MUST keep every other value and role map as in Xe
    - Brand roles: Follow the preset brand ramp by the same step numbers. The luminous edge keeps its Xe brand and violet hues. The accent gradient keeps its Xe stops: Brand 80 to violet 70 in light and brand 50 to violet 50 in dark, read from the Xe ramps. Info roles keep their Xe cyan-teal values, so info stays distinct from the violet brand.
- **FR:preset.proof** (P2): The violet preset MUST pass every validation that Xe passes
- **FR:preset.use** (P2): Product MUST start from a preset and override as little as it needs
- **FR:preset.names** (P3): Genesis MUST NOT name a customer in any example preset

### FR:validate: Contrast validation

Product Designer needs automatic checks so that no theme ships with unreadable pairs.

- **FR:validate.pairs** (P1): Validator MUST check every text and surface role pair in every mode
  - **FR:validate.pairs.text** (P1): Validator MUST fail a text pair under 4.5:1
  - **FR:validate.pairs.nontext** (P1): Validator MUST fail a control, icon, or chart pair under 3:1
  - **FR:validate.pairs.focus** (P1): Validator MUST fail a focus ring under 3:1 against its surface
  - **FR:validate.pairs.contrast** (P1): Validator MUST fail contrast mode text under 7:1
  - **FR:validate.pairs.exempt** (P1): Validator MUST skip disabled text, decorative borders, and chart grid
- **FR:validate.gradient** (P2): Validator MUST fail text that sits over a gradient and falls under 4.5:1 at the worst stop
- **FR:validate.parity** (P1): Validator MUST fail a theme whose modes define different names
- **FR:validate.method** (P2): Validator MUST compute ratios with the WCAG 2 relative luminance formula
- **FR:validate.report** (P1): Validator MUST name the failing pair, both values, the ratio, and the target
- **FR:validate.gate** (P1): Build MUST fail when validation fails
- **FR:validate.chart** (P3): Validator SHOULD warn when chart colors fall under a perceptual distance for color-blind simulation
  - **FR:validate.chart.default** (P3): Validator MUST default the minimum distance to 10 delta E under each simulation

### Non-functional Requirements

- **NFR:themes.switch** (P3): Mode switch MUST finish in 100ms or less
- **NFR:themes.size** (P4): A theme override MUST add under 3 KB gzipped to the output
- **NFR:themes.preset-parity** (P2): Tests MUST run the same suite against every shipped preset

## Data Model

- **FR:$theme** (P2): **`Theme`** — A set of value overrides.
  - `Id` (string) — Lowercase kebab-case; unique
  - `Name` (string) — Display name
  - `Extends` (string?) — Id of one parent theme
  - `Values` (`Value[]`) — Overrides by name
    - Validation: Every name MUST exist in the foundations
  - `Modes` (string[]) — Allowed: light, dark, contrast. Always all three.
  - Relationships: A `Theme` may extend one `Theme`. A preset is a shipped `Theme`.

## Architecture Constraints

- Decision: One base theme file customizes the whole design system. A custom theme overrides any value by name, and every entry is optional. Sections follow the design system's areas: foundations, actions, inputs, intelligence, navigation, feedback, data, layering, composition. Rejected: Nine separate theme files, because each adds setup and a theme usually changes values across areas together.
- Decision: Companies and apps layer their own preferences on top through themes, so adopters need no fork.
- Decision: Themes override by name and never add. A theme that adds a name breaks every consumer that reads roles only.
- Decision: Access thresholds are locked. A theme cannot lower them. Customization never trades away access.
- Decision: A mode is a theme dimension, not a separate theme. Each theme ships all three modes.
- Decision: Validation uses WCAG 2 ratios as the gate. APCA is useful for review but is not a legal standard.
- Decision: Mode lives in an attribute so any element can scope it.

## External Dependencies

None
