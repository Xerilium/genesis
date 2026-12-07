# Genesis — Inputs & selection

## Geometry

Use minimal, intentional radii.

- 0px: Structural regions, tables, grids, edge-to-edge surfaces.
- 2px: Inputs, checkboxes, chips, and compact controls.
- 4px: Buttons, menus, and larger controls where justified.
- 8px: Exceptional large floating surfaces.
- Full: Functionally circular controls, such as radios and toggles.

Radius does not change with interaction state or intelligence.

## Input styling

- Subtle, opaque background.
- Flat, neutral 1px border.
- 2px default radius.
- Gradient borders reserved for explicit intelligence treatments.
- No decorative illumination.
- Consistent sizing and spacing across input types.

Forms should remain visually calm, even at high density.

## Input content

- Entered value: Primary foreground.
- Placeholder: Subdued foreground, clearly distinguishable from entered values.
- Helper text: Secondary foreground.
- Disabled value: Disabled foreground.
- Technical values: Geist Mono.

Placeholders must not replace field labels.

## Interaction states

| State         | Treatment                                     |
| ------------- | --------------------------------------------- |
| Resting       | Neutral border and background                 |
| Hover         | Brighter neutral border                       |
| Focus-visible | 2px solid neutral border, no offset           |
| Filled        | Resting appearance with entered value         |
| Read-only     | Readable value without editing affordances    |
| Disabled      | Desaturated slate fill and subdued foreground |

- Focus is additive and preserves the underlying appearance.
- The border is the focus indicator: it becomes 2px solid in the neutral high-contrast focus color, with no offset.
- Focus never changes the control size; the extra width draws inward.
- Invalid fields keep their validation border and add a 2px neutral ring outside it.
- Actions are the exception. Their borders are designed, so they use an offset ring.
- Disabled inputs share the visual language of disabled actions.
- Disabled and read-only are distinct states.

## Validation

Validation is independent of interaction state.

| State   | Treatment                                                  |
| ------- | ---------------------------------------------------------- |
| Neutral | Standard input appearance                                  |
| Success | Standard border with optional green confirmation indicator |
| Warning | Amber border, indicator, and explanatory text              |
| Error   | Red border, indicator, and explanatory text                |

- Success does not change the border, even on focus or hover.
- Show success confirmation only when it provides meaningful reassurance.
- Do not mark every valid field with a success indicator.
- Warning and error borders persist until the condition is resolved.
- Focus remains additive to all validation states.
- Never communicate validation through color alone.

Errors demand attention. Success generally does not.

## Selection

Selection is independent of action importance, focus, and intelligence.

- Small selection controls use the Actions fill gradient.
- Larger selection regions use restrained, cool-tinted backgrounds.
- Avoid primary-action gradients on dropdown options, autocomplete
  results, multi-select chips, and segmented controls.
- Distinguish hover, keyboard focus, and committed selection.
- Use checkmarks, thumb position, or other non-color state indicators.

## Selection controls

### Checkbox

- Unchecked: Neutral outlined square.
- Checked: Actions fill gradient with checkmark.
- Indeterminate: Actions fill gradient with horizontal mark.
- Disabled: Desaturated appearance preserving the current value.

### Radio

- Unselected: Neutral outlined circle.
- Selected: Actions fill gradient with central indicator.
- Disabled: Desaturated appearance preserving the current value.

### Toggle

| State          | Treatment                                     |
| -------------- | --------------------------------------------- |
| Enabled / Off  | Neutral track, cool-tinted border, thumb left |
| Enabled / On   | Actions fill gradient track, thumb right      |
| Disabled / Off | Desaturated track, subdued thumb left         |
| Disabled / On  | Desaturated track, subdued thumb right        |

Value and availability are independent.

Enabled controls must remain distinguishable from disabled controls.

## Select and autocomplete

- Use standard input geometry and interaction states.
- Options appear on floating surfaces.
- Committed selection uses a restrained tinted fill and checkmark.
- Highlighted autocomplete results must not imply committed selection.
- Keyboard focus remains independently distinguishable.
- Use glass only where preserving underlying context is valuable.

## Multi-select

- Selected values appear as compact, removable chips.
- Use subdued tinted fills and 2px radii.
- Avoid primary gradients, unnecessary borders, and glow.
- Removal controls have accessible names and focus states.

## Segmented controls

- Represent mutually exclusive selections, not grouped commands.
- Selected segments use a restrained tinted background.
- Unselected segments remain visually quiet.
- Avoid primary-action gradients.
- Maintain clear selection and keyboard focus indicators.

## Specialized inputs

Apply the same geometry, surface, typography, and interaction rules to:

- Date and time pickers.
- Date range pickers.
- Numeric inputs.
- Sliders and range sliders.
- Color pickers.
- Search fields.
- Multi-line text areas.

Use the Actions fill gradient selectively for non-text-bearing value indicators,
such as slider tracks.

## Intelligence

Ordinary inputs do not advertise intelligence.

Contextual intelligent inputs may use:

- A 1px gradient perimeter, the same width as the base border, so size never changes.
- Restrained background tint.
- Inline suggestions and recommendations.
- Explicit acceptance and dismissal controls.

Hero intelligence is reserved for primary intelligent experiences,
not individual fields within ordinary forms.

Intelligence must remain distinguishable from focus, selection,
and validation.

No sparkle icons or branded AI symbols.

## Form composition

- Containerless by default.
- Group related fields through spacing and proximity.
- Separate independent regions through the spacing ramp.
- Keep labels, values, and supporting text consistently aligned.
- Introduce containers only for independently composable or interactive regions.
- Apply the Actions specification to form actions.
- Avoid unnecessary borders, dividers, and nested containers.

## Accessibility

- WCAG 2.2 AA across both themes and all applicable states.
- Standard text and placeholders: Minimum 4.5:1 contrast.
- Essential control boundaries and state indicators: Minimum 3:1 contrast.
- Validate gradients and composited illumination.
- Preserve visible, consistent keyboard focus.
- Never communicate meaning through color alone.
- Disabled controls remain comfortably readable.
- Provide accessible labels and validation messages.
- Respect reduced-motion preferences.

Generated mockups are visual references. Exact color values and
composited treatments require implementation-level validation.
