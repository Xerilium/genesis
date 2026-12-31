---
id: component-pill
title: Filter Pill
description: "The FilterPill component: toggle and applied forms"
dependencies: [design-inclusion, docs-site]
---

<!-- markdownlint-disable single-title -->

# Feature: Filter Pill

## Purpose

Give products one control for a filter, as a toggle or as an applied value. Ends at the control; products own the filters.

## Scenarios

### FR:props: Pill props

Product Engineer needs typed props so that every product builds the same filter.

- **FR:props.@component** (P2): Interface: `FilterPill` export of `@xerilium/genesis-react`
- **FR:props.set** (P2): FilterPill MUST accept toggle props `pressed`, `count`, and `disabled`, or applied props `field`, `onRemove`, `onEdit`, `editLabel`, and `removeLabel`

### FR:access: Pill access

Every person needs a pill they can name and operate so that no one is blocked from filtering.

- **FR:access.pressed** (P2): FilterPill MUST set `aria-pressed` on a toggle pill
  > - @req FR:design-inclusion/reader
  - **FR:access.names** (P2): Applied FilterPill MUST name its edit and remove buttons with the field

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.@doc** (P2): Interface: Filter Pill page under Components of the docs site
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
