---
id: component-icon
title: Icon
description: "The Icon component: SVG path data at fixed sizes"
dependencies: [design-inclusion, docs-site]
---

<!-- markdownlint-disable single-title -->

# Feature: Icon

## Purpose

Give products one way to draw an icon from path data. Ends at the glyph; products pick the icon.

## Scenarios

### FR:props: Icon props

Product Engineer needs typed props so that every product draws icons the same way.

- **FR:props.@component** (P2): Interface: `Icon` export of `@xerilium/genesis-react`
- **FR:props.set** (P2): Icon MUST accept `path` as SVG path data and `size` as 16, 20, or 24

### FR:access: Icon access

Every person needs icons that do not add noise for readers so that decorative glyphs stay silent.

- **FR:access.decorative** (P1): Icon MUST hide itself from assistive technology unless it has an `aria-label`
  > - @req FR:design-inclusion/reader

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.@doc** (P2): Interface: Icon page under Components of the docs site
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
