---
id: design-inclusion
title: Design Inclusion
description: Access rules for people and agents: WCAG 2.2 AA, keyboard, screen reader, forced colors, motion, agents
dependencies:
  - design-foundations
  - design-interaction
  - design-system
  - design-themes
---

<!-- markdownlint-disable single-title -->

# Feature: Design Inclusion

## Purpose

Make Genesis work for every person and every AI agent, in every ability and context. This feature sets the access bar and links each rule to the part that owns the value or behavior. Ends at rules; it owns no value.

## Scenarios

### FR:wcag: WCAG 2.2 AA

Product Designer needs one conformance bar so that every interface meets the same standard.

- **FR:wcag.level** (P1): Every interface MUST meet WCAG 2.2 level AA
- **FR:wcag.contrast** (P1): Interfaces MUST meet WCAG 2.2 contrast through the foundations and themes rules
  > - @req FR:design-foundations/color.contrast
  > - @req FR:design-foundations/color.contrast.nontext
  > - @req FR:design-themes/mode.contrast.text
- **FR:wcag.target** (P1): Interfaces MUST meet WCAG 2.2 target size through the foundations rule
  > - @req FR:design-foundations/space.target
  > - @req FR:design-foundations/space.target.minimum
- **FR:wcag.reflow** (P1): Content MUST reflow at 320 CSS px wide with no two-way scroll, and work at 200% text size
- **FR:wcag.spacing** (P2): Content MUST stay readable under user text spacing
  - **FR:wcag.spacing.line** (P2): Content MUST stay readable at line height 1.5
  - **FR:wcag.spacing.paragraph** (P2): Content MUST stay readable at paragraph spacing 2 times
  - **FR:wcag.spacing.letter** (P2): Content MUST stay readable at letter spacing 0.12em
  - **FR:wcag.spacing.word** (P2): Content MUST stay readable at word spacing 0.16em
- **FR:wcag.color** (P1): Interfaces MUST NOT carry meaning by color alone
  > - @req FR:design-foundations/color.status-redundancy
  > - @req FR:design-foundations/color.chart-redundancy
- **FR:wcag.auth** (P2): Sign-in MUST NOT require a cognitive test
  - **FR:wcag.auth.paste** (P2): Sign-in MUST allow paste and password managers
- **FR:wcag.redundant** (P3): Forms MUST NOT ask for the same data twice in one flow
- **FR:wcag.help** (P3): Help MUST sit in the same place on every view
- **FR:wcag.language** (P2): Interfaces MUST declare the language of the page and of any passage in another language
- **FR:wcag.inclusive** (P2): Interfaces MUST use inclusive terms through the content rules
  > - @req FR:design-content/inclusive.terms
- **FR:wcag.timing** (P2): Interfaces MUST let a person turn off, adjust, or extend any time limit
  > - @req FR:design-interaction/pattern.notification.timing.pause
  > - @req FR:design-interaction/ai.approval.wait
- **FR:wcag.verify** (P2): Release MUST pass automated checks and a manual pass with a screen reader and keyboard only

### FR:keyboard: Keyboard

Product Engineer needs keyboard rules so that every function works without a pointer.

- **FR:keyboard.all** (P1): Interfaces MUST make every function work from the keyboard
- **FR:keyboard.order** (P1): Interfaces MUST follow reading order for focus order
- **FR:keyboard.visible** (P1): Interfaces MUST show a focus indicator through the foundations rule
  > - @req FR:design-foundations/shape.focus.contrast
  - **FR:keyboard.visible.unobscured** (P1): Interfaces MUST NOT let sticky content hide the focused element
- **FR:keyboard.trap** (P1): Interfaces MUST NOT trap focus except inside a modal
  - **FR:keyboard.trap.return** (P1): Modal MUST return focus to its opener on close
- **FR:keyboard.skip** (P2): Interfaces MUST offer a skip link to main content as the first focus stop
- **FR:keyboard.patterns** (P1): Interfaces MUST follow WAI-ARIA Authoring Practices keys for each pattern
  - Tab moves between widgets; arrows move inside a widget; Enter and Space activate; Escape closes
- **FR:keyboard.shortcut** (P2): Interfaces MUST let a person turn off or remap any single-character shortcut
- **FR:keyboard.drag** (P1): Interfaces MUST offer a single-pointer or keyboard alternative to every drag
- **FR:keyboard.gesture** (P2): Interfaces MUST offer a single-tap alternative to every path or multi-point gesture

### FR:reader: Screen reader

Product Engineer needs screen-reader rules so that blind and low-vision people use every function.

- **FR:reader.semantic** (P1): Interfaces MUST use native HTML elements before ARIA
- **FR:reader.name** (P1): Interfaces MUST give each control an accessible name, role, and state
- **FR:reader.structure** (P1): Interfaces MUST mark landmarks, one h1, and heading levels without gaps
- **FR:reader.live** (P1): Interfaces MUST announce changes in live regions
  - **FR:reader.live.polite** (P1): Interfaces MUST announce status and completion as polite
  - **FR:reader.live.assertive** (P2): Interfaces MUST use assertive only for blocking errors and approval requests
  - **FR:reader.live.stream** (P1): Interfaces MUST NOT announce streamed text chunk by chunk
    - **FR:reader.live.stream.bounds** (P1): Interfaces MUST announce the start and the end of a stream
    - **FR:reader.live.stream.busy** (P1): Interfaces MUST mark the region busy while it streams
- **FR:reader.alt** (P1): Interfaces MUST give each image and chart a text alternative
  - **FR:reader.alt.chart** (P1): Interfaces MUST give each chart a data table
- **FR:reader.errors** (P1): Interfaces MUST link each error to its field
  > - @req FR:design-interaction/error.focus
- **FR:reader.label** (P1): Interfaces MUST show a visible label that matches the accessible name

### FR:forced: Forced colors and contrast

Product Engineer needs forced-color rules so that people who set their own colors can still use the product.

- **FR:forced.support** (P1): Interfaces MUST work when `forced-colors` is active
  > - @req FR:design-themes/mode.forced
- **FR:forced.system** (P1): Interfaces MUST use system colors
  > - @req FR:design-themes/mode.forced
- **FR:forced.borders** (P1): Interfaces MUST draw a visible border on every control, and a visible focus ring from the Highlight color
- **FR:forced.icons** (P2): Interfaces MUST draw icons in forced colors through the foundations rule
  > - @req FR:design-foundations/icon.color
- **FR:forced.meaning** (P1): Interfaces MUST NOT carry meaning by shadow, gradient, or glow alone
  > - @req FR:design-foundations/gradient.meaning
- **FR:forced.preference** (P2): Interfaces MUST honor the more-contrast preference through the themes rule
  > - @req FR:design-themes/mode.auto.contrast

### FR:motion: Reduced motion

Product Engineer needs motion rules so that animation never harms or blocks anyone.

- **FR:motion.reduce** (P1): Interfaces MUST honor the reduced-motion preference through the interaction rule
  > - @req FR:design-interaction/motion.reduce
- **FR:motion.flash** (P1): Interfaces MUST NOT flash more than 3 times in any second
- **FR:motion.auto** (P1): Interfaces MUST let a person pause, stop, or hide any motion that runs over 5 seconds
- **FR:motion.essential** (P2): Interfaces MUST give each animation that carries meaning a static equivalent
- **FR:motion.parallax** (P3): Interfaces MAY use parallax or large-area motion for a purpose
  - **FR:motion.parallax.reduce** (P3): Interfaces MUST remove parallax and large-area motion when the person reduces motion
  - **FR:motion.parallax.default** (P3): Interfaces MUST NOT use parallax or large-area motion when no purpose applies

### FR:agent: Agent-readable

AI Agent needs output it can read and act on so that it works as reliably as a person.

- **FR:agent.same** (P1): Interfaces MUST give an agent the same information a screen reader gets: Names, roles, states, and structure
- **FR:agent.state** (P1): Interfaces MUST expose every state in an attribute and never only in a color or a picture
- **FR:agent.stable** (P2): Interfaces MUST give each interactive element a stable id or `data-gen-*` hook that does not change with layout or language
- **FR:agent.status** (P2): Interfaces MUST expose AI state in the `data-gen-ai-state` attribute
- **FR:agent.structured** (P1): Non-visual interfaces MUST offer structured output next to human text
  - **FR:agent.structured.cli** (P2): CLI output MUST offer JSON on request
    - **FR:agent.structured.cli.plain** (P2): CLI output MUST NOT print ANSI codes when output is not a terminal
  - **FR:agent.structured.errors** (P1): Every interface MUST carry the code, message, and next step of an error as separate fields
- **FR:agent.data** (P2): Interfaces MUST give every chart a machine-readable data source
- **FR:agent.explicit** (P2): Interfaces MUST state outcome, next step, and any needed approval in text, never by implication
- **FR:agent.action** (P1): Interfaces MUST label what each action does and what it changes

### FR:verify: Verify access

Product Engineer needs one automated check so that every component state is tested against the rules, while each component feature owns how it meets them.

- **FR:verify.@script** (P1): Interface: `pnpm docs:a11y`
- **FR:verify.axe** (P1): Check MUST run axe at WCAG 2.2 A and AA on each page and playground state in both modes
  > - @req FR:wcag.level
- **FR:verify.coverage** (P1): Check MUST cover every component that the docs site shows
- **FR:verify.fail** (P1): Check MUST exit non-zero on any violation

### Non-functional Requirements

- **NFR:inclusion.automated** (P1): Automated checks MUST report zero WCAG 2.2 AA violations on every component state
- **NFR:inclusion.manual** (P2): Release MUST include a manual pass with keyboard, VoiceOver, and NVDA
- **NFR:inclusion.conformance** (P3): Release MUST publish a conformance statement

## Data Model

None

## Architecture Constraints

- Decision: WCAG 2.2 AA is the floor. Contrast mode targets AAA text contrast (7:1).
- Decision: Target size values live in design-foundations. Inclusion links to them.
- Decision: Agents get the same tree as screen readers. One semantic layer serves both.
- Decision: Streamed AI text stays silent per chunk. Per-chunk announcements make a reader unusable.
- Rejected: An accessibility overlay or separate text-only site. They hide defects and split the product.

## External Dependencies

None
