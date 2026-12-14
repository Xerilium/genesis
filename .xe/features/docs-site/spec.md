---
id: docs-site
title: Docs Site
description: The Genesis GitHub Pages site: its structure, navigation, search, and hosted CSS layout
dependencies:
  - design-foundations
  - design-inclusion
  - design-themes
  - sdk-css
---

<!-- markdownlint-disable single-title -->

# Feature: Docs Site

## Purpose

Show the Genesis design language in a browser and host its CSS at stable addresses. The site is the public reference for the look and the one place products load the stylesheet from. This feature defines the structure; the features that own a foundation, component, or resource contribute its page. Ends at the site; the CSS SDK owns the stylesheet contents.

## Scenarios

### FR:pages: Site structure

Product Designer needs a site with a stable structure so that anyone can find any foundation, component, or guidance.

- **FR:pages.@web** (P1): Interface: A static site on GitHub Pages, one `index.html` per page path
- **FR:pages.groups** (P1): Site MUST group its pages as Foundations, Components, Resources, and Mockups
  - **FR:pages.groups.mockups** (P2): Site MUST host the static component mockups under `mockups/`
  - **FR:pages.groups.home** (P2): Site MUST open on a landing page that links to every group
- **FR:pages.contribute** (P1): Site MUST show a page for each feature that links to this requirement, under the group that feature names
- **FR:pages.blurb** (P3): Each page MUST open with a one-sentence summary
- **FR:pages.sequence** (P3): Each page MUST link to the previous and next page in its group order
- **FR:pages.toc** (P3): Each page MUST list its own sections in an On this page list
- **FR:pages.output** (P1): HTML pages, assets, and a search index in the site folder

### FR:browse: Browse and search

Product Designer needs to move around and search the site so that any foundation or component takes seconds to find.

- **FR:browse.nav** (P1): Site MUST show one navigation list with every page, grouped, with the current page marked
  - **FR:browse.nav.small** (P2): Site MUST collapse the navigation behind a menu button on small screens
- **FR:browse.search** (P1): Site MUST open a search dialog from a button and from the Ctrl K shortcut
  - **FR:browse.search.index** (P2): Search index MUST list each section of each page with its title, group, address, and text
  - **FR:browse.search.results** (P1): Search dialog MUST list matches from the search index as a listbox
  - **FR:browse.search.keys** (P1): Search dialog MUST move with the arrow keys, open with Enter, and close with Escape
  - **FR:browse.search.status** (P2): Search dialog MUST announce its result state to screen readers
- **FR:browse.mode** (P1): Site MUST let a person switch between light and dark mode
  > - @req FR:design-themes/mode.choose
  - **FR:browse.mode.remember** (P2): Site MUST remember the chosen mode
    > - @req FR:design-themes/mode.choose.remember
  - **FR:browse.mode.default** (P2): Site MUST start in the mode the person's system prefers when no choice exists
  - **FR:browse.mode.flash** (P1): Site MUST set the mode before first paint
    > - @req FR:design-themes/mode.switch.flash
- **FR:browse.access** (P1): Site MUST meet the access rules for people and agents
  > - @req FR:design-inclusion/wcag
  - **FR:browse.access.skip** (P1): Each page MUST start with a skip link to the main content
  - **FR:browse.access.keyboard** (P1): Site MUST work from the keyboard alone
    > - @req FR:design-inclusion/keyboard
  - **FR:browse.access.motion** (P2): Site MUST stop its animated visuals under reduced motion
    > - @req FR:design-inclusion/motion
- **FR:browse.fonts** (P2): Site MUST load fonts from its own hosted folder and no third-party host
  > - @req FR:sdk-css/fonts.network
- **FR:browse.responsive** (P2): Site MUST show every page without clipped content at widths from 320px up

### FR:css: Hosted CSS

Product Engineer needs the stylesheet at stable addresses so that a product loads Genesis with one link and no package.

- **FR:css.@css** (P1): Interface: hosted stylesheets under the site root
  - **FR:css.@css.version** (P1): Interface: `/css/{version}/genesis.css` and `/css/{version}/genesis.min.css`, for each released minor version, such as `css/0.1`
  - **FR:css.@css.major** (P1): Interface: `/css/{major}/genesis.css` and `/css/{major}/genesis.min.css`, such as `css/0`
  - **FR:css.@css.latest** (P1): Interface: `/css/latest/genesis.css` and `/css/latest/genesis.min.css`
  - **FR:css.@font** (P1): Interface: `/css/fonts/{file}`, the one shared folder of font files
- **FR:css.versions** (P1): Site MUST hold one folder `css/{version}` for each released minor version
  - **FR:css.versions.files** (P1): Each version folder MUST hold `genesis.css`, `genesis.min.css`, and a source map for each
    > - @req FR:sdk-css/package.@css
  - **FR:css.versions.immutable** (P1): Site MUST NOT change a version folder after release
- **FR:css.major** (P1): Site MUST hold `css/{major}` as a copy of the newest release in that major version
- **FR:css.latest** (P1): Site MUST hold `css/latest` as a copy of the newest release
- **FR:css.fonts** (P1): Site MUST hold every font file in `css/fonts`
  - **FR:css.fonts.url** (P1): Each stylesheet MUST point to its fonts by a relative URL that resolves to `css/fonts` from any version folder
  - **FR:css.fonts.names** (P2): Font file names MUST carry a content hash
- **FR:css.contents** (P1): Hosted stylesheet MUST match the `./css` stylesheet of the same package version, with fonts by URL
  > - @req FR:sdk-css/package.@css

## Data Model

None

## Architecture Constraints

- Site MUST be static files with no server code
- Site MUST NOT load a third-party script or font host at runtime
  > - @req FR:sdk-css/fonts.network

## External Dependencies

- **GitHub Pages** — hosts the static site
- **`markdown-it`** — renders Markdown at build time
- **`node-html-parser`** — reads mockup HTML at build time
