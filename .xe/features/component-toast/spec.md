---
id: component-toast
title: Toast
description: "The Toast component: status, title, actions, auto-dismiss, and live-region roles"
dependencies: [design-inclusion, docs-playground, docs-site]
---

<!-- markdownlint-disable single-title -->

# Feature: Toast

## Purpose

Give products one transient message. Ends at the message; products decide when to show it.

## Scenarios

### FR:props: Toast props

Product Engineer needs typed props so that every product shows the same message.

- **FR:props.@component** (P1): Interface: `Toast` export of `@xerilium/genesis-react`
- **FR:props.set** (P1): Toast MUST accept `status` as `neutral` (default), `success`, `info`, `warning`, or `danger`, plus `title`, `actions`, `onDismiss`, `duration`, and `dismissLabel`

### FR:access: Toast access

Every person needs a toast that is announced and does not vanish too soon so that no one misses it.

- **FR:access.role** (P1): Toast MUST use role `alert` for `danger` and role `status` for every other status
  > - @req FR:design-inclusion/reader
  - **FR:access.pause** (P2): Toast MUST pause auto-dismiss while hovered or focused

### FR:playground: Toast playground

Product Designer needs to try each toast option so that the right variant is clear before any code is written.

- **FR:playground.@playground** (P2): Interface: `toast` playground offering kind and action
  > - @req FR:docs-playground/play.@attr

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.@doc** (P2): Interface: Toast page under Components of the docs site
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
