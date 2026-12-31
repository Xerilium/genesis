---
id: component-menu
title: Menu
description: "The Menu, MenuItem, and MenuSeparator components: a trigger, items, keys, and roles"
dependencies: [design-inclusion, docs-site]
---

<!-- markdownlint-disable single-title -->

# Feature: Menu

## Purpose

Give products one menu of actions with full keyboard and reader support. Ends at the menu; products supply the items.

## Scenarios

### FR:props: Menu props

Product Engineer needs typed props so that every product builds the same menu.

- **FR:props.@component** (P1): Interface: `Menu`, `MenuItem`, and `MenuSeparator` exports of `@xerilium/genesis-react`
  - **FR:props.menu** (P1): Menu MUST accept `label`, `trigger`, `glass`, `open`, `defaultOpen`, and `onOpenChange`
  - **FR:props.item** (P1): MenuItem MUST accept `onSelect`, `icon`, `shortcut`, `danger`, `disabled`, and `checked`
  - **FR:props.trigger** (P1): Menu MUST pass the trigger wiring to the `trigger` render function
- **FR:props.ref** (P2): MenuItem MUST forward a ref to the native element

### FR:access: Menu access

Every person needs a menu they can open and move through by keyboard so that no one is blocked from an action.

- **FR:access.trigger** (P1): Menu trigger MUST carry `aria-haspopup="menu"`, `aria-expanded`, and `aria-controls`
  > - @req FR:design-inclusion/keyboard
  - **FR:access.opening** (P1): Menu trigger MUST open the menu on ArrowUp and ArrowDown
- **FR:access.keys** (P1): Menu MUST move focus with ArrowUp, ArrowDown, Home, and End
- **FR:access.close** (P1): Menu MUST close on Escape, return focus to the trigger, and close on Tab
- **FR:access.outside** (P2): Menu MUST close on a press outside it
- **FR:access.roles** (P1): MenuItem MUST use role `menuitem`, or `menuitemcheckbox` with `aria-checked` when `checked` is set
  > - @req FR:design-inclusion/reader

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.@doc** (P2): Interface: Menu page under Components of the docs site
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
