---
id: component-field
title: Input and Text Field
description: The Input and TextField components: state, mono data text, label and help
dependencies:
  - design-inclusion
  - docs-playground
  - sdk-react
---

<!-- markdownlint-disable single-title -->

# Feature: Input and Text Field

## Purpose

Give products one text input and one labeled field. Ends at the control; products own validation rules.

## Scenarios

### FR:props: Field props

Product Engineer needs typed props so that every product builds the same field.

- **FR:props.@component** (P1): Interface: `Input` and `TextField` exports of `@xerilium/genesis-react`
  - **FR:props.state** (P1): Input MUST accept `state` as `default`, `warning`, or `error`
  - **FR:props.mono** (P2): Input MUST accept `mono` to show data text in the mono font
  - **FR:props.intelligence** (P2): Input MUST accept `intelligence` as `none` or `contextual`
  - **FR:props.label** (P1): TextField MUST accept `label` and `help` in addition
- **FR:props.ref** (P2): Input and TextField MUST forward a ref to the native element

### FR:access: Field access

Every person needs a field they can name and understand so that no one is blocked from entering data.

- **FR:access.label** (P1): TextField MUST link the label, and the help text through `aria-describedby`
  > - @req FR:design-inclusion/reader
- **FR:access.error** (P1): Input MUST set `aria-invalid` when `state` is `error`

### FR:playground: Field playground

Product Designer needs to try each field option so that the right variant is clear before any code is written.

- **FR:playground.@playground** (P2): Interface: `input` playground offering state, validation, intelligence, and format
  > - @req FR:docs-playground/play.@attr

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.docs** (P2): Docs site MUST show a Input and Text Field page under Components
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
