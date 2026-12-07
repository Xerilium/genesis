# Genesis — Design direction

## Vision

Genesis is the design system for Xerilium's next generation of intelligent products.

It sits at the intersection of professional software, futuristic technology, and premium industrial design. It should feel like software designed for 2035, not contemporary enterprise software dressed in futuristic effects.

The experience should feel alive, intelligent, precise, and sophisticated.

Professional through structure.
Premium through materials.
Futuristic through behavior.

Genesis draws inspiration from cyberpunk's technological ambition, not its entertainment aesthetic. It avoids gaming interfaces, fictional HUDs, and decorative futurism.

## Design philosophy

- **Intelligence is infrastructure.** AI is integral to the product experience, not a separate feature or novelty.
- **Controlled energy.** Interfaces have character at rest and come alive through meaningful interaction and activity.
- **Engineered precision.** Geometry, typography, spacing, and alignment feel deliberate and exact.
- **Purposeful restraint.** Reduce visual noise, not visual energy.
- **Depth over decoration.** Establish hierarchy through surfaces, elevation, contrast, and light.
- **Containerless by default.** Use spacing to establish relationships. Introduce containers only when they serve a purpose.
- **Human agency.** People understand what the system is doing, can intervene, and approve consequential actions.
- **Accessibility is the floor.** Every theme, material, interaction, and state must meet WCAG 2.2 AA.
- **Consistency everywhere.** UI, CLI, MCP, and API share one voice, vocabulary, and message model.

## Engineering foundation

Genesis uses Fluent 2 as its base design language, including its semantic roles, color ramps, and accessibility patterns. The Microsoft Writing Style Guide is the base for content.

Fluent UI is the starting component library for reuse and time to market. Genesis may diverge from it, or adopt another library, to meet design, speed, or performance goals while keeping the Microsoft-aligned feel.

Fluent is the foundation, not the aesthetic ceiling. Genesis extends it to meet the 2035 vision, and borrows from Material, Carbon, and others where they align.

Genesis establishes its own identity through typography, geometry, spacing, materials, color, luminosity, and motion.

The design system is alive: Its interaction breathes, and the system itself renews. It lives five years and is revisited in 2031 with a new ten-year vision.

## Customization

Genesis is the Xerilium design system, shared for others to use and change.

Every aspect is customizable: type, color, space, shape, elevation, materials, intelligence treatments, and motion.

One theme file overrides the base by value name. Every entry is optional. Anything the file omits keeps the Genesis value.

Customization never lowers the accessibility floor. Every theme is validated.

## Density

Genesis supports spacious and dense experiences in one system.

Spacious is the default. It gives each element room to breathe and feels premium.

Dense serves data-driven views where information volume is critical. It tightens control height and spacing, and never feels cramped: Targets stay usable and related elements stay grouped.

A product, view, or region chooses its density.

## Color

The palette combines deep, rich neutrals with saturated electric colors.

### Character

- Electric cyan
- Computational blue
- Vibrant violet
- Luminous purple
- Deep, cool neutrals

Reference accent colors from the Foundations page:

- Cyan: `#00C8FF`
- Blue: `#3B7BFF`
- Violet: `#7A4DFF`
- Orchid: `#C64DFF`

Color names are referential: Saying the name should land any system near the color. The value gives the exact color.

These establish the visual direction, not finalized accessible color ramps.

Color should feel rich and confident. Avoid excessive desaturation, washed-out accents, and conventional muted enterprise palettes.

Blue and purple belong to the broader Genesis identity. Intelligence is differentiated through its treatment of color, light, and motion rather than exclusive ownership of a particular hue.

Semantic colors communicate success, information, warning, failure, and neutral states.

The information color is a muted slate blue, distinct from Cyan. Cyan marks brand and intelligence light only, so it never signals information, status, or links.

Never communicate meaning through color alone.

### Dark mode

Deep, cool, near-black neutrals establish the working environment. The original canvas reference is `#0B0F17`.

Contrast between dark surfaces and vibrant accents creates energy without overwhelming the interface.

Avoid pure black, excessive ambient color, and decorative background gradients.

### Light mode

Light mode is an equally important expression of Genesis, not a secondary adaptation.

Clean, luminous, near-white surfaces establish the working environment. The original canvas reference is `#F6F8FB`.

Preserve the same vibrancy, precision, geometry, material hierarchy, and intelligent character as dark mode.

Light mode should feel like an advanced precision instrument.

## Typography

Use Geist Sans and Geist Mono. The families version with the design system, and may become the Genesis font once Genesis tunes them.

Geist establishes a contemporary, technical identity without relying on exaggerated futuristic letterforms or science-fiction typography.

### Geist Sans

| Weight | Role                           |
| ------ | ------------------------------ |
| 200    | Display and primary headings   |
| 300    | Section headings               |
| 400    | Body and interface text        |
| 500    | Controls, labels, and emphasis |
| 600    | Strong emphasis                |

Intermediate weights, including 350 and 450, may be used where they establish meaningful typographic hierarchy.

Light typography should communicate sophistication and openness without compromising readability.

Readability rules for light weights:

- Weight 200 is for text of 32px or larger. Below 32px, use 300 or heavier.
- In light mode, display text uses weight 300 or heavier.
- Text at weight 300 or lighter meets 4.5:1 contrast, with no large-text exception.
- Body and interface text is never lighter than 400.

### Geist Mono

Use monospaced typography for technical and computational information:

- Identifiers
- Metrics
- Timestamps
- Measurements
- Code
- Terminal output
- Telemetry
- Technical metadata

Use tabular numerals for comparable numerical values.

### Heading treatment

Headings are left-aligned and sentence-cased.

A signature accent line may extend to the right of a heading.

- Thin, horizontal line at 0 degrees.
- Cyan-to-magenta gradient.
- Gradually fades into the background toward the right.
- The fade has a subtle 5-degree upper-right bias.
- The line itself is never angled.
- Use selectively to reinforce hierarchy without creating repetitive visual noise.

## Spacing

Spacing is the primary mechanism for organizing information.

Use a 4px base grid with a deliberate spacing ramp.

| Value | Purpose                     |
| ----- | --------------------------- |
| 0px   | No separation               |
| 4px   | Minimal internal spacing    |
| 8px   | Closely related elements    |
| 12px  | Compact component spacing   |
| 16px  | Standard internal spacing   |
| 24px  | Generous component spacing  |
| 32px  | Related content groups      |
| 48px  | Distinct content groups     |
| 64px  | Major section separation    |
| 96px  | Large structural separation |

### Spacing hierarchy

- Micro: 4–12px
- Component: 16–24px
- Group: 32–48px
- Section: 64–96px

The interface should have a clear spatial rhythm.

Related elements belong visibly together. Independent sections need sufficient negative space to establish their own identity.

Do not compensate for inadequate spacing by adding borders, cards, or dividers.

Support compact information-dense experiences without making them feel cramped.

## Geometry

Geometry is predominantly orthogonal, restrained, and precise.

Use square and near-square corners as the dominant visual language. Radius is intentional rather than decorative.

| Radius | Role                                            |
| ------ | ----------------------------------------------- |
| 0px    | Structural elements and square geometry         |
| 2px    | Compact elements and subtle softening           |
| 4px    | Standard controls and components                |
| 8px    | Exceptional large or floating surfaces          |
| Full   | Functionally circular controls and filter pills |

Prefer 0px and 2px for structural elements, and 4px for standard interactive controls.

Use 8px sparingly. Larger components do not automatically require larger radii.

Full radius is reserved for functionally circular controls, such as radios and toggles, and for filter pills (see `direction-data.md`). Avoid pill-shaped buttons, fields, and status indicators, excessive rounding, chamfered corners, angled layouts, and decorative asymmetry.

## Composition

Containerless by default. Contained by purpose.

Use open layouts, alignment, negative space, and typography to establish relationships.

Introduce containers when content requires independent interaction, visual isolation, elevation, or a distinct functional boundary.

### Visual separation hierarchy

Prefer, in order:

1. Spacing
2. Alignment
3. Tonal separation
4. Elevation
5. Hairline dividers
6. Explicit borders

Borders remain appropriate where they communicate interaction, accessibility, component boundaries, or intelligent activity.

Avoid interfaces composed entirely of boxed cards.

## Surfaces (materials)

Surfaces describe the optical properties of an element.

There are two primary materials.

### Solid

Opaque and stable.

The default material for the working interface.

Use for:

- Canvas and content
- Navigation
- Forms
- Tables and lists
- Controls
- Structural regions

Solid surfaces can have subtle tonal depth but should remain visually quiet and predictable.

### Glass

Translucent and contextual.

Inspired by the original Fluent design language, glass preserves awareness of underlying content when elements genuinely overlap.

Use selectively for:

- Floating toolbars
- Command palettes
- Flyouts
- Menus
- Contextual overlays

Glass is a functional material, not a decorative theme.

Do not apply transparency to an element simply to make it look futuristic.

Glass must maintain readable contrast against variable underlying content and provide an opaque fallback where necessary.

## Elevation

Elevation describes an element's spatial relationship to surrounding content.

It is independent of material and intelligence.

| Level | Name     | Treatment                                  |
| ----- | -------- | ------------------------------------------ |
| L0    | Resting  | Integrated into the canvas; no shadow      |
| L1    | Raised   | Subtle tonal separation and shallow shadow |
| L2    | Floating | More defined shadow, depth, and occlusion  |

Use tonal separation, shadows, subtle edge lighting, and occlusion to communicate depth.

Shadows should feel physically plausible and deliberate.

Light and dark modes may use different optical treatments to communicate equivalent elevation.

A solid surface can float. A glass surface can float.
Neither material inherently defines an elevation level.

Intelligence does not determine elevation.

## Intelligence

Genesis is designed for a world where intelligence is integrated into every product experience.

AI is not a shiny new capability that needs to be advertised at every interaction.

Avoid universal AI sparkles, magic wands, novelty icons, branded agent symbols, and unnecessary AI-specific navigation.

Use functional language and iconography that describe what the product does.

Prefer "Review changes" over "Review with AI."

Intelligence has a visual presence expressed through energy, light, color, and behavior.

This connects to Xerilium's identity as a synthetic noble agent: invisible until energized, powerful when activated.

### Intelligence treatments

Intelligence has three levels of visual prominence, independent of material, elevation, and activity state: None, Contextual, and Hero.

Intelligence treatments are aesthetic. They carry no meaning on their own: The label, not the treatment, tells people what an action does. Cost or consequence is communicated separately, never through the treatment. High contrast mode sets every importance and intelligence level to one style.

The treatments, activity states, human control, generated content, are defined in `direction-intelligence.md`, and Flux in `direction-motion.md`.

## Light and luminosity

Light is a signature Genesis material characteristic.

Use concentrated, diffused illumination rather than excessive glow or visible neon tubing.

Light may communicate:

- Interaction
- Focus
- Intelligence
- Activity
- Energy
- Depth

Ordinary controls may use vibrant blue-to-violet gradients, but should remain visually subordinate to hero intelligence.

Selected navigation should use a restrained illuminated or tinted surface without a decorative perimeter border.

Reserve stronger illumination for meaningful focal points.

Illumination responds to one element at a time, such as the action under the pointer. Do not make every interactive element glow at rest, and never light several elements at once.

## Motion

Genesis should feel alive.

Motion is an intrinsic part of the design language rather than an effect added after implementation.

Gradients may subtly evolve, light may travel along edges, and surfaces may respond to interaction.

Motion should feel organic, controlled, and computational.

Use motion to:

- Communicate ongoing work.
- Guide attention.
- Explain transitions.
- Reinforce spatial relationships.
- Acknowledge interaction.
- Reveal meaningful changes in state.

Active intelligence may exhibit slowly flowing gradients and shifting illumination. Flux, the branded motion language for active intelligence, is defined in `direction-motion.md`.

Avoid rapid pulses, repetitive bouncing, distracting loops, decorative background movement, and exaggerated transitions.

Respect reduced-motion preferences and provide equivalent static states.

## Controls

Controls should feel precision-engineered.

Use compact geometry, clear typography, deliberate spacing, and strong interaction hierarchy.

Support consistent states:

- Resting
- Hover
- Focus-visible
- Active
- Selected
- Disabled
- Loading

Primary actions may use vibrant gradient fills.

Secondary actions use quieter surface or outline treatments.

Tertiary actions minimize visual weight.

Intelligent controls use the contextual intelligence treatment where explicit identification is valuable.

Focus must remain clearly distinguishable from selection, activity, and intelligence.

## Data visualization

Data should feel computational, precise, and immediately readable.

Use Geist Mono for numerical information where appropriate.

Charts may use vibrant accents, gradient fills, and restrained illumination when these improve clarity and hierarchy.

Do not sacrifice meaningful scales, labels, comparison, or accessibility for visual effects.

Avoid decorative instrumentation and fabricated telemetry.

## Status and feedback

Feedback communicates meaningful outcomes and conditions.

Use consistent semantic colors, functional icons, and plain-language labels.

Status indicators are distinct from interactive controls.

Errors are actionable, direct, and free of humor.

Success, warning, failure, and progress should never depend on color alone.

## Voice

Plain language. Short sentences. Clear intent.

The product communicates with the confidence of a capable system, not the enthusiasm of a novelty assistant.

- Describe actions and outcomes.
- Avoid hype and unnecessary qualifiers.
- Avoid anthropomorphizing intelligence.
- Avoid first-person product voice.
- Do not joke at the user's expense.
- Do not use humor in errors.
- Use wit selectively where nothing is wrong.

Use consistent terminology across products and interfaces.

Refer to design foundations and values rather than tokens in design-system-facing language.

## Avoid

- Gaming aesthetics and fictional HUDs.
- Decorative sci-fi geometry.
- Angled navigation or structural lines.
- Eclipse, orbital, or planetary interface decorations.
- Glowing objects with no functional purpose.
- Decorative background light beams or ambient color blobs.
- Excessive glass and transparency.
- Iridescent plastic-like surfaces.
- Unnecessary cards and nested containers.
- Heavy borders and excessive dividers.
- Large radii and pill-shaped buttons, fields, and status indicators.
- Muted, generic enterprise aesthetics.
- Excessive neon or widespread glow.
- Gradients on large content areas.
- Futuristic novelty typefaces.
- Generic AI sparkles and magic metaphors.
- Motion without meaning.
- Meaning communicated through color, glow, or shadow alone.
- Raw color or size values in consuming applications.

## Design system pages

Develop coordinated visual pages rather than attempting to demonstrate the entire design system on one canvas.

| #   | Page                 | What it establishes                                                                |
| --- | -------------------- | ---------------------------------------------------------------------------------- |
| 01  | Foundations          | Color, typography, spacing, geometry, surfaces, elevation, intelligence treatments |
| 02  | Actions              | Buttons, links, action hierarchy                                                   |
| 03  | Inputs and selection | Forms, fields, toggles, selection                                                  |
| 04  | Intelligence         | Contextual and hero intelligence, autonomy, human control                          |
| 05  | Navigation           | Sidebars, tabs, breadcrumbs, menus                                                 |
| 06  | Feedback             | Status, notifications, progress, errors, empty states                              |
| 07  | Data                 | Tables, metrics, charts, technical information                                     |
| 08  | Layering             | Panels, dialogs, flyouts, functional glass                                         |
| 09  | Composition          | Layout, density, hierarchy, spatial relationships                                  |
| 10  | Motion and Flux      | Transitions, easing, durations, reduced motion, Flux                               |

Per-page direction lives beside this file: `direction-actions.md`, `direction-inputs.md`, `direction-intelligence.md`, `direction-navigation.md`, `direction-feedback.md`, `direction-data.md`, `direction-layering.md`, `direction-composition.md`, and `direction-motion.md`.

Each page should demonstrate the actual design language, including its spacing rhythm, rather than merely describe it.

Develop and validate every page in both light and dark modes.

The reference images are `assets/foundations-reference.webp`, `assets/actions-reference.webp`, `assets/inputs-reference.webp`, `assets/intelligence-reference.webp`, `assets/navigation-reference.webp`, `assets/feedback-reference.webp`, `assets/data-reference.webp`, `assets/layering-reference.webp`, `assets/composition-reference.webp`, and `assets/motion-reference.webp`. They are converted to HTML for the design system docs.

## Acceptance criteria

Genesis should be:

- Unmistakably futuristic without resembling a game.
- Professional enough for demanding enterprise environments.
- Premium without unnecessary ornamentation.
- Vibrant without being obnoxious.
- Intelligent without advertising intelligence everywhere.
- Alive without being distracting.
- Spacious without wasting valuable screen real estate.
- Distinctive without depending on branding.
- Consistent across light and dark modes.
- Accessible without aesthetic compromise.

If removing gradients and glow makes Genesis look generic, the underlying design needs further refinement.

If adding intelligence makes Genesis look like a gaming interface, the treatment needs further restraint.

The objective is not software that looks like it has AI.

The objective is software that feels intelligent.

## Validation and open decisions

The visual direction is established. Exact implementation values remain subject to refinement and accessibility validation.

Validate:

- Accessible color ramps and semantic color assignments.
- Light-mode expression of the visual language.
- Readability of lightweight Geist typography at different sizes.
- Shadow, elevation, and material values.
- Glass opacity, blur, contrast, and fallback behavior.
- Intelligence border widths, halo intensity, and gradient motion.
- Motion duration, easing, and reduced-motion alternatives.
- Heading accent-line frequency and treatment.
- Component sizing and density.
- Responsive layout behavior.

The Foundations page is the visual north star, not a pixel-exact implementation specification.

Open design questions:

- `OPEN:brand.mark`: Mark and wordmark artwork, deferred. Small mark direction: the Xe letters only, with no frame or atomic number, in light and dark variants. Xerilium identity assets live outside Genesis. Required: Legible at 16px, light and dark variants, clear space of half the mark height, minimum size 16px (mark) and 80px wide (wordmark). Owner: Creative direction. Spec: `FR:brand.mark` in design-system.
- `OPEN:imagery`: Imagery direction. Decide the style for illustration, photography, and empty-state art, and which part owns it. Owner: Creative direction.
- `OPEN:chart.usage`: Chart usage rules. Foundations define chart colors only. Decide when to use each chart type, and the rules for labels, legends, and axes. Owner: Creative direction.
- `OPEN:governance`: Design system governance. Decide who approves changes, how a product proposes a new value or pattern, and how releases ship. Owner: Design lead.
