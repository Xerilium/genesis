---
id: sdk-react
title: React SDK
description: Typed React components in the @xerilium/genesis-react package, styled by the CSS SDK
dependencies: [design-content, design-foundations, sdk-css]
---

<!-- markdownlint-disable single-title -->

# Feature: React SDK

## Purpose

Give React products the Genesis components as one installable package, styled by the CSS SDK. Ends at the package; products compose their own screens.

## Scenarios

### FR:package: Install and import

Product Engineer needs to import typed components so that a product shows the Genesis look in React.

- **FR:package.@npm** (P1): Interface: npm package `@xerilium/genesis-react`, published with public access
- **FR:package.@esm** (P1): Interface: ES module export `.` with the components and their prop types
- **FR:package.peers** (P1): Package MUST accept React 18.2 and later and React 19 as peer dependencies
- **FR:package.types** (P1): Package MUST ship type declarations for every component and prop
- **FR:package.styles** (P1): Package MUST export the CSS SDK stylesheet as `@xerilium/genesis-react/css`
  > - @req FR:sdk-css/package.@css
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

- Components MUST NOT define a style; the CSS SDK owns every rule
- Package MUST NOT read the docs site or any other product at runtime

## External Dependencies

- `react` and `react-dom` (peer)
- `tsup` (build)
