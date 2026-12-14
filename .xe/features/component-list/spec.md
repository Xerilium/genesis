---
id: component-list
title: List
description: "The List and ListRow components: rows with state, selection, and link or button behavior"
dependencies: [design-inclusion, docs-playground, docs-site]
---

<!-- markdownlint-disable single-title -->

# Feature: List

## Purpose

Give products one list of rows. Ends at the rows; products supply the data.

## Scenarios

### FR:props: List props

Product Engineer needs typed props so that every product builds the same list.

- **FR:props.@component** (P2): Interface: `List` and `ListRow` exports of `@xerilium/genesis-react`
- **FR:props.set** (P2): List and ListRow MUST accept `title`, `href`, `onClick`, `meta`, `trailing`, `selected`, `disabled`, `intelligence`, `state`, `selectedLabel`, `loadingLabel`, and `leading`
  - **FR:props.state** (P2): ListRow MUST accept `state` as `default`, `loading`, or `error`
  - **FR:props.element** (P2): ListRow MUST render a link when `href` is set and a button when only `onClick` is set

### FR:access: List access

Every person needs rows whose state they can hear so that no one misses a selection or a load.

- **FR:access.row** (P2): ListRow MUST announce a selected row and a loading row to screen readers
  > - @req FR:design-inclusion/reader

### FR:playground: List playground

Product Designer needs to try each row option so that the right variant is clear before any code is written.

- **FR:playground.@playground** (P2): Interface: `list-row` playground offering state, intelligence, and selection
  > - @req FR:docs-playground/play.@attr

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.@doc** (P2): Interface: List page under Components of the docs site
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
