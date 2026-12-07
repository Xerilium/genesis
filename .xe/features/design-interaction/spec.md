---
id: design-interaction
title: Design Interaction
description: Motion, interactive states, AI-forward behavior, and patterns that join content and interfaces
dependencies:
  - design-content
  - design-foundations
  - design-system
---

<!-- markdownlint-disable single-title -->

# Feature: Design Interaction

## Purpose

Make Genesis respond quickly, honestly, and under human control. Interaction rules set how motion, state, and AI behavior feel across every interface. Ends at behavior rules; component internals belong to components.

## Scenarios

### FR:motion: Motion

Product Designer needs one motion style so that movement feels precise and never decorative.

- **FR:motion.style** (P1): Motion MUST be quick and precise
  - **FR:motion.style.spring** (P2): Motion MAY use the spring curve over 300ms for a purposeful moment, such as a confirmation
    - **FR:motion.style.spring.default** (P2): Motion MUST use the standard curves when no purpose applies
- **FR:motion.purpose** (P1): Motion MUST show a change of place, state, or hierarchy
  - **FR:motion.purpose.decor** (P1): Motion MUST NOT decorate
- **FR:motion.duration** (P1): Motion MUST use these durations
  - instant 0ms, fast 100ms (hover, press, switch), normal 200ms (menu, tooltip, small expand), slow 300ms (dialog, panel, page part), deliberate 500ms (AI reveal, large change), loop 2000ms (ambient AI)
  - **FR:motion.duration.exit** (P2): Motion MUST exit in 70% of the enter time
- **FR:motion.easing** (P1): Motion MUST use these curves
  - enter `cubic-bezier(0.1, 0.9, 0.2, 1)`, exit `cubic-bezier(0.9, 0.1, 1, 0.2)`, standard `cubic-bezier(0.33, 0, 0.67, 1)`, linear for loops and progress, spring `cubic-bezier(0.34, 1.56, 0.64, 1)` for purposeful moments only
- **FR:motion.property** (P2): Motion MUST animate opacity, transform, color, and the AI stroke and glow only
  - **FR:motion.property.distance** (P2): Motion MUST NOT move an element more than 16px or scale it below 0.96
- **FR:motion.stagger** (P3): Motion MUST stagger by 40ms or less, for six items or fewer
- **FR:motion.reduce** (P1): Motion MUST replace movement with a fade when the person reduces motion
  - **FR:motion.reduce.fade** (P1): Fade MUST last 100ms or less
  - **FR:motion.reduce.loop** (P1): Motion MUST stop looping animation when the person reduces motion
- **FR:motion.interrupt** (P2): Motion MUST be interruptible
  - **FR:motion.interrupt.block** (P2): Motion MUST NOT block input

### FR:state: Interactive states

Product Engineer needs one set of state rules so that every control looks and acts the same.

- **FR:state.set** (P1): Controls MUST define these states: Rest, hover, focus, pressed, selected, disabled, busy, read-only, and invalid
- **FR:state.hover** (P1): Controls MUST shift a neutral surface by one step on hover and two on press
  - **FR:state.hover.brand** (P1): Brand-filled controls MUST use the brand hover and pressed roles
    > - @req FR:design-foundations/color.roles.brand
- **FR:state.focus** (P1): Controls MUST show the focus ring and its glow for keyboard focus
  - **FR:state.focus.solid** (P1): Controls MUST show only the solid ring in contrast mode and forced colors
  - **FR:state.focus.inset** (P2): Controls that touch a neighbor or clip their overflow MUST draw the ring and glow inside the control edge
  - **FR:state.focus.pointer** (P1): Controls MUST NOT show the focus ring for pointer press
- **FR:state.selected** (P1): Controls MUST show selection with a brand tint and a second cue: A check, bar, or weight change
  - **FR:state.selected.icon** (P2): Controls MUST draw a selected or active icon through the foundations icon rules
    > - @req FR:design-foundations/icon.style.filled
    > - @req FR:design-foundations/icon.style.fallback
  - **FR:state.selected.bar** (P2): A selected pill or row MAY draw the accent gradient bar as its bar cue
    - **FR:state.selected.bar.only** (P2): Controls MUST draw the accent gradient bar only on a selected pill or row
- **FR:state.disabled** (P1): Controls MUST show disabled with muted text and surface
  - **FR:state.disabled.color** (P1): Controls MUST NOT rely on color alone to show disabled
  - **FR:state.disabled.reason** (P2): Controls MUST say why an action is unavailable when the action is primary
- **FR:state.busy** (P1): Controls MUST keep their size while busy
  - **FR:state.busy.spinner** (P1): Controls MUST show a 16px spinner only after 300ms
  - **FR:state.busy.minimum** (P3): Controls MUST keep a shown spinner for 500ms or more
- **FR:state.feedback** (P1): Interfaces MUST acknowledge every input within 100ms
- **FR:state.progress** (P2): Interfaces MUST show a determinate bar when the total is known and the wait exceeds 2 seconds
- **FR:state.skeleton** (P3): Interfaces MUST show a skeleton in place of content after 300ms of waiting
  - **FR:state.skeleton.layout** (P3): Skeleton MUST keep the final layout
- **FR:state.retain** (P1): Interfaces MUST keep what a person typed through every error

### FR:error: Error and recovery

Product Designer needs one error pattern so that a person always knows what happened and what to do.

- **FR:error.show** (P1): Interfaces MUST show an error as its message and next step from the content message rules
  > - @req FR:design-content/message.message
  > - @req FR:design-content/message.next
- **FR:error.place** (P1): Interfaces MUST show a field error, with an icon, under the field when the person leaves it or selects Save
- **FR:error.summary** (P2): Interfaces MUST show a summary above a form when two or more fields fail, with a link to each field
- **FR:error.focus** (P1): Interfaces MUST move focus to the first invalid field when the person selects Save
- **FR:error.recover** (P1): Interfaces MUST offer a next step with every error: Retry, undo, fix, or contact
- **FR:error.persist** (P1): Interfaces MUST keep an error visible until the person fixes it or closes it
- **FR:error.undo** (P2): Interfaces MUST offer undo for a reversible action in place of a confirm dialog
  - **FR:error.undo.window** (P2): Interfaces MUST keep undo available for 10 seconds or more

### FR:ai: AI-forward behavior

Product Designer needs defined AI states and rules so that people trust and control what agents do.

- **FR:ai.states** (P1): Interfaces MUST show one of these AI states: Idle, thinking, streaming, acting, waiting for approval, done, stopped, and error
  - **FR:ai.states.thinking** (P1): Interfaces MUST show thinking from the first input to the first output
    - **FR:ai.states.thinking.label** (P1): Interfaces MUST label thinking "Thinking"
    - **FR:ai.states.thinking.stroke** (P1): Interfaces MUST draw the AI stroke in a slow loop while thinking
    - **FR:ai.states.thinking.stop** (P1): Interfaces MUST stop the loop after 5 seconds and show a static stroke with the label
  - **FR:ai.states.streaming** (P1): Interfaces MUST show streaming as text that appears by chunk at 50ms intervals or faster, with a steady low glow
  - **FR:ai.states.acting** (P1): Interfaces MUST show acting as one line with the verb, the object, the tool name in mono, and elapsed time
  - **FR:ai.states.waiting** (P1): Interfaces MUST show waiting for approval with a still AI stroke
    - **FR:ai.states.waiting.label** (P1): Interfaces MUST add a text label
    - **FR:ai.states.waiting.actions** (P1): Interfaces MUST offer an Approve and a Deny action
  - **FR:ai.states.done** (P2): Interfaces MUST fade the glow out over 500ms on done and show a one-line summary
  - **FR:ai.states.stopped** (P2): Interfaces MUST show what finished and what did not when a person stops work
  - **FR:ai.states.error** (P1): Interfaces MUST show error with the danger stroke and a recovery step
- **FR:ai.transitions** (P1): Interfaces MUST move between states in this order only, except stop
  - idle to thinking
  - thinking to streaming, acting, done, or error
  - streaming to acting, done, stopped, or error
  - acting to waiting, thinking, done, stopped, or error
  - waiting to acting, stopped, or error
  - done, stopped, or error to idle
  - **FR:ai.transitions.stop** (P1): Interfaces MUST let any running state move to stopped: Thinking, streaming, acting, or waiting
- **FR:ai.look** (P1): Interfaces MUST draw each state with the AI foundation values
  - **FR:ai.look.draft** (P2): Interfaces MUST mark an AI draft with the AI flag and the AI wash
    - **FR:ai.look.draft.fill** (P2): Interfaces MUST NOT mark an AI draft with a gradient fill
  - **FR:ai.look.glow** (P1): Interfaces MUST NOT add their own glow
- **FR:ai.label** (P1): Interfaces MUST label AI-made content as AI-made
- **FR:ai.control** (P1): Interfaces MUST let a person stop AI work at any time
  - **FR:ai.control.fast** (P1): Interfaces MUST show it stopped within 200ms
- **FR:ai.approval** (P1): Interfaces MUST ask for approval before an irreversible, costly, external, or permission-changing action
  - **FR:ai.approval.content** (P1): Interfaces MUST show what the action is, what it changes, why, and its scope
  - **FR:ai.approval.default** (P1): Interfaces MUST focus Deny first
    - **FR:ai.approval.default.timeout** (P1): Interfaces MUST NOT approve on timeout
  - **FR:ai.approval.wait** (P2): Interfaces MUST wait without a time limit
- **FR:ai.visible** (P2): Interfaces MUST keep a record of agent actions that the person can open
- **FR:ai.reversible** (P2): Interfaces MUST make AI edits undoable
- **FR:ai.uncertain** (P2): Interfaces MUST say when output is uncertain, in plain words
- **FR:ai.attribute** (P2): Interfaces MUST show the source of AI claims when a source exists
- **FR:ai.reduce** (P1): Interfaces MUST show every AI state with a label and a static stroke when motion is reduced

### FR:pattern: Patterns

Product Engineer needs named patterns so that components join content and interfaces the same way.

- **FR:pattern.set** (P1): Interaction MUST define these patterns: Recovery, confirmation, agent approval, notification, empty state, loading, form validation, and undo
- **FR:pattern.recovery** (P1): Recovery MUST have these roles: Icon, message, next step, primary action, and details
- **FR:pattern.confirmation** (P1): Confirmation MUST have these roles: Title, consequence, confirm action, and cancel action
  - **FR:pattern.confirmation.label** (P1): Confirm action MUST name the verb and the object, for example "Delete 3 files"
  - **FR:pattern.confirmation.high** (P2): Confirmation for high-impact loss MUST require the person to type the object name
  - **FR:pattern.confirmation.use** (P2): Interfaces MUST confirm only irreversible actions
- **FR:pattern.agent-approval** (P1): Agent approval MUST have these roles: Agent, action, effect, reason, scope, approve, and deny
- **FR:pattern.notification** (P2): Notification MUST have these roles: Icon, message, optional action, and close
  - **FR:pattern.notification.timing** (P2): Notification MUST close after 5 seconds only for success and info that offer no undo
    - **FR:pattern.notification.timing.pause** (P2): Notification MUST pause its timer on hover and focus
    - **FR:pattern.notification.timing.error** (P2): Notification MUST persist for errors
  - **FR:pattern.notification.undo** (P2): Notification that offers undo MUST stay for 10 seconds or more
  - **FR:pattern.notification.stack** (P3): Notification MUST stack at most three
  - **FR:pattern.notification.record** (P2): Notification MUST NOT be the only record of a result
- **FR:pattern.empty** (P2): Empty state MUST have these roles: Icon, one-line reason, and one primary action
- **FR:pattern.loading** (P2): Loading MUST follow the busy, progress, and skeleton rules
- **FR:pattern.validation** (P2): Form validation MUST follow the error placement rules
- **FR:pattern.undo** (P2): Undo MUST show the result, an Undo action, and a countdown-free window

### Non-functional Requirements

- **NFR:interaction.feedback** (P2): Tests MUST fail when input feedback takes over 100ms
- **NFR:interaction.stop** (P1): Tests MUST fail when stop takes over 200ms to show
- **NFR:interaction.motion** (P2): Tests MUST fail on a duration or curve outside the defined set

## Data Model

None

## Architecture Constraints

- Decision: Spring and bounce are off by default. They read as playful, so Genesis allows them only for a purposeful moment.
- Decision: Six durations. Fluent has more; fewer values make motion consistent.
- Decision: Busy shows after 300ms. Spinners that flash for 100ms look like glitches.
- Decision: Approval never times out toward "yes". A silent default must never act for a person.
- Decision: Undo before confirm. Confirm dialogs train people to click through them.
- Decision: AI stroke loops slowly (2000ms) and not fast. A fast pulse reads as an alarm.
- Rejected: A typewriter effect that fakes speed. Text shows when it arrives.

## External Dependencies

None
