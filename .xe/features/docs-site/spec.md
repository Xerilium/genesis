---
id: docs-site
title: Docs Site
description: "The Genesis GitHub Pages site: a design-language story, page structure, navigation, search, and hosted CSS"
dependencies:
  - design-foundations
  - design-inclusion
  - design-system
  - design-themes
  - sdk-css
---

<!-- markdownlint-disable single-title -->

# Feature: Docs Site

## Purpose

Tell the Genesis design language as a story in a browser and host its CSS at stable addresses. The site is the public home of the look and the one place products load the stylesheet from. This feature defines the story and the structure; the features that own a foundation, component, or resource contribute its page. Ends at the site; the CSS SDK owns the stylesheet contents.

## Scenarios

### FR:story: Design-language story

Product Designer needs to read the design language as one story so that the vision, the look, and the way to adopt it land in one visit.

- **FR:story.@web** (P1): Interface: The site root `index.html`, one scrolling page of chapters
- **FR:story.hero** (P1): Home MUST open with a hero that states the design language in one line
  - **FR:story.hero.links** (P1): Hero MUST link to the first chapter and to a reference page
- **FR:story.chapters** (P1): Home MUST present these chapters in order: Vision, Color, Type, Geometry, Layering, Motion, Intelligence, Components, and Adopt
  - **FR:story.chapters.vision** (P1): Vision chapter MUST state the vision and the design principles
    > - @req FR:design-system/scope.interfaces.principles
  - **FR:story.chapters.foundations** (P1): Color, Type, Geometry, and Layering chapters MUST each show their foundation as a live visual
    > - @req FR:design-foundations/color
    - **FR:story.chapters.foundations.color** (P1): Color chapter MUST copy an accent value when a person presses its pillar
    - **FR:story.chapters.foundations.type** (P1): Type chapter MUST change the sample weight with a range control
    - **FR:story.chapters.foundations.geometry** (P1): Geometry chapter MUST show the 4px grid when a person turns on its switch
    - **FR:story.chapters.foundations.layering** (P1): Layering chapter MUST switch its overlay between glass and solid
  - **FR:story.chapters.flux** (P1): Motion chapter MUST show Flux at the Ambient and Living levels with a control to switch between them
  - **FR:story.chapters.intelligence** (P1): Intelligence chapter MUST show the None, Contextual, and Hero treatments on live components with a control to switch between them
  - **FR:story.chapters.components** (P1): Components chapter MUST show live components together in one realistic workflow
    - **FR:story.chapters.components.select** (P2): Components chapter MUST show the details of a request when a person selects it
    - **FR:story.chapters.components.decide** (P2): Components chapter MUST show a result message when a person approves or returns a request
  - **FR:story.chapters.adopt** (P1): Adopt chapter MUST show the stylesheet link, the React import, and the mode switch
    - **FR:story.chapters.adopt.copy** (P1): Adopt chapter MUST put a copy button on each snippet
- **FR:story.setpiece** (P1): Each chapter MUST hold one set piece
  - **FR:story.setpiece.words** (P2): Each chapter MUST hold no more than 60 words in its heading and lede
- **FR:story.depth** (P1): Each chapter MUST end with a link to the page that holds its detail
- **FR:story.rail** (P2): Home MUST show a chapter rail with one link to each chapter
  - **FR:story.rail.mark** (P2): Chapter rail MUST mark the chapter in view with `aria-current`
  - **FR:story.rail.keyboard** (P2): Chapter rail MUST work from the keyboard alone
    > - @req FR:design-inclusion/keyboard
- **FR:story.pause** (P1): Home MUST pause every animated visual from one button that sets `aria-pressed`
  > - @req FR:design-inclusion/motion.auto
- **FR:story.reveal** (P3): Chapters MUST reveal their content as they enter the viewport
  - **FR:story.reveal.motion** (P2): Home MUST show every chapter fully and still under reduced motion
    > - @req FR:design-inclusion/motion
- **FR:story.live** (P1): Home MUST render its live components from the same `gen-*` markup and hosted stylesheet that products use
  > - @req FR:sdk-css/css.markup
- **FR:story.mode** (P1): Home MUST show every chapter without an accessibility violation in light and dark mode
  > - @req FR:design-inclusion/wcag
- **FR:story.output** (P1): One page with nine chapters, a chapter rail, and a pause button

### FR:pages: Site structure

Product Designer needs to find any foundation, component, or guideline in one stable site structure so that every page has one home.

- **FR:pages.@web** (P1): Interface: A static site on GitHub Pages, one `index.html` per page path
- **FR:pages.groups** (P1): Site MUST group its pages as Foundations, Components, Resources, and Mockups
  - **FR:pages.groups.mockups** (P2): Site MUST host the static component mockups under `mockups/`
  - **FR:pages.groups.home** (P2): Site MUST open on the story home, which links to every group
- **FR:pages.contribute** (P1): Site MUST show a page for each feature that links to this requirement, under the group that feature names
- **FR:pages.blurb** (P3): Each reference page MUST open with a summary of at most 25 words
- **FR:pages.sequence** (P3): Each reference page MUST link to the previous and next page in its group order
- **FR:pages.toc** (P3): Each foundations and component page MUST list its own sections in an On this page list
- **FR:pages.output** (P1): HTML pages, assets, and a search index in the site folder

### FR:browse: Browse and search

Product Designer needs to move around and search the site so that any foundation or component takes seconds to find.

- **FR:browse.nav** (P1): Site MUST show one navigation list with every reference page, grouped, with the current page marked on every reference page
  - **FR:browse.nav.small** (P2): Site MUST collapse the navigation behind a menu button on small screens
- **FR:browse.search** (P1): Site MUST open a search dialog from a button and from the Ctrl K shortcut
  - **FR:browse.search.index** (P2): Search index MUST list each section of each page with its title, group, address, and text
  - **FR:browse.search.results** (P1): Search dialog MUST list matches from the search index as a listbox
  - **FR:browse.search.keys** (P1): Search dialog MUST move with the arrow keys, open with Enter, and close with Escape
  - **FR:browse.search.status** (P2): Search dialog MUST announce its result state to screen readers
- **FR:browse.mode** (P1): Site MUST let a person switch between light and dark mode on every page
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
  - **FR:browse.responsive.story** (P2): Home MUST keep each set piece whole and readable at 390px wide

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
