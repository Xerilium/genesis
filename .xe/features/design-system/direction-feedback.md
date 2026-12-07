# Genesis — Feedback

## Philosophy

Feedback communicates system state, meaningful outcomes, and recovery
options without unnecessary visual noise.

- Success is quiet.
- Warnings and errors demand attention.
- Progress communicates actual activity.
- Feedback stays close to the affected content.
- Semantic feedback is independent of intelligence.
- Never communicate meaning through color alone.

## Semantic roles

| Role        | Color      | Purpose                                       |
| ----------- | ---------- | --------------------------------------------- |
| Neutral     | Slate      | Pending, inactive, or informational status    |
| Information | Slate blue | Informational messages and ongoing conditions |
| Success     | Green      | Successful outcomes and confirmations         |
| Warning     | Amber      | Conditions requiring attention                |
| Error       | Red        | Failed operations and invalid conditions      |

Use semantic color consistently across components.

Semantic colors do not inherit intelligence gradients or halos.

## Status flags

Status flags communicate state without accepting input.

- Pair semantic color with a functional icon and label.
- Use 2px corner radii.
- No decorative borders, shadows, gradients, or illumination.
- No hover, active, or focus states on non-interactive flags.
- Status labels describe the actual condition.

### Variants

| Variant  | Treatment                                            |
| -------- | ---------------------------------------------------- |
| Standard | Semantic foreground with subdued semantic background |
| Compact  | Standard treatment with reduced spacing              |
| Quiet    | Semantic icon and text without background            |

Use quiet variants in dense interfaces where repeated backgrounds
would create visual noise.

Intelligence provenance is independent of semantic status.

## Notifications and toasts

Notifications communicate events outside the immediate content flow.

- L2 Floating elevation.
- Solid material by default.
- 4px container radius.
- Neutral background with restrained semantic accent.
- Thin leading-edge semantic indicator.
- Functional icon, concise title, and optional supporting text.
- Optional actions and dismissal control.
- No intelligence-style illumination for ordinary notifications.

### Behavior

- Display at most three concurrent toasts.
- Avoid duplicate notifications for the same operation.
- Pause automatic dismissal during hover and keyboard focus.
- Transient confirmations may dismiss automatically.
- Actionable warnings and errors remain available until addressed
  or explicitly dismissed.
- Critical information must not exist exclusively in a transient toast.
- Apply the Actions specification to notification controls.

## Inline feedback

Inline feedback communicates conditions directly alongside affected content.

| Role        | Treatment                                        |
| ----------- | ------------------------------------------------ |
| Information | Quiet icon and supporting text                   |
| Success     | Optional confirmation icon and text              |
| Warning     | Restrained amber accent and explanatory text     |
| Error       | Restrained red accent and actionable explanation |

Containerless by default.

Use tinted backgrounds and leading-edge indicators when a message
requires greater prominence.

Success does not change an input's border.
Warning and error borders persist while their conditions remain unresolved.
Focus remains independent and additive.

## Banners

Banners communicate conditions affecting a broader region or experience.

- Use only for conditions requiring broader awareness.
- Restrained semantic background and functional icon.
- Clear message with relevant actions.
- Minimal geometry and no unnecessary elevation.
- Dismissible where appropriate.
- Persistent when the condition requires continued awareness.

Avoid stacking multiple competing banners.

## Progress and activity

Distinguish measurable progress from indeterminate activity.

### Determinate

Use when actual progress is measurable.

- Thin progress track.
- Actions fill gradient.
- Neutral unfilled track.
- Explicit progress value where useful.
- Geist Mono for percentages, counts, and durations.

Do not fabricate progress percentages or completion estimates.

### Indeterminate

Use when remaining work cannot be measured reliably.

- Restrained activity indicator.
- Explicit operation description.
- No simulated determinate progress.
- Avoid unnecessarily distracting motion.

### Intelligent activity

Use Flux for ongoing intelligent operations.

- Preserve underlying importance, intelligence presence, and geometry.
- Maintain readable foreground content.
- Communicate actual activity independently of Flux.
- Settle illumination and motion when activity stops.

Flux does not replace progress indicators or explicit activity status.

## Loading skeletons

Skeletons communicate content retrieval while preserving layout.

- Neutral, desaturated surfaces.
- Match the approximate geometry of incoming content.
- Minimal radii consistent with the represented component.
- Subtle luminance variation where appropriate.
- No saturated gradients, intelligence halos, or Flux.
- Avoid layout shifts when content arrives.
- Provide static reduced-motion alternatives.

## Empty states

Empty states explain why content is absent and what to do next.

Distinguish between:

- No content exists.
- No matching results.
- Content is unavailable.
- Content has not been configured.

Use functional iconography, a concise heading, supporting text,
and a relevant action where appropriate.

- Containerless by default.
- No decorative illustrations unless justified by the experience.
- Do not treat an empty result as an error.
- Do not imply an action is required when none is necessary.

## Errors and recovery

Errors communicate what happened, its impact, and available recovery.

- Describe the failed operation.
- Explain the consequence when known.
- Clarify whether existing data or changes were affected.
- Provide recovery actions where available.
- Preserve existing content and user input where possible.
- Make technical details inspectable when useful.
- Use Geist Mono for error codes and technical identifiers.

Common recovery actions include Retry, Undo, Edit, and View details.

Avoid generic error messages, humor, blame, and unnecessary alarm.

## Interaction

Feedback components inherit the established interaction model.

- Non-interactive feedback has no interaction states.
- Interactive controls follow the Actions specification.
- Focus remains a solid, offset, additive ring.
- Disabled controls follow shared disabled treatments.
- Semantic styling remains independent of focus and intelligence.

## Geometry and composition

- 0px: Structural messages and edge-to-edge banners.
- 2px: Status flags, compact indicators, and inline treatments.
- 4px: Floating notifications and standard contained messages.
- Use the established 4px spacing grid.
- Separate independent regions through spacing and proximity.
- Introduce containers only where functional boundaries warrant them.
- Avoid excessive borders, separators, and nested surfaces.

## Voice

Use plain language, short sentences, and clear outcomes.

- "Changes saved."
- "Connection verified."
- "Export failed. Check your connection and try again."
- "No matching results."
- "Exporting files. 6 of 8 complete."

Do not use first-person product voice, novelty language, or humor
in warnings and errors.

## Accessibility

- WCAG 2.2 AA across both themes and all applicable states.
- Standard text: Minimum 4.5:1 contrast.
- Essential non-text indicators: Minimum 3:1 contrast.
- Pair semantic colors with icons, labels, or other explicit indicators.
- Announce meaningful status changes to assistive technologies.
- Preserve accessible notification actions and dismissal controls.
- Avoid unnecessary focus changes during notifications.
- Provide sufficient time to read and act on messages.
- Respect reduced-motion preferences.
- Validate gradients and composited illumination throughout animation.

## Validation status

Semantic color values, notification timing, progress animation,
and exact contrast values remain subject to implementation-level
validation in both themes.
