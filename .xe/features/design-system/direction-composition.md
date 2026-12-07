# Genesis — Composition

## Principles

- Use spacing to establish relationships.
- Use alignment to establish structure.
- Use containers to establish independent functional boundaries.
- Use elevation to establish spatial separation.
- Use typography to establish information hierarchy.

Containerless by default. Contained by purpose.

## Page hierarchy

Organize pages in a predictable sequence:

1. Location and breadcrumbs.
2. Page title and supporting description.
3. Page commands and primary actions.
4. Section navigation, where applicable.
5. Primary content.
6. Supporting content.

Place actions at the scope they affect: page, section, or item.

Avoid unnecessary page headers, nested navigation, and repeated titles.

## Headings

- Use Geist Sans.
- Use lightweight typography for page and section headings.
- Left-align headings.
- Use sentence case.
- Use size, weight, and spacing to establish hierarchy.

The signature heading accent is optional.

- Place the accent line to the right of the heading.
- Keep the line horizontal.
- Fade toward the upper-right with a subtle 5-degree bias.
- Use selectively. Do not repeat at every heading level.

## Spacing

Use the established 4px grid and spacing ramp.

| Scale     | Values  | Purpose                     |
| --------- | ------- | --------------------------- |
| Micro     | 4–12px  | Within components           |
| Component | 16–24px | Between related elements    |
| Group     | 32–48px | Between content groups      |
| Section   | 64–96px | Between independent regions |

Use proximity to communicate relationships.

Related elements must be closer together than unrelated elements.
Do not compensate for insufficient spacing with borders or containers.

## Alignment

- Align related headings, controls, and content.
- Maintain consistent page margins and column gutters.
- Align content to shared edges.
- Right-align comparable numerical values.
- Preserve alignment across responsive layouts.
- Avoid decorative offsets and angled structural elements.

## Containment

Use open sections for ordinary content.

Introduce containers when a region:

- Can move independently.
- Can be reordered or resized.
- Functions as an independent module.
- Requires a distinct interaction boundary.
- Requires spatial separation from surrounding content.

A heading and related content do not justify a container.

Avoid nested containers and interfaces composed entirely of cards.

## Visual separation

Use the least intrusive treatment that establishes a clear boundary.

Prefer, in order:

1. Spacing and proximity.
2. Alignment.
3. Tonal separation.
4. Elevation.
5. Hairline dividers.
6. Explicit borders.

Borders remain appropriate for interactive controls, functional boundaries, and accessibility.

## Layout patterns

### Single column

Use for sequential content and focused tasks.

- Forms.
- Configuration.
- Documentation.
- Guided workflows.

Maintain a readable content width.
Avoid stretching controls across unnecessarily wide surfaces.

### Multi-column

Use for related content that benefits from simultaneous visibility.

- Metrics and comparisons.
- Parallel information groups.
- Independent modules.

Maintain consistent gutters and alignment.
Do not introduce containers solely to establish columns.

### Master-detail

Use when users need to browse and inspect related resources.

- Resource management.
- Message lists.
- Review queues.
- Configuration catalogs.

Preserve selection and context while displaying details.

Use a docked detail region when sufficient space is available.
Use a separate view or overlay when space is limited.

### Modular

Use when users work with independently composable regions.

- Configurable workspaces.
- Dashboards.
- Monitoring experiences.

Containers are appropriate when modules can move, resize, or function independently.

Apply the Layering specification.

## Responsive composition

Adapt structure to available space, not device categories alone.

- Reduce columns when content no longer fits comfortably.
- Reflow content in logical reading order.
- Collapse navigation when necessary.
- Condense commands from icon + text to icon-only where appropriate.
- Move secondary commands into overflow.
- Preserve access to primary actions and essential information.
- Avoid unnecessary horizontal scrolling.

Do not scale the entire interface proportionally.

## Density

Density changes dimensions and spacing, not visual styling.

| Density     | Purpose                                |
| ----------- | -------------------------------------- |
| Compact     | Information-dense technical workflows  |
| Standard    | General application experiences        |
| Comfortable | Touch interaction and spacious layouts |

Apply the established component sizing ramps.

- Preserve typography hierarchy.
- Preserve semantic colors and interaction states.
- Preserve component identity.
- Maintain accessible interaction targets.
- Do not associate density with action importance or intelligence.

## Commands and actions

Place commands near the content they affect.

- Page commands affect the page or resource.
- Section commands affect a functional region.
- Item commands affect an individual resource.

Use borderless tertiary commands by default.

Primary actions remain visually prominent where appropriate.
Group related commands through spacing and proximity.

Avoid repeating the same action at multiple levels unless necessary.

## Intelligence placement

Integrate intelligence into the existing layout.

### None

Use standard composition without intelligence-specific styling.

### Contextual

- Place assistance near the affected content.
- Preserve the surrounding layout and hierarchy.
- Avoid dedicated containers when inline assistance is sufficient.

### Hero

- Establish a deliberate focal point.
- Provide sufficient surrounding negative space.
- Keep intervention controls visible and accessible.
- Avoid competing hero treatments within the same visual region.

Intelligence does not inherently require a separate panel, larger radius, or higher elevation.

## Surfaces and elevation

Apply the Layering specification.

- L0 Resting for ordinary content.
- L1 Raised for regions requiring additional spatial separation.
- L2 Floating for overlapping experiences.
- Solid material by default.
- Glass only when transparency preserves useful context.

Material, elevation, and intelligence remain independent.

## Accessibility

- WCAG 2.2 AA across themes and layout configurations.
- Preserve logical reading order and keyboard focus order.
- Support content reflow and text resizing.
- Maintain accessible interaction targets.
- Do not obscure essential content or focused controls.
- Preserve meaningful relationships across responsive layouts.
- Respect reduced-motion preferences.

## Validation status

Exact page margins, column widths, gutters, maximum content widths, and responsive breakpoints require implementation-level validation.

Use the established spacing and component foundations.
Do not introduce arbitrary layout values in consuming applications.
