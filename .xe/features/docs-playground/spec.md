---
id: docs-playground
title: Docs Playground
description: "Live component demos on the docs site: one playground component and live embeds in the home story"
dependencies:
  - component-button
  - design-inclusion
  - docs-site
  - sdk-css
---

<!-- markdownlint-disable single-title -->

# Feature: Docs Playground

## Purpose

Let a reader change a component's options and see the real result, on a component page and inside the home story. One playground component serves every component page. Every demo shows the same `gen-*` markup that products use. Each component feature declares which options its playground offers. Ends at the demo; the site owns the page around it.

## Scenarios

### FR:play: Live demo

Product Designer needs to change a component's options and see it update so that the right variant is clear before any code is written.

- **FR:play.@attr** (P1): Interface: `data-playground="<name>"` on a page element, with one form of controls, one stage, and one code block
- **FR:play.options** (P1): Playground MUST build its controls from the options that a component feature declares in its `@playground` FR
- **FR:play.control** (P1): Playground MUST offer one radio group per option, with one choice selected
- **FR:play.render** (P1): Playground MUST render the stage from real `gen-*` markup that the hosted stylesheet styles
  > - @req FR:sdk-css/css.markup
- **FR:play.update** (P1): Playground MUST update the stage and the code on each change of a control
- **FR:play.first** (P2): Build MUST render the first state into the page
- **FR:play.output** (P1): Stage — the component in the chosen state, with the markup beside it

### FR:embed: Live embeds

Product Designer needs live components inside the design-language story so that each idea shows on the real thing without leaving the page.

- **FR:embed.@attr** (P1): Interface: `data-embed="<name>"` on a story element, with the markup rendered into it
  > - @req FR:docs-site/story.@web
- **FR:embed.render** (P1): Embed MUST render the same `gen-*` markup as the playground of the same component
  > - @req FR:sdk-css/css.markup
- **FR:embed.first** (P2): Build MUST render each embed's first state into the page
- **FR:embed.control** (P1): Embed MAY offer one control group that changes the embed in place
  - **FR:embed.control.names** (P1): Each embed control MUST have a legend that names it
    > - @req FR:design-inclusion/reader
  - **FR:embed.control.keyboard** (P1): Embed control MUST work from the keyboard alone
    > - @req FR:design-inclusion/keyboard
- **FR:embed.intelligence** (P1): Embeds MUST show the None, Contextual, and Hero treatments
  > - @req FR:component-button/props.intelligence
- **FR:embed.mode** (P2): Embed MUST follow the page mode until its own control sets a mode
- **FR:embed.motion** (P2): Embed MUST stop animated states under reduced motion
  > - @req FR:design-inclusion/motion
- **FR:embed.output** (P1): Live component in the story, in the chosen state

### FR:controls: Control behavior

Product Designer needs controls that match each component so that a demo never shows a state a product cannot build.

- **FR:controls.state** (P2): Playground MUST show hover, active, and focus through the reference state classes
  > - @req FR:sdk-css/css.states
- **FR:controls.blocked** (P1): Playground MUST disable a choice that the current options rule out
  - **FR:controls.blocked.note** (P1): Playground MUST show the reason beside the disabled control
  - **FR:controls.blocked.normalize** (P1): Playground MUST render a ruled-out option as its neutral value
- **FR:controls.theme** (P3): Playground MUST let a reader choose light or dark for the stage alone

### FR:code: Code and copy

Product Engineer needs the demo's markup so that a chosen variant becomes code in one step.

- **FR:code.view** (P1): Playground MUST show the formatted markup of the current state
  - **FR:code.view.toggle** (P2): Playground MUST open and close the code block from a button that sets `aria-expanded`
  - **FR:code.view.highlight** (P3): Playground MUST highlight the markup by syntax
- **FR:code.copy** (P1): Playground MUST copy the markup to the clipboard from a button
  - **FR:code.copy.status** (P2): Playground MUST confirm the copy to screen readers
  - **FR:code.copy.fallback** (P3): Playground MUST fall back to selecting the text and copying it when the clipboard API is unavailable
- **FR:code.flip** (P2): Playground MUST flip a demo to the opposite mode from a button that sets `aria-pressed`
  > - @req FR:sdk-css/modes.scope

### FR:play-access: Playground access

Product Designer needs playgrounds that work without a mouse so that every reader can use them.

- **FR:play-access.keyboard** (P1): Playground MUST work from the keyboard alone
  > - @req FR:design-inclusion/keyboard
- **FR:play-access.names** (P1): Each control group MUST have a legend that names it
  > - @req FR:design-inclusion/reader
- **FR:play-access.motion** (P2): Playground MUST stop animated states under reduced motion
  > - @req FR:design-inclusion/motion

## Data Model

None

## Architecture Constraints

- Playground MUST share one rendering module between the build and the browser

## External Dependencies

None
