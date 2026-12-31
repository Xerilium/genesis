---
id: sdk-css
title: CSS SDK
description: The gen-* CSS, --gen-* values, modes, fonts, and stable surfaces, shipped in @xerilium/genesis-react
dependencies:
  [design-foundations, design-inclusion, design-system, design-themes]
---

<!-- markdownlint-disable single-title -->

# Feature: CSS SDK

## Purpose

Give any stack the Genesis look as framework-neutral CSS: the `--gen-*` values, the modes, and the fonts. Ends at the stylesheet; components and products compose it.

## Scenarios

### FR:package: Install the stylesheet

Product Engineer needs one stylesheet so that a product in any stack shows the Genesis look.

- **FR:package.@css** (P1): Interface: CSS export `./css` of `@xerilium/genesis-react`, the full stylesheet with font files beside it
- **FR:package.@file** (P2): Interface: `genesis.standalone.css`, one stylesheet with the fonts embedded
- **FR:package.sideeffects** (P3): Package MUST mark only its CSS files as having side effects
- **FR:package.notices** (P2): Package MUST ship the license and the third-party notices for icons and fonts
- **FR:package.output** (P1): Styled markup and the `--gen-*` values in the product

### FR:css: Style the markup

Product Engineer needs to style `gen-*` markup with no framework so that any stack gets the same look.

- **FR:css.markup** (P1): Stylesheet MUST style the documented `gen-*` markup with no JavaScript
- **FR:css.prefix** (P1): Stylesheet MUST prefix every class with `gen-`, except the `is-*` state classes, and every custom property with `--gen-`
  > - @req FR:design-system/values.@css
- **FR:css.states** (P3): Stylesheet MUST render a state for reference through the classes `is-hover`, `is-active`, `is-focus`, `is-selected`, and `is-disabled`
- **FR:css.focusable** (P1): Stylesheet MUST show the focus ring on any element with `gen-focusable` on `:focus-visible` only
- **FR:css.roles** (P1): Component rules MUST read role values only
  > - @req FR:design-system/contract.roles
- **FR:css.unframed** (P2): Stylesheet MUST NOT depend on a UI framework or read the docs site at runtime
- **FR:css.output** (P1): Stylesheet (file) — `genesis.standalone.css`, one file with no network requests for fonts

### FR:modes: Modes

Product Engineer needs light and dark modes so that every person reads the product in their setting.

- **FR:modes.@attr** (P1): Interface: `data-gen-mode` attribute on any element
  > - @req FR:design-system/contract.mode
- **FR:modes.scope** (P1): Stylesheet MUST apply a mode to the element that carries the attribute and its descendants
  > - @req FR:design-themes/mode.scope
- **FR:modes.switch** (P1): Stylesheet MUST switch every role value with the attribute and no reload
  > - @req FR:design-themes/mode.switch
- **FR:modes.base** (P2): Stylesheet MUST set canvas, text color, font, and size on any element with the attribute
- **FR:modes.contrast** (P3): Stylesheet SHOULD define a `contrast` mode with the values the themes feature sets
  > - @req FR:design-themes/mode.contrast
- **FR:modes.auto** (P3): Stylesheet SHOULD resolve `auto` in the order the themes feature sets
  > - @req FR:design-themes/mode.auto

### FR:fonts: Fonts

Product Engineer needs the fonts to ship with the styles so that text renders the same with no network call.

- **FR:fonts.family** (P1): Stylesheet MUST ship Geist Sans for text and Geist Mono for data
  > - @req FR:design-foundations/type
- **FR:fonts.variable** (P2): Stylesheet MUST ship both families as variable fonts
- **FR:fonts.split** (P2): `./css` MUST load font files from a `fonts` folder beside the stylesheet by relative URL
- **FR:fonts.embed** (P2): `genesis.standalone.css` MUST embed the font files as data
- **FR:fonts.network** (P1): Stylesheet MUST NOT request fonts from a third-party host

### FR:access: Stylesheet access

Product Engineer needs styles that adapt to each person's setting so that no one is blocked by the look.

- **FR:access.motion** (P1): Stylesheet MUST remove nonessential movement under reduced motion and keep static states
  > - @req FR:design-inclusion/motion
- **FR:access.touch** (P1): Stylesheet MUST grow compact controls to a 44px target under a coarse pointer
  > - @req FR:design-inclusion/wcag
- **FR:access.forced** (P1): Stylesheet MUST swap gradient edges for system colors under forced colors
  > - @req FR:design-inclusion/forced

### FR:stable: Stable surfaces

Product Engineer needs to know which surfaces stay stable so that an upgrade never breaks a product silently.

- **FR:stable.surface** (P1): Package MUST keep exactly three surfaces stable: `--gen-*` values, `gen-*` classes, and component props
  - **FR:stable.values** (P1): Package MUST keep each `--gen-*` name and its role, not its literal value
    > - @req FR:design-system/values.pin
  - **FR:stable.classes** (P1): Package MUST keep every `gen-*` class that the documented markup uses
- **FR:stable.deprecate** (P2): Package MUST keep a deprecated stable surface, with its replacement named, for one major version
  > - @req FR:design-system/values.deprecate
- **FR:stable.docs** (P2): Package README MUST list the stable surfaces
  - **FR:stable.docs.internal** (P2): Package README MUST name source layout, CSS rule order, build output paths, and undocumented DOM structure as internal

## Data Model

None

## Architecture Constraints

None

## External Dependencies

- `@fontsource-variable/geist` and `@fontsource-variable/geist-mono` (fonts)
- `esbuild` (build)
