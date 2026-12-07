# Genesis — Navigation

## Philosophy

Navigation establishes orientation, movement, and context without
unnecessary visual noise.

- Navigation is not an action hierarchy.
- Selection communicates location, not importance.
- Use spacing, proximity, and alignment to establish navigation groups.
- Avoid unnecessary containers, borders, and separators.
- Intelligence does not alter navigation styling.

## Navigation hierarchy

| Level   | Purpose                                         |
| ------- | ----------------------------------------------- |
| Global  | Primary destinations across the application     |
| Section | Destinations within the current functional area |
| Content | Related views within the current context        |

Each level should remain visually distinguishable without competing
with the content or primary actions.

## Navigation states

| State         | Treatment                                             |
| ------------- | ----------------------------------------------------- |
| Resting       | Neutral foreground, transparent background            |
| Hover         | Subtle background tint                                |
| Active        | Deeper tint acknowledging interaction                 |
| Current       | Persistent tinted background and positional indicator |
| Focus-visible | Solid, offset focus ring                              |
| Disabled      | De-emphasized foreground, non-interactive             |

- No resting borders on navigation items.
- Current navigation uses restrained color, not primary-action gradients.
- Avoid prominent illumination and intelligence-style borders.
- Focus is additive and preserves the underlying appearance.
- Current location and keyboard focus remain independently distinguishable.
- Disabled navigation follows the shared disabled styling.

## Global navigation

Global navigation provides persistent access to primary destinations.

- Use a stable, visually quiet surface.
- Present destinations using text or icon + text.
- Current destinations use a restrained background tint.
- Avoid enclosing each destination in an individual container.
- Keep application-level commands visually distinct from destinations.

## Side navigation

Support expanded and collapsed presentations.

### Expanded

- Icon + text by default.
- Current item uses a restrained tinted background.
- Thin leading-edge indicator reinforces current location.
- Group related destinations through spacing.
- Use separators only when necessary.

### Collapsed

- Icon-only presentation.
- Preserve the current-item treatment.
- Maintain consistent alignment and interaction states.
- Provide accessible names and discoverable tooltips.

Collapsing navigation changes presentation, not hierarchy or selection.

## Tabs

Tabs provide access to related views within the current context.

- Text or icon + text.
- Transparent resting background.
- Current tab uses emphasized foreground and a thin active indicator.
- Horizontal tabs use a bottom-edge indicator.
- Vertical tabs use a leading-edge indicator.
- Active indicators use the Actions fill gradient without a halo.
- Avoid filled primary-action treatments.
- Avoid enclosed button-group styling by default.

Tabs represent navigation between views. Segmented controls represent
selection between mutually exclusive values or modes.

## Breadcrumbs

Breadcrumbs communicate location within a hierarchy.

- Containerless by default.
- Quiet, readable foreground.
- Compact chevron separators.
- Ancestor destinations are navigable.
- Current destination uses emphasized, non-interactive text.
- Preserve consistent link and focus behavior.
- Truncate or collapse intermediate destinations when space is limited.

## Menus

Menus provide contextual access to destinations and actions.

- Floating surface using L2 elevation.
- Solid material by default.
- Glass where preserving underlying context provides value.
- 4px container radius.
- Minimal item geometry.
- No individual resting borders.
- Hover and keyboard navigation use restrained tinted backgrounds.
- Committed selection uses a clear indicator, such as a checkmark.
- Destructive actions retain semantic destructive styling.
- Secondary information and keyboard shortcuts remain de-emphasized.
- Group related items through spacing; use dividers selectively.

Menus inherit the Actions specification for action behavior.

## Tree navigation

Tree navigation represents hierarchical destinations and resources.

- Communicate hierarchy through consistent indentation.
- Use functional expansion chevrons.
- Expanded and collapsed states remain visually distinct.
- Current items use restrained tinted backgrounds.
- Avoid excessive hierarchy lines and enclosing borders.
- Expansion, selection, and keyboard focus are independent states.

## Command palette

Command palettes provide quick access to destinations and actions.

- Floating L2 surface.
- Solid or functional glass material.
- Search field follows Inputs & selection.
- Results use restrained hover and keyboard-highlight treatments.
- Group destinations and commands through spacing.
- Show relevant keyboard shortcuts using Geist Mono.
- Preserve the distinction between highlighted and committed selection.
- Avoid primary-action gradients on result rows.

## Pagination

Pagination provides navigation through discrete content pages.

- Borderless controls by default.
- Current page uses a restrained tinted background.
- Previous and next controls use functional chevrons.
- Unavailable controls use disabled styling.
- Use ellipses for omitted page ranges.
- Use Geist Mono and tabular numerals for page numbers and item counts.
- Maintain consistent spacing and accessible hit targets.

## Geometry and spacing

Apply the established Foundations values.

- 0px: Structural navigation regions and edge-to-edge surfaces.
- 2px: Navigation items and compact selection treatments.
- 4px: Menu and command palette containers.
- 8px: Exceptional large floating surfaces.

Use the 4px spacing grid.

Spacing establishes relationships. Containers establish functional
boundaries. Borders are not the default separation mechanism.

## Intelligence

Navigation remains visually consistent regardless of whether
intelligence operates within a destination.

- No intelligence gradients or halos on navigation items.
- No AI sparkles or branded AI icons.
- No Flux on navigation selection.
- Communicate ongoing activity through appropriate status indicators
  where awareness is useful.

Intelligent destinations are destinations, not intelligent actions.

## Accessibility

- WCAG 2.2 AA across both themes and all applicable states.
- Preserve the shared solid, offset focus ring.
- Distinguish current location, hover, selection, and keyboard focus.
- Never communicate current location through color alone.
- Provide accessible names for icon-only navigation.
- Maintain predictable keyboard navigation and focus order.
- Provide accessible expanded, collapsed, current, and disabled states.
- Respect reduced-motion preferences.
- Validate glass contrast against underlying content.

## Composition

- Containerless by default.
- Keep navigation visually subordinate to primary content.
- Use consistent alignment and spacing across navigation levels.
- Introduce elevation only where navigation genuinely floats.
- Avoid heavy borders, excessive separators, and competing gradients.

Navigation should provide a clear sense of location without
becoming a visual focal point.

## Validation status

Exact selection colors, indicator dimensions, navigation density,
and responsive behavior remain subject to implementation-level
validation in both themes.
