---
id: component-flag
title: Flag
description: "The Flag component: status, size, emphasis, and icon"
dependencies: [design-inclusion, docs-playground, docs-site, sdk-react]
---

<!-- markdownlint-disable single-title -->

# Feature: Flag

## Purpose

Give products one marker for a status or for intelligence provenance. Ends at the marker; products choose what to flag.

## Scenarios

### FR:props: Flag props

Product Engineer needs typed props so that every product marks a status the same way.

- **FR:props.@component** (P2): Interface: `Flag` export of `@xerilium/genesis-react`
  - **FR:props.status** (P2): Flag MUST accept `status` as `neutral` (default), `success`, `info`, `warning`, `danger`, or `intelligence`
  - **FR:props.size** (P2): Flag MUST accept `size` as `default` or `compact`
  - **FR:props.emphasis** (P2): Flag MUST accept `emphasis` as `default` or `quiet`
    - **FR:props.emphasis.edge** (P3): Flag MUST keep the intelligence edge when `status` is `intelligence` and `emphasis` is `quiet`
  - **FR:props.icon** (P3): Flag MUST accept `icon` as a custom icon for its status
- **FR:props.passthrough** (P2): Flag MUST pass through the native attributes of its root element
  > - @req FR:sdk-react/shared.passthrough

### FR:access: Flag access

Every person needs a flag that names its status so that no one has to read meaning from color alone.

- **FR:access.label** (P2): Flag MUST show an icon and a text label for every status
  > - @req FR:design-inclusion/wcag.color
- **FR:access.static** (P2): Flag MUST render an element that takes no focus and has no action

### FR:playground: Flag playground

Product Designer needs to try each Flag option so that the right variant is clear before any code is written.

- **FR:playground.@playground** (P2): Interface: `flag` playground offering status, size, and emphasis
  > - @req FR:docs-playground/play.@attr
  - **FR:playground.names** (P2): Playground MUST use the same option names as the props

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.@doc** (P2): Interface: Flag page under Components of the docs site
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
