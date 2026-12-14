---
id: docs-story
title: Docs Story
description: The scrolling home page that tells the Genesis design language as nine chapters with live components
dependencies: [design-inclusion, docs-playground, docs-site, sdk-css]
---

<!-- markdownlint-disable single-title -->

# Feature: Docs Story

## Purpose

Tell the design language as one story on the site home, with live components in place of screenshots. Ends at the home page; the site owns the reference pages, and the playground owns the component demos.

## Scenarios

### FR:story: Design-language story

Product Designer needs to read the design language as one story so that the vision, the look, and the way to adopt it land in one visit.

- **FR:story.@doc** (P1): Interface: The site root `index.html`, one scrolling page of chapters
  > - @req FR:docs-site/pages.groups.home
- **FR:story.hero** (P1): Docs build MUST open the home page with a hero that states the design language in one line
  - **FR:story.hero.links** (P1): Docs build MUST link the hero to the first chapter and to a reference page
- **FR:story.chapters** (P1): Docs build MUST render these chapters in order: Vision, Color, Type, Geometry, Layering, Motion, Intelligence, Components, and Adopt
  - **FR:story.chapters.vision** (P1): Docs build MUST state the vision and the design principles in the Vision chapter
  - **FR:story.chapters.foundations** (P1): Docs build MUST show the Color, Type, Geometry, and Layering chapters each as a live visual
    - **FR:story.chapters.foundations.color** (P1): Story script MUST copy an accent value when a person presses a pillar in the Color chapter
    - **FR:story.chapters.foundations.type** (P1): Story script MUST change the sample weight in the Type chapter from a range control
    - **FR:story.chapters.foundations.geometry** (P1): Story script MUST show the 4px grid in the Geometry chapter when a person turns on its switch
    - **FR:story.chapters.foundations.layering** (P1): Story script MUST switch the overlay in the Layering chapter between glass and solid
  - **FR:story.chapters.flux** (P1): Story script MUST switch Flux in the Motion chapter between the Ambient and Living levels
  - **FR:story.chapters.intelligence** (P1): Story script MUST switch the live components in the Intelligence chapter between the resting and working states
  - **FR:story.chapters.components** (P1): Docs build MUST show live components together in one request workflow in the Components chapter
    - **FR:story.chapters.components.select** (P2): Story script MUST show the details of a request when a person selects it
    - **FR:story.chapters.components.decide** (P2): Story script MUST show a result message when a person approves or returns a request
  - **FR:story.chapters.adopt** (P1): Docs build MUST show the stylesheet link, the React import, and the mode switch in the Adopt chapter
    - **FR:story.chapters.adopt.copy** (P1): Story script MUST copy a snippet to the clipboard from a button on each snippet
- **FR:story.setpiece** (P1): Docs build MUST give each chapter one set piece
  - **FR:story.setpiece.words** (P2): Docs build MUST hold the heading and lede of each chapter to 60 words or fewer
- **FR:story.depth** (P1): Docs build MUST end each chapter with a link to the page that holds its detail
- **FR:story.rail** (P2): Docs build MUST show a chapter rail with one link to each chapter
  - **FR:story.rail.mark** (P2): Story script MUST mark the chapter in view in the rail with `aria-current`
  - **FR:story.rail.keyboard** (P2): Docs build MUST render the rail links as focusable links
    > - @req FR:design-inclusion/keyboard
- **FR:story.pause** (P1): Story script MUST pause every animated visual from one button that sets `aria-pressed`
- **FR:story.reveal** (P3): Story script MUST reveal the content of each chapter as it enters the viewport
  - **FR:story.reveal.motion** (P2): Story script MUST show every chapter fully and still under reduced motion
    > - @req FR:docs-site/browse.access.motion
- **FR:story.live** (P1): Docs build MUST render live components from the same `gen-*` markup and hosted stylesheet that products use
  > - @req FR:sdk-css/css.markup
- **FR:story.mode** (P1): Story styles MUST show every chapter without an accessibility violation in light and dark mode
  > - @req FR:docs-site/browse.access
- **FR:story.responsive** (P2): Story styles MUST keep every set piece inside the page width from 390px up
  > - @req FR:docs-site/browse.responsive
- **FR:story.output** (P1): One page with nine chapters, a chapter rail, and a pause button

### FR:embed: Live embeds

Product Designer needs live components inside the story so that each idea shows on the real thing without leaving the page.

- **FR:embed.@attr** (P1): Interface: `data-embed="<name>"` on a story element, with the markup rendered into it
  > - @req FR:docs-playground/play.@attr
- **FR:embed.render** (P1): Embed module MUST render the same `gen-*` markup as the playground of the same component
  > - @req FR:docs-playground/play.render
- **FR:embed.first** (P2): Docs build MUST render the first state of each embed into the page
- **FR:embed.control** (P1): Embed MAY offer one control group that changes the embed in place
  - **FR:embed.control.names** (P1): Docs build MUST give each embed control group a legend that names it
    > - @req FR:design-inclusion/reader
  - **FR:embed.control.keyboard** (P1): Docs build MUST render each embed control as a native radio input
    > - @req FR:design-inclusion/keyboard
- **FR:embed.intelligence** (P1): Embed module MUST show the None, Contextual, and Hero treatments on live components
- **FR:embed.mode** (P2): Story script MUST follow the page mode in an embed until its own control sets a mode
- **FR:embed.motion** (P2): Story script MUST stop animated states in an embed under reduced motion
  > - @req FR:design-inclusion/motion
- **FR:embed.output** (P1): Live component in the story, in the chosen state

## Data Model

None

## Architecture Constraints

- Embed module MUST live in the shared playground module so the build and the browser render the same markup

## External Dependencies

None
