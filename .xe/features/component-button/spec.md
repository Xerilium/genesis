---
id: component-button
title: Button
description: The Button component: importance, intent, intelligence, size, presentation, busy and disabled states
dependencies:
  - design-inclusion
  - design-interaction
  - docs-playground
  - sdk-react
---

<!-- markdownlint-disable single-title -->

# Feature: Button

## Purpose

Give products one action control with every importance, intent, and size. Ends at the control; products place it.

## Scenarios

### FR:props: Button props

Product Engineer needs typed props so that every product builds the same action without writing CSS.

- **FR:props.@component** (P1): Interface: `Button` export of `@xerilium/genesis-react`
  - **FR:props.importance** (P1): Button MUST accept `importance` as `primary`, `secondary` (default), or `tertiary`
  - **FR:props.intent** (P1): Button MUST accept `intent` as `default` or `danger`
  - **FR:props.intelligence** (P1): Button MUST accept `intelligence` as `none` (default), `contextual`, or `hero`
    > - @req FR:design-foundations/gradient
  - **FR:props.size** (P1): Button MUST accept `size` as `small` (32px), `medium` (40px, default), `large` (48px), or `hero` (56px)
  - **FR:props.presentation** (P1): Button MUST accept `presentation` as `default` or `icon`
  - **FR:props.slots** (P2): Button MUST accept `icon` and `iconEnd` content beside the label
  - **FR:props.busy** (P1): Button MUST accept `busy` and `disabled` as booleans
- **FR:props.ref** (P2): Button MUST forward a ref to the native element

### FR:access: Button access

Every person needs a button they can reach and name so that no one is blocked from an action.

- **FR:access.focus** (P1): Button MUST show a 2px solid neutral focus ring at a 2px offset on `:focus-visible`
  > - @req FR:design-inclusion/keyboard
- **FR:access.inert** (P1): Button MUST stay focusable and set `aria-disabled` when disabled
  - **FR:access.inert.busy** (P1): Button MUST set `aria-busy` and ignore activation when busy
- **FR:access.name** (P1): Button MUST require `aria-label` when it uses the icon presentation
  > - @req FR:design-inclusion/reader

### FR:playground: Button playground

Product Designer needs to try each Button option so that the right variant is clear before any code is written.

- **FR:playground.@playground** (P1): Interface: `button` playground offering importance, intent, intelligence, size, presentation, and state
  > - @req FR:docs-playground/play.@attr
  - **FR:playground.names** (P2): Playground MUST use the same option names as the props

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.docs** (P2): Docs site MUST show a Button page under Components
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
