# Genesis — Layering

## Philosophy

Layering establishes functional depth, preserves context, and directs attention.

- Containerless by default.
- Introduce surfaces when content requires an independent functional boundary.
- Introduce elevation when spatial separation is necessary.
- Use transparency only when preserving underlying context provides value.
- Avoid decorative layering, unnecessary borders, and competing surfaces.

## Independent dimensions

Material, elevation, and intelligence are independent and composable.

| Dimension          | Values                             |
| ------------------ | ---------------------------------- |
| Surface (material) | Solid, Glass                       |
| Elevation          | L0 Resting, L1 Raised, L2 Floating |
| Intelligence       | None, Contextual, Hero             |

Material does not determine elevation.
Elevation does not determine importance or intelligence.

## Surfaces (materials)

### Solid

Opaque, stable, and readable.

- Default material for content, panels, controls, and overlays.
- Use subtle tonal separation to establish surface boundaries.
- No decorative transparency or illumination.

### Glass

Translucent material for functional overlap.

- Preserve meaningful awareness of underlying content.
- Use controlled backdrop blur, tint, and opacity.
- Maintain readable foreground content regardless of the backdrop.
- Provide an opaque alternative when transparency is unsuitable.
- No iridescent gradients or intelligence-style glow by default.

Glass is justified by overlap, not elevation.

## Elevation

| Level | Name     | Treatment                                  |
| ----- | -------- | ------------------------------------------ |
| L0    | Resting  | Integrated surface; no shadow              |
| L1    | Raised   | Subtle tonal separation and shallow shadow |
| L2    | Floating | Defined shadow, separation, and occlusion  |

- Communicate depth through tonal separation, shadows, and subtle edge lighting.
- Use physically plausible, restrained shadows.
- Pair shadows with subtle hairline boundaries where needed.
- Adapt shadow and tonal treatments for light and dark modes.
- Do not use glow to communicate ordinary elevation.
- Elevation levels do not dictate implementation stacking order.

## Layering patterns

| Pattern          | Elevation | Default material |
| ---------------- | --------- | ---------------- |
| In-flow panel    | L0 or L1  | Solid            |
| Docked drawer    | L0 or L1  | Solid            |
| Overlay drawer   | L2        | Solid            |
| Dialog           | L2        | Solid            |
| Menu             | L2        | Solid or Glass   |
| Popover          | L2        | Solid or Glass   |
| Tooltip          | L2        | Solid            |
| Floating toolbar | L2        | Solid or Glass   |
| Command palette  | L2        | Solid or Glass   |

Glass remains optional wherever listed.

## Panels

Panels establish independently composable functional regions.

- Prefer open, containerless sections for ordinary content.
- Use containers for independently movable, interactive, or composable regions.
- Use spacing and tonal separation before introducing borders.
- Avoid nested cards and unnecessary elevation.

## Dialogs

Dialogs provide focused interaction requiring temporary separation from surrounding content.

- L2 Floating elevation.
- Solid material by default.
- 4px radius; 8px only for exceptional large surfaces.
- Clear heading, concise content, and relevant actions.
- Modal dialogs use a restrained backdrop to establish focus.
- Destructive confirmation follows the Actions specification.
- Avoid unnecessary confirmation dialogs.

## Drawers

Drawers provide contextual content or tasks alongside the main experience.

### Docked

- Integrated into the layout.
- L0 Resting or L1 Raised.
- Solid material.
- 0px radius for edge-to-edge surfaces.

### Overlay

- Floats above existing content.
- L2 Floating.
- Solid material by default.
- Subtle shadow establishes separation.
- Backdrop only when interaction with underlying content must be blocked.

## Menus

Menus provide anchored access to related actions or destinations.

- L2 Floating elevation.
- Solid by default; Glass where context is valuable.
- 4px container radius.
- 2px item radius.
- No resting borders on individual items.
- Restrained hover and selection treatments.
- Group items through spacing and proximity.
- Use dividers selectively.
- Apply Actions and Navigation specifications.

## Popovers

Popovers provide anchored interactive content.

- L2 Floating elevation.
- Solid or functional Glass.
- 4px radius.
- Maintain a clear spatial relationship with the trigger.
- Support compact forms, filter editors, and contextual information.
- Avoid blocking unrelated interaction unnecessarily.

## Tooltips

Tooltips provide brief, supplementary information.

- L2 Floating elevation.
- Solid material.
- 2px radius.
- Compact typography and spacing.
- No interactive content.
- No intelligence treatment or decorative illumination.
- Accessible through pointer hover and keyboard focus.

Use popovers for content requiring interaction.

## Floating toolbars

Floating toolbars provide contextual commands near affected content.

- L2 Floating elevation.
- Solid or functional Glass.
- 4px radius.
- Borderless tertiary commands by default.
- Icon + text or icon-only presentation as appropriate.
- Group commands through spacing and proximity.
- Preserve awareness of the underlying content.

## Command palettes

Command palettes provide quick access to actions and destinations.

- L2 Floating elevation.
- Solid or functional Glass.
- Search follows Inputs & selection.
- Results use restrained selection and keyboard-highlight treatments.
- Keyboard shortcuts use Geist Mono.
- Apply Navigation and Actions specifications.

## Backdrops

Backdrops establish separation between modal experiences and underlying content.

- Neutral, desaturated dimming.
- Preserve context without competing with the foreground.
- Optional restrained blur where justified.
- No decorative gradients, color washes, or glow.
- Non-modal overlays do not require backdrops by default.

## Geometry

Apply the established Foundations radius system.

| Radius | Application                                             |
| ------ | ------------------------------------------------------- |
| 0px    | Structural regions, docked panels, edge-to-edge drawers |
| 2px    | Tooltips, menu items, compact controls                  |
| 4px    | Menus, popovers, dialogs, floating toolbars             |
| 8px    | Exceptional large floating surfaces                     |

Elevation and material do not independently change radius.

## Intelligence

Intelligence may layer onto any surface or elevation level. Treatments are defined in `direction-intelligence.md`.

- None: Standard surface treatment.
- Contextual: Gradient perimeter.
- Hero: Gradient perimeter, inner glow, and halo.
- Flux: Active intelligent operations only.

Ordinary glass and elevated surfaces must not resemble intelligence.

Preserve semantic feedback, action importance, and independent focus treatments.

## Motion

Motion reinforces spatial relationships.

- Overlays enter and exit in relation to their origin.
- Drawers move from their associated edge.
- Menus and popovers preserve their relationship to their trigger.
- Avoid excessive movement, elastic transitions, and decorative animation.
- Provide reduced-motion alternatives.

## Accessibility

- WCAG 2.2 AA across both themes.
- Validate glass contrast against variable underlying content.
- Provide opaque and forced-colors alternatives where needed.
- Preserve visible, additive keyboard focus.
- Manage focus appropriately when overlays open and close.
- Contain focus within modal experiences.
- Restore focus to the originating control where appropriate.
- Support predictable keyboard dismissal.
- Prevent unintended interaction with content behind modal overlays.
- Ensure tooltips and overlays do not obscure essential focused content.
- Respect reduced-motion preferences.

## Validation status

Exact shadow, opacity, blur, backdrop, and transition values remain subject to implementation-level validation.

Material, elevation, and intelligence must remain independent in both design and implementation.
