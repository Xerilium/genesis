---
id: sdk-react
title: React SDK
description: The @xerilium/genesis-react package: typed React components over the CSS SDK
dependencies:
  - component-button
  - component-field
  - component-icon
  - component-list
  - component-menu
  - component-pill
  - component-split-button
  - component-toast
  - sdk-css
---

<!-- markdownlint-disable single-title -->

# Feature: React SDK

## Purpose

Give React products the Genesis components as one installable package. It builds on the CSS SDK, which owns the stylesheet. Each component feature owns its props and behavior; this feature owns what they share. Ends at the package; products compose their own screens.

## Scenarios

### FR:package: Install and import

Product Engineer needs to import typed components so that a product shows the Genesis look in React.

- **FR:package.@esm** (P1): Interface: ES module export `.` with the components and their prop types
  > - @req FR:sdk-css/package.@css
- **FR:package.peers** (P1): Package MUST accept React 18.2 and later and React 19 as peer dependencies
- **FR:package.types** (P1): Package MUST ship type declarations for every component and prop
- **FR:package.depends** (P1): Package MUST depend on the CSS SDK and re-export its `./css` stylesheet as `@xerilium/genesis-react/css`
  > - @req FR:sdk-css/package.@css
- **FR:package.sideeffects** (P3): Package MUST mark only its CSS files as having side effects
  > - @req FR:sdk-css/package.sideeffects
- **FR:package.notices** (P2): Package MUST ship the license and the third-party notices for icons and fonts
  > - @req FR:sdk-css/package.notices
- **FR:package.output** (P1): Typed components and the `--gen-*` values in the product

### FR:shared: Shared component rules

Product Engineer needs every component to follow the same rules so that components compose without surprises.

- **FR:shared.classes** (P1): Each component MUST render the `gen-*` classes that its props select
  > - @req FR:design-foundations/shape
- **FR:shared.passthrough** (P2): Each component MUST pass through the native attributes of its root element
- **FR:shared.strings** (P3): Each component MUST take its built-in strings as props with an English default
  > - @req FR:design-content/translate

## Data Model

None

## Architecture Constraints

- Package MUST NOT define a style; the CSS SDK owns every rule
- Package MUST NOT read the docs site or any other product at runtime

## External Dependencies

- `react` and `react-dom` (peer)
- `tsup` (build)
