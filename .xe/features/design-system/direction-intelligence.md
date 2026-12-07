# Genesis — Intelligence

## Philosophy

Intelligence is infrastructure, not a feature or novelty.

- Intelligence is integrated throughout the product experience.
- Describe actions and outcomes rather than advertising AI.
- Use functional iconography, not sparkles, magic metaphors, or branded AI symbols.
- Express intelligence through color, luminosity, material treatment, and behavior.
- Make intelligent activity transparent, inspectable, and controllable.

## Intelligence presence

Intelligence has three levels of visual prominence, independent of
importance, surface material, elevation, and activity state.

| Presence   | Treatment                                                           |
| ---------- | ------------------------------------------------------------------- |
| None       | Standard component appearance                                       |
| Contextual | Thin gradient perimeter and restrained background tint              |
| Hero       | Gradient perimeter, concentrated corner illumination, diffused halo |

### None

Intelligence may operate behind the scenes without explicit visual emphasis.

- No intelligence-specific styling.
- Standard interaction and feedback treatments.
- Disclose intelligent involvement where meaningful to the user.

### Contextual

Intelligence integrated into an existing experience.

- Full-saturation cyan-to-magenta gradient perimeter.
- Subtle tinted background where appropriate.
- No external halo.
- Preserve the underlying component's visual identity.

Use for recommendations, generated content, intelligent inputs,
suggested actions, and secondary intelligent operations.

Tertiary actions remain visually unchanged at rest.

### Hero

Intelligence is the primary experience or focal point.

- Full-saturation cyan-to-magenta gradient perimeter.
- Concentrated edge and corner illumination.
- Controlled, diffused external halo.
- Rich internal illumination where contrast permits.
- Flux during active processing.

Use for autonomous workflows, significant agent activity,
and primary intelligent experiences.

Hero intelligence does not inherently imply elevation,
larger radii, or primary action importance.

## Composability

Intelligence layers onto existing components without replacing
their underlying appearance.

- Preserve action importance.
- Preserve surface material and elevation.
- Preserve component geometry.
- Preserve semantic feedback.
- Focus remains a separate, additive treatment.
- Destructive actions do not use intelligence-specific styling.

## Activity states

Activity is independent of intelligence presence.

| State             | Treatment                                            |
| ----------------- | ---------------------------------------------------- |
| Available         | Resting intelligence treatment                       |
| Recommended       | Contextual treatment with suggested action           |
| In progress       | Flux, activity status, and progress where measurable |
| Awaiting approval | Static treatment with explicit decision controls     |
| Paused            | Static treatment with resume or stop controls        |
| Completed         | Settled illumination with outcome feedback           |
| Failed            | Semantic error treatment with recovery options       |

Motion communicates ongoing activity, not merely the presence
of intelligence.

Inactive intelligence should remain visually stable.

## Contextual assistance

Intelligence should appear where it is relevant to the current task.

- Inline recommendations.
- Suggested values.
- Proposed changes.
- Contextual explanations.
- Generated content.
- Recommended next actions.

Keep assistance close to the affected content.

Provide acceptance, dismissal, editing, or inspection controls
where appropriate.

Avoid dedicated assistant panels when intelligence can be
integrated directly into the experience.

## Generated content

Distinguish generated content from committed content where
the distinction is meaningful.

- Clearly identify drafts and proposed changes.
- Preserve visibility of existing content.
- Provide inspection and editing capabilities.
- Allow acceptance or rejection.
- Communicate provenance where relevant.
- Do not imply that generated content has already been applied.

## Autonomous operations

Make ongoing intelligent work understandable.

Display relevant information:

- Current operation.
- Activity state.
- Progress, where measurable.
- Current and completed steps.
- Affected resources.
- Results and outcomes.

Use Geist Mono for identifiers, metrics, durations, and technical data.

Do not fabricate progress percentages or completion estimates.

## Human control

Provide appropriate intervention capabilities:

- Inspect
- Approve
- Reject
- Pause
- Resume
- Stop
- Retry
- Undo

Use the existing Actions specification for control importance
and destructive intent.

Consequential actions require clear approval boundaries.

Approval requests communicate the proposed action, affected
resources, and anticipated consequences.

Awaiting approval is not an active processing state.

## Flux

Flux is the Genesis motion language for active intelligence. It is defined in `direction-motion.md`.

- Use Flux during intelligent activity, not as permanent decoration.
- Paused, completed, failed, and approval-pending operations settle into static treatments.
- Flux must not replace explicit activity status or measurable progress.

## Illumination

Preserve the vibrancy of intelligence independently of the
underlying component's accessible color palette.

- Full-saturation gradient perimeters.
- Concentrated corner and edge illumination.
- Controlled external halos.
- Restrained illumination behind foreground content.
- No unnecessary glow on surrounding components.

Constrain where light falls, not how brightly it shines.

## Voice

Describe the operation rather than the technology.

- "Review changes" rather than "Review with AI."
- "Resolving dependencies" rather than "AI is thinking."
- "Awaiting approval" rather than "AI needs your help."

Use direct, contextual language without hype, novelty,
or unnecessary anthropomorphism.

## Accessibility

- WCAG 2.2 AA across both themes.
- Validate contrast throughout gradients and animation phases.
- Validate the final composited illumination.
- Preserve independent, visible keyboard focus.
- Provide explicit activity and outcome descriptions.
- Never communicate meaning through color, glow, or motion alone.
- Provide equivalent reduced-motion and static treatments.
- Ensure intervention controls remain accessible during processing.

## Composition

- Containerless by default.
- Contextual intelligence integrates into existing content.
- Hero intelligence establishes a deliberate focal point.
- Avoid competing hero treatments within the same visual region.
- Separate independent regions through spacing and proximity.
- Use containers only where functional boundaries warrant them.
- Preserve the professional character of ordinary interactions.

The product should feel intelligent without constantly
announcing that it uses intelligence.

## Validation status

Exact gradient, illumination, opacity, and animation values
remain subject to implementation-level validation.

Generated mockups are visual references, not authoritative
component specifications.
