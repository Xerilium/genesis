---
id: docs-site
title: Docs Site
description: The Genesis GitHub Pages site: a scrolling design-language story, reference pages, mockups, and hosted CSS
dependencies:
  - design-foundations
  - design-inclusion
  - design-themes
  - react
---

<!-- markdownlint-disable single-title -->

# Feature: Docs Site

## Purpose

Tell the Genesis design language as a story in a browser, back it with reference pages, and host its CSS at stable addresses. The site is the public home of the look and the one place products load the stylesheet from. It ends at the site; the package owns the stylesheet contents.

## Scenarios

### FR:story: Design-language story

Product Designer needs a home that walks through the design language so that the vision, the look, and the way to adopt it land in one scroll.

- **FR:story.@web** (P1): Interface: The site root `index.html`, one scrolling page of chapters
- **FR:story.hero** (P1): Home MUST open with a full-height hero that states the design language in one line
  - **FR:story.hero.links** (P1): Hero MUST link to the first chapter and to the reference pages
- **FR:story.chapters** (P1): Home MUST present these chapters in order: Vision, Color, Type, Geometry, Layering, Motion, Intelligence, Components, and Adopt
  - **FR:story.chapters.vision** (P1): Vision chapter MUST state the vision and the design principles
    > - @req FR:design-system/scope.interfaces.principles
  - **FR:story.chapters.foundations** (P1): Foundation chapters MUST each show their foundation as a live visual
    > - @req FR:design-foundations/color
    - **FR:story.chapters.foundations.change** (P1): Foundation visual MUST respond to the reader
  - **FR:story.chapters.flux** (P1): Motion chapter MUST show Flux at the Ambient and Living levels with a control to switch between them
  - **FR:story.chapters.intelligence** (P1): Intelligence chapter MUST show the None, Contextual, and Hero treatments on live components with a control to switch between them
  - **FR:story.chapters.components** (P1): Components chapter MUST show live components together in one realistic workflow
  - **FR:story.chapters.adopt** (P1): Adopt chapter MUST show the stylesheet link, the React import, and the mode switch
    - **FR:story.chapters.adopt.copy** (P1): Adopt chapter MUST put a copy button on each snippet
- **FR:story.setpiece** (P1): Each chapter MUST hold one visual set piece that fills the viewport width
  - **FR:story.setpiece.words** (P2): Each chapter MUST hold no more than 60 words of running text
- **FR:story.depth** (P1): Each chapter MUST link to the reference page that holds its detail
- **FR:story.rail** (P2): Home MUST show a chapter rail that marks the chapter in view and jumps to any chapter
  - **FR:story.rail.keyboard** (P2): Chapter rail MUST work from the keyboard alone
- **FR:story.pause** (P1): Home MUST let a person pause every animated visual from one button that sets `aria-pressed`
  > - @req FR:design-inclusion/motion.auto
- **FR:story.reveal** (P3): Chapters MUST reveal their content as they enter the viewport
  - **FR:story.reveal.motion** (P2): Home MUST show every chapter fully and still under reduced motion
    > - @req FR:design-inclusion/motion
- **FR:story.live** (P1): Home MUST render its live components from the same `gen-*` markup and hosted stylesheet that products use
  > - @req FR:react/css.markup
- **FR:story.mode** (P1): Home MUST show every chapter in both light and dark mode
- **FR:story.output** (P1): One page that reads top to bottom as the Genesis design language

### FR:pages: Site pages

Product Designer needs reference pages one click below the story so that any foundation, component, or guideline has a full home.

- **FR:pages.@web** (P1): Interface: A static site on GitHub Pages, one `index.html` per page path
- **FR:pages.groups** (P1): Site MUST group its reference pages as Foundations, Components, Resources, and Mockups
  - **FR:pages.groups.foundations** (P1): Site MUST give each foundations page its own path: `foundations/color`, `typography`, `geometry`, `layering`, `motion`, and `composition`
    > - @req FR:design-foundations/color
  - **FR:pages.groups.components** (P1): Site MUST give each component group its own path: `components/actions`, `inputs`, `navigation`, `feedback`, `data`, and `intelligence`
  - **FR:pages.groups.resources** (P2): Site MUST give each resource its own path: `resources/principles` and `resources/voice`
  - **FR:pages.groups.mockups** (P2): Site MUST host the static component mockups under `mockups/`, each with a light and a dark screenshot
  - **FR:pages.groups.home** (P2): Site MUST open on the story home, which links to every group
- **FR:pages.blurb** (P3): Each reference page MUST open with a one-sentence summary
- **FR:pages.sequence** (P3): Each reference page MUST link to the previous and next page in its group order
- **FR:pages.toc** (P3): Each reference page MUST list its own sections in an On this page list
- **FR:pages.output** (P1): HTML pages, assets, and a search index in the site folder

### FR:build: Site build

Product Engineer needs one build command so that the site folder always matches its sources.

- **FR:build.@cli** (P1): Interface: `pnpm docs:build`
- **FR:build.input** (P1): Page definitions and design-language sections in the repository
- **FR:build.generate** (P1): Build script MUST generate every page and the search index from its sources
- **FR:build.search** (P2): Build script MUST list each section of each page in the search index with its title, group, address, and text
- **FR:build.nojekyll** (P2): Site folder MUST hold a `.nojekyll` file
- **FR:build.sync** (P1): Build script MUST produce the same output from the same sources
- **FR:build.output** (P1): Site folder — pages, assets, search index, and hosted CSS

### FR:browse: Browse and search

Product Designer needs to move around and search the site so that any foundation or component takes seconds to find.

- **FR:browse.nav** (P1): Site MUST show one navigation list with every reference page, grouped, with the current page marked on every reference page
  - **FR:browse.nav.small** (P2): Site MUST collapse the navigation behind a menu button on small screens
- **FR:browse.search** (P1): Site MUST open a search dialog from a button and from the Ctrl K shortcut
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
  > - @req FR:react/fonts.network
- **FR:browse.responsive** (P2): Site MUST show every page without clipped content at widths from 320px up
  - **FR:browse.responsive.story** (P2): Home MUST keep each set piece whole and readable at 390px wide

### FR:deploy: Pages deploy

Product Engineer needs the site to deploy from the repository so that a merge publishes it.

- **FR:deploy.@workflow** (P1): Interface: GitHub Actions workflow `pages`
- **FR:deploy.trigger** (P1): Workflow MUST run on a push to the default branch that changes the site folder or the workflow
  - **FR:deploy.trigger.preview** (P1): Workflow MUST also run on a push to the branch `feat/component-mockups` until its pull request merges, so reviewers see the site before merge
  - **FR:deploy.trigger.branches** (P1): Workflow MUST NOT run on a push to any other branch
  - **FR:deploy.trigger.manual** (P2): Workflow MUST also run on manual dispatch
- **FR:deploy.publish** (P1): Workflow MUST publish the site folder as the Pages artifact
  - **FR:deploy.publish.css** (P1): Workflow MUST publish the hosted CSS folders with the site
- **FR:deploy.serial** (P2): Workflow MUST cancel a run that a newer run replaces
- **FR:deploy.permissions** (P1): Workflow MUST request only read access to contents and write access to Pages and the identity service

### FR:css: Hosted CSS

Product Engineer needs the stylesheet at stable addresses so that a product loads Genesis with one link and no package.

- **FR:css.@url** (P1): Interface: `/css/<MAJOR.MINOR>/genesis.css`, `/css/<MAJOR.MINOR>/genesis.min.css`, `/css/<MAJOR>/…`, `/css/latest/…`, and `/css/fonts/…` under the site root
- **FR:css.versions** (P1): Site MUST hold one folder `css/<MAJOR.MINOR>` for each released minor version, such as `css/0.1`
  - **FR:css.versions.files** (P1): Each version folder MUST hold `genesis.css`, `genesis.min.css`, and a source map for each
    > - @req FR:react/package.@css
  - **FR:css.versions.immutable** (P1): Site MUST NOT change a version folder after release
    > - @req FR:react/compat.immutable.hosted
- **FR:css.major** (P1): Site MUST hold one folder `css/<MAJOR>`, such as `css/0`, as a copy of the newest release in that major version
  > - @req FR:react/compat.moving.major
- **FR:css.latest** (P1): Site MUST hold `css/latest` as a copy of the newest release
  > - @req FR:react/compat.moving.latest
- **FR:css.refresh** (P1): Release MUST replace the `css/<MAJOR>` and `css/latest` folders whole
- **FR:css.fonts** (P1): Site MUST hold every font file in one shared folder `css/fonts`
  - **FR:css.fonts.url** (P1): Each stylesheet MUST point to its fonts by a relative URL that resolves to `css/fonts` from any version folder
  - **FR:css.fonts.names** (P2): Font file names MUST carry a content hash
  - **FR:css.fonts.cache** (P3): Consumers MAY cache a font file for the life of its name
- **FR:css.consume** (P1): Consumer MUST pin `css/<MAJOR.MINOR>` to get an unchanging stylesheet
  - **FR:css.consume.major** (P2): Consumer SHOULD link `css/<MAJOR>` to get fixes and additions with no breaking change
  - **FR:css.consume.latest** (P3): Consumer MUST NOT link `css/latest` where a breaking change is unacceptable
- **FR:css.contents** (P1): Hosted stylesheet MUST match the `./css` stylesheet of the same package version, with fonts by URL
  > - @req FR:react/package.@css
- **FR:css.output** (P1): Stylesheet — one link in the consumer's page

## Data Model

None

## Architecture Constraints

- Site MUST be static files with no server code
- Site MUST NOT load a third-party script or font host at runtime
- Site MUST NOT hold any reference image in its folder
  > - @req FR:react/fonts.network

## External Dependencies

- GitHub Pages and the `actions/configure-pages`, `actions/upload-pages-artifact`, and `actions/deploy-pages` actions
- `markdown-it` and `node-html-parser` (build)
