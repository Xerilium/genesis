---
id: docs-playgrounds
title: Docs Playgrounds
description: Live component demos on the docs site: playgrounds on reference pages and live embeds in the home story
dependencies:
  - design-inclusion
  - docs-site
  - react
---

<!-- markdownlint-disable single-title -->

# Feature: Docs Playgrounds

## Purpose

Let a reader change a component's options and see the real result, on a reference page and inside the home story. Every demo shows the same `gen-*` markup that products use, so what a reader sees is what a product gets. It ends at the demo; the site owns the page around it.

## Scenarios

### FR:play: Live demo

Product Designer needs to change a component's options and see it update so that the right variant is clear before any code is written.

- **FR:play.@attr** (P1): Interface: `data-playground="<name>"` on a page element, with one form of controls, one stage, and one code block
- **FR:play.set** (P1): Site MUST offer a playground for Button, Input, Toast, and List row
  > - @req FR:react/components.set
- **FR:play.input** (P1): Control — one radio group per option, with one choice selected
- **FR:play.render** (P1): Playground MUST render the stage from real `gen-*` markup that the hosted stylesheet styles
  > - @req FR:react/css.markup
- **FR:play.update** (P1): Playground MUST update the stage and the code on each change of a control
- **FR:play.first** (P2): Build MUST render the first state into the page
- **FR:play.output** (P1): Stage — the component in the chosen state, with the markup beside it

### FR:embed: Live embeds

Product Designer needs live components inside the design-language story so that each idea shows on the real thing without leaving the page.

- **FR:embed.@attr** (P1): Interface: `data-embed="<name>"` on a story element, with the markup rendered into it
- **FR:embed.render** (P1): Embed MUST render from the same module and the same `gen-*` markup as a playground
  > - @req FR:react/css.markup
- **FR:embed.first** (P2): Build MUST render each embed's first state into the page
- **FR:embed.control** (P1): Embed MAY offer one control group that changes the embed in place
  - **FR:embed.control.names** (P1): Each embed control MUST have a legend that names it
    > - @req FR:design-inclusion/reader
  - **FR:embed.control.keyboard** (P1): Embed control MUST work from the keyboard alone
    > - @req FR:design-inclusion/keyboard
- **FR:embed.intelligence** (P1): Embeds MUST show the None, Contextual, and Hero treatments
  > - @req FR:react/components.set
- **FR:embed.mode** (P2): Embed MUST follow the page mode
- **FR:embed.motion** (P2): Embed MUST stop animated states under reduced motion
  > - @req FR:design-inclusion/motion
- **FR:embed.output** (P1): Live component in the story, in the chosen state

### FR:controls: Controls

Product Designer needs controls that match the component's props so that a demo never shows a state a product cannot build.

- **FR:controls.button** (P1): Button playground MUST offer importance, intent, intelligence, size, presentation, and state
  > - @req FR:react/components.button
  - **FR:controls.button.names** (P2): Button playground MUST use the same option names as the component props
- **FR:controls.field** (P2): Input playground MUST offer state, validation, intelligence, and format
  > - @req FR:react/components.field
- **FR:controls.toast** (P2): Toast playground MUST offer kind and action
  > - @req FR:react/components.toast
- **FR:controls.row** (P2): List row playground MUST offer state, intelligence, and selection
  > - @req FR:react/components.list
- **FR:controls.state** (P2): Playground MUST show hover, active, and focus through the reference state classes
  > - @req FR:react/css.states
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
  - **FR:code.copy.fallback** (P3): Playground MUST fall back to a legacy copy when the clipboard API is unavailable
- **FR:code.flip** (P2): Playground MUST flip a demo to the opposite mode from a button that sets `aria-pressed`
  > - @req FR:react/modes.scope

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
