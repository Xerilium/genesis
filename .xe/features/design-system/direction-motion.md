# Genesis — Motion & Flux

## Principles

Motion communicates change, activity, and spatial relationships.

- Use motion when it provides meaningful information.
- Keep ordinary transitions short, consistent, and controlled.
- Connect movement to the source of the interaction.
- Preserve the user's attention and spatial awareness.
- Avoid decorative movement in working interfaces.
- Respect reduced-motion preferences.

Genesis should feel alive without being distracting.

## Motion types

| Type       | Purpose                          |
| ---------- | -------------------------------- |
| Enter      | Introduce a component or surface |
| Exit       | Remove a component or surface    |
| Expand     | Reveal additional content        |
| Collapse   | Hide additional content          |
| Transition | Communicate a change in state    |
| Activity   | Communicate ongoing work         |
| Flux       | Express active intelligence      |

Ordinary motion communicates interaction.
Flux communicates living computational energy.

## Timing

Use consistent duration values across products.

| Duration | Application                    |
| -------- | ------------------------------ |
| 100ms    | Immediate interaction feedback |
| 150ms    | Small transitions and tooltips |
| 200ms    | Standard transitions and menus |
| 250ms    | Drawers and content expansion  |
| 300ms    | Large spatial transitions      |

Use shorter durations for smaller changes.
Use longer durations when movement covers greater distances.

These values are provisional motion foundations.

## Easing

| Easing      | Application                             |
| ----------- | --------------------------------------- |
| Ease-out    | Entering surfaces and revealing content |
| Ease-in     | Exiting surfaces and removing content   |
| Ease-in-out | State changes and spatial transitions   |
| Linear      | Mechanical activity indicators          |

Movement should feel controlled and responsive.

Avoid bouncing, elastic movement, exaggerated acceleration, and overshoot.

## Transition patterns

| Component       | Treatment                              |
| --------------- | -------------------------------------- |
| Button          | Subtle color and luminosity transition |
| Input           | Border and surface transition          |
| Tooltip         | Short fade                             |
| Menu            | Fade and subtle movement from trigger  |
| Popover         | Fade and subtle movement from trigger  |
| Dialog          | Fade and restrained scale transition   |
| Drawer          | Slide from associated edge             |
| Expand/collapse | Controlled dimension transition        |
| Selection       | Subtle background transition           |
| Tab             | Active indicator transition            |

Preserve the underlying component's importance, geometry, material, elevation, and intelligence treatment.

Focus must become visible immediately.

## Ordinary activity

Use restrained activity indicators for non-intelligent operations.

- Content retrieval: Neutral skeletons.
- Indeterminate activity: Simple activity indicator.
- Determinate activity: Progress bar with actual progress.
- Refresh: Preserve existing content where possible.

Do not use Flux for ordinary loading.

Do not fabricate progress or completion estimates.

## Flux

Flux is the Genesis motion language for living computational energy.

It expresses intelligence through translucent, luminous gaseous ribbons that breathe, flow, converge, and reshape.

Flux draws from Xerilium's identity as a synthetic noble agent: invisible until energized.

Flux is not an icon, color, material, or intelligence presence level. It is a motion behavior.

## Flux extensibility

Flux is public and extensible. Genesis ships the full ribbon renderer. Each organization defines what "alive" means for its own products.

- Ribbons are the shared Genesis capability for surfaces, controls, and regions.
- Persona is an optional extension point: the animated identity that represents an organization's intelligence, such as a loading or activity indicator.
- Organizations without a persona use Flux alone. Genesis ships a neutral placeholder persona for those that want one. It is simple and does not imitate any organization's identity.
- The orb is the Xerilium persona. It is an identity asset for Xerilium products and is not part of the public library.
- Organizations replace the persona, and may retune the ribbon palette, density, speed, and evolution, through theme foundations.
- Components call one shared activity capability, so replacing or retuning Flux never changes component code.

### Quality levels

Flux renders at a level chosen by device capability, component size, and user preference.

| Level   | Expression                                                                            |
| ------- | ------------------------------------------------------------------------------------- |
| Ambient | Slow gradient drift and a quiet, conventional indicator; compact or constrained cases |
| Living  | Procedural ribbons with independent, evolving currents                                |

- Levels share one motion contract: the same triggers, states, and accessibility rules.
- Ambient is the quiet expression for small or constrained cases, not a separate product tier.
- Reduced motion uses static alternatives at every level.

## Flux appearance

- Translucent gaseous ribbons.
- Saturated cyan, blue, violet, and magenta.
- Multiple overlapping currents.
- Soft, diffused illumination.
- Gradual variations in density and luminosity.
- Organic, continuously evolving forms.
- No rigid spherical boundary.
- No identifiable character or physical creature.

Flux should feel ambient, computational, and almost biological.

Avoid:

- Solid blobs.
- Mechanical spinners.
- Particle explosions.
- Decorative galaxies.
- Rapid pulses.
- Flashing.
- Obvious short animation loops.
- Exaggerated neon effects.

## Flux behavior

Flux evolves continuously during intelligent activity.

Independent currents change:

- Shape.
- Direction.
- Density.
- Speed.
- Orientation.
- Luminosity.

Movement should feel organic and difficult to predict, without appearing chaotic.

Prefer procedural animation over short, fixed animation loops.

Long animation sequences, independent motion layers, and subtle orientation changes may reduce recognizable repetition.

Avoid obvious rotation around a fixed axis.

## Flux intensity

Scale Flux to the prominence and available space of the experience.

| Application        | Treatment                                            |
| ------------------ | ---------------------------------------------------- |
| Compact control    | Small, contained gaseous current                     |
| Intelligent action | Subtle ribbon motion within the control              |
| Contextual surface | Restrained currents and perimeter illumination       |
| Hero surface       | Richer currents and concentrated corner illumination |

Flux must preserve the underlying component's visual identity.

- Primary actions retain their primary fill.
- Secondary actions retain their subdued surface and perimeter.
- Tertiary actions remain visually quiet.
- Hero surfaces retain their established intelligence treatment.

Do not increase component size or elevation solely to accommodate Flux.

## Intelligence activity

Intelligence presence and activity are independent.

| Activity          | Motion treatment                            |
| ----------------- | ------------------------------------------- |
| Available         | Static intelligence treatment               |
| Recommended       | Static contextual treatment                 |
| In progress       | Active Flux                                 |
| Awaiting approval | Static treatment                            |
| Paused            | Flux settles and stops                      |
| Completed         | Flux settles; outcome feedback appears      |
| Failed            | Flux stops; semantic error feedback appears |
| Stopped           | Flux settles and stops                      |

Preserve the underlying intelligence presence when motion stops.

Do not replace intelligence styling with semantic colors unnecessarily.
Apply semantic feedback to the relevant status or message.

## Intelligence illumination

Intelligence gradients may evolve subtly during active operations.

- Preserve full-saturation perimeter colors.
- Concentrate illumination near edges and corners.
- Control illumination behind foreground content.
- Avoid illuminating unrelated surrounding components.
- Do not use animated illumination to indicate keyboard focus.

Constrain where light falls, not how brightly it shines.

## Composition

Motion operates within the existing component and layout structure.

- Preserve layout stability.
- Avoid unnecessary movement of surrounding content.
- Do not animate independent regions without a functional reason.
- Avoid competing Flux treatments within the same visual region.
- Keep intervention controls visible during intelligent activity.
- Keep working surfaces calm while intelligence operates.

Motion must not become a competing focal point.

## Implementation

Use shared motion foundations across Xerilium products.

- Centralize duration and easing values.
- Reuse Fluent UI motion capabilities where applicable.
- Implement Flux as a shared, reusable capability.
- Prefer procedural rendering for rich Flux experiences.
- Support lighter-weight implementations for compact controls.
- Avoid embedding fixed animation values in consuming applications.
- Stop unnecessary animation when components are hidden or inactive.
- Maintain responsive interaction during animation.

Flux implementation must scale across devices and performance capabilities.

## Accessibility

- WCAG 2.2 AA across both themes.
- Respect the system's reduced-motion preference.
- Remove nonessential movement when reduced motion is enabled.
- Provide static Flux alternatives.
- Provide pause or stop controls for continuous animation where required.
- Communicate activity through explicit text and accessible status.
- Never communicate meaning through motion alone.
- Avoid flashing and rapid luminance changes.
- Preserve visible keyboard focus throughout transitions.
- Maintain accessible contrast throughout every animation phase.
- Validate final composited colors, including overlapping illumination.

Flux does not replace progress indicators, activity descriptions, or human intervention controls.

## Validation status

The visual direction and purpose of Flux are established.

The following require implementation-level validation:

- Duration and easing foundations.
- Procedural animation behavior.
- Ribbon density, speed, and evolution.
- Luminosity and contrast across animation phases.
- Performance across device capabilities.
- Light-mode expression.
- Reduced-motion and static alternatives.

The static reference image illustrates motion concepts, not final animation behavior. Sparkle icons in the reference image are not approved Genesis iconography.
