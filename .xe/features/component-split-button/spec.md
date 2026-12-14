---
id: component-split-button
title: Split Button
description: "The SplitButton component: a primary action with a menu of related actions"
dependencies: [component-button, component-menu, docs-site]
---

<!-- markdownlint-disable single-title -->

# Feature: Split Button

## Purpose

Pair a primary action with a menu of related actions. Ends at the control; products supply the actions.

## Scenarios

### FR:props: Split button props

Product Engineer needs typed props so that a primary action and its alternatives share one control.

- **FR:props.@component** (P2): Interface: `SplitButton` export of `@xerilium/genesis-react`
- **FR:props.set** (P2): SplitButton MUST accept `importance`, `size`, `onClick`, `menu`, `menuLabel`, `disabled`, `open`, `defaultOpen`, and `onOpenChange`
  > - @req FR:component-button/props.importance
  > - @req FR:component-menu/props.menu

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.@doc** (P2): Interface: Split Button page under Components of the docs site
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
