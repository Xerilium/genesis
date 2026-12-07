# Genesis — Actions

## Component model

Actions are composed of independent dimensions:

- Importance: Primary, Secondary, Tertiary.
- Intent: Standard, Destructive.
- Intelligence: None, Contextual, Hero.
- Size: Small, Medium, Large.
- Presentation: Text-only, icon + text, icon-only.
- Interaction state: Resting, Hover, Active, Focus-visible, In progress, Disabled.

Each dimension modifies the action independently.

## Importance

- Primary: Solid blue-to-violet gradient fill.
- Secondary: Subdued background with a neutral border.
- Tertiary: Text and/or icon only; no resting background or border.

## Destructive intent

Destructive is an independent semantic intent, not an importance level.

- Primary: Red-tinted fill.
- Secondary: Red border with minimal background tint.
- Tertiary: Red text and/or icon only.

Destructive actions do not use intelligence-specific styling.

## Intelligence

Intelligence layers onto importance without replacing it.

| Importance | None                                   | Contextual                            | Hero                                 |
| ---------- | -------------------------------------- | ------------------------------------- | ------------------------------------ |
| Primary    | Gradient fill, 1px border              | Gradient fill + 2px gradient rim      | Contextual + inner glow + outer halo |
| Secondary  | Neutral 1px border, subdued background | Subdued background + 2px gradient rim | Contextual + inner glow + outer halo |
| Tertiary   | Text/icon only                         | Same as None                          | Same as None                         |

Intelligence layers compose on importance: importance sets the fill, Contextual sets the border, and Hero adds light.

- Contextual and Hero share one rim: 2px, running diagonally from cyan at top-left to magenta at bottom-right, with the other two corners at the blue-violet midpoint.
- Hero adds an inner glow: a blurred gradient ring along the whole edge, about 12px deep, with a different color per corner (about 35% strength on secondary).
- Hero adds an outer halo: about 6 to 8px, tinted cyan at top-left and magenta at bottom-right.
- All treatments are gradients and shadows; none uses images, so they scale with size.
- No AI sparkles, branded AI icons, or gradient text.
- No intelligence-specific resting treatment for tertiary actions.
- Primary labels keep 4.5:1 contrast under the glow; the center stays deep.

## Interaction states

States modify the underlying action without replacing its importance or intelligence treatment.

| State         | Treatment                                                                     |
| ------------- | ----------------------------------------------------------------------------- |
| Resting       | Base appearance                                                               |
| Hover         | Brighter surface and subtle illumination on the hovered action only           |
| Active        | Darker surface and reduced depth                                              |
| Focus-visible | Solid 2px ring at a 2px offset in a neutral high-contrast color, with no halo |
| In progress   | Activity feedback while retaining importance                                  |
| Disabled      | Recessed appearance without gradients, glow, or motion                        |

- Focus is additive and independent of hover, active, and intelligence.
- The focus ring never uses the intelligence gradient, glow, or halo.
- Form controls use their border as the focus indicator instead; see `direction-inputs.md`.
- Focus never replaces the existing fill, border, or text color.
- Disabled primary actions retain a subdued neutral fill.
- Disabled secondary and tertiary actions reduce their existing visual emphasis.
- Ordinary operations use a restrained activity indicator.
- Intelligent operations use Flux.
- In-progress treatments must preserve the underlying importance.

## Size and density

Size affects dimensions and spacing, not importance or intelligence.

Size and density are separate. Density sets the scale for a view or region. Size is a step on that scale: Medium is the default at the current density, and Small and Large move one step down or up.

Hero is a fourth size, larger than Large, for a single focal action.

| Foundation         | Small | Medium | Large |
| ------------------ | ----: | -----: | ----: |
| Height             |  32px |   40px |  48px |
| Horizontal padding |  12px |   16px |  20px |
| Icon size          |  16px |   20px |  24px |
| Icon-to-text gap   |   8px |    8px |   8px |
| Radius             |   4px |    4px |   4px |

The Hero size is provisional at 56px. Sizing values are provisional pending accessibility and density validation.

## Presentation

Presentation is independent of importance, intelligence, and size.

- Text-only: Clear, self-explanatory actions.
- Icon + text: Recognizable actions and commands.
- Icon-only: Familiar actions and compact interfaces.
- Overflow: Dedicated icon-only ellipsis action.

Icon-only actions require accessible names and discoverable tooltips.

## Commands

Commands are typically page-level tertiary actions.

- Borderless and containerless at rest.
- Icon + text by default.
- May condense to icon-only.
- Group through spacing and proximity.
- Intelligence does not change their resting appearance.
- Overflow uses an ellipsis.

## Split actions

Split actions support all three importance levels.

- Primary: Gradient main action with a secondary dropdown segment.
- Secondary: Shared outlined surface with a distinct dropdown segment.
- Tertiary: Borderless action with an adjacent floating chevron.

Use a 4–8px visual gap between tertiary action labels and chevrons. Preserve independent, accessible hit targets.

Destructive split actions are not a standard variant.

## Button groups

- Do not use enclosed button groups as the default grouping pattern.
- Group related commands through spacing and proximity.
- Segmented controls belong to Inputs & selection.

## Links

Links share the interaction-state model with buttons.

| State         | Treatment                                    |
| ------------- | -------------------------------------------- |
| Resting       | Colored text with underline                  |
| Hover         | Brighter text and underline                  |
| Active        | Darker text and underline                    |
| Focus-visible | Existing appearance + thin offset focus ring |
| Visited       | Distinct visited color                       |
| Disabled      | De-emphasized, non-interactive               |
| In progress   | Not applicable                               |

Retain the underline during focus. Keep the focus ring thin and unlit.

## Flux

Flux marks intelligent operations in progress. It is defined in `direction-motion.md`.

- Use it without obscuring the underlying component's importance.
- Provide reduced-motion alternatives and explicit activity status.

## Accessibility

- WCAG 2.2 AA across themes, variants, states, and animation phases.
- Validate text contrast across the entire gradient.
- Primary fill stops are chosen so white label text passes 4.5:1 at every point. Cyan stays in perimeters, halos, and Flux, never under text.
- Subtle black text shadows are permitted for optical separation, but do not count toward contrast.
- Focus must remain distinct from intelligence and selection.
- Never communicate meaning through color or motion alone.

## Page composition

- Containerless by default.
- Separate independent sections through spacing and proximity.
- Avoid unnecessary borders, containers, and dividers.
- Demonstrate one variable at a time in visual ramps.
- Show the importance × intelligence matrix at rest.
- Show destructive intent as a separate importance ramp.
- Align buttons and links in a shared interaction-state matrix.
- Preserve identical styling across size and presentation examples.

The written component model takes precedence over inconsistencies in generated mockups.
