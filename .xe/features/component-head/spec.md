---
id: component-head
title: Head
description: "The Head component: page and section heads with breadcrumb, actions, state, and intelligence"
dependencies: [design-inclusion, docs-playground, docs-site, sdk-react]
---

<!-- markdownlint-disable single-title -->

# Feature: Head

## Purpose

Give products one head for a page or a section, with its trail, actions, and context. Ends at the head; products supply the content.

## Scenarios

### FR:props: Head props

Product Engineer needs typed props so that every product opens a page or section the same way.

- **FR:props.@component** (P2): Interface: `Head` export of `@xerilium/genesis-react`
  - **FR:props.set** (P2): Head MUST accept `title`, `level`, `variant`, `breadcrumb`, `actions`, `description`, `meta`, `intelligence`, `state`, `error`, `loadingLabel`, and `breadcrumbLabel`
  - **FR:props.variant** (P2): Head MUST accept `variant` as `page` (default) or `section`
  - **FR:props.intelligence** (P2): Head MUST accept `intelligence` as `none` (default) or `contextual`
  - **FR:props.state** (P2): Head MUST accept `state` as `default`, `loading`, or `error`
  - **FR:props.level** (P2): Head MUST render its title as a heading at `level`
    - **FR:props.level.default** (P2): Head MUST use level 1 for a page head and level 2 for a section head when `level` is unset
  - **FR:props.breadcrumb** (P2): Head MUST render `breadcrumb` as links with the last item as the current page
- **FR:props.passthrough** (P2): Head MUST pass through the native attributes of its root element
  > - @req FR:sdk-react/shared.passthrough

### FR:access: Head access

Every person needs a head that names its trail and its state so that no one loses their place or misses an error.

- **FR:access.breadcrumb** (P2): Head MUST name its breadcrumb navigation
  > - @req FR:design-inclusion/reader
- **FR:access.current** (P2): Head MUST mark the current page in its breadcrumb with `aria-current="page"`
- **FR:access.busy** (P2): Head MUST set `aria-busy` while loading
  - **FR:access.busy.label** (P2): Head MUST keep a heading that reads `loadingLabel` while loading
- **FR:access.error** (P2): Head MUST announce an error with role `alert`

### FR:playground: Head playground

Product Designer needs to try each Head option so that the right variant is clear before any code is written.

- **FR:playground.@playground** (P2): Interface: `head` playground offering variant, intelligence, and state
  > - @req FR:docs-playground/play.@attr
  - **FR:playground.names** (P2): Playground MUST use the same option names as the props

### FR:page: Docs page

Product Designer needs a page for the component so that anyone can see and learn it.

- **FR:page.@doc** (P2): Interface: Head page under Components of the docs site
  > - @req FR:docs-site/pages.contribute

## Data Model

None

## Architecture Constraints

None

## External Dependencies

None
