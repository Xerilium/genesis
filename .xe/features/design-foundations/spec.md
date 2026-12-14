---
id: design-foundations
title: Design Foundations
description: Color, type, space, shape, elevation, icon, and gradient values for the Genesis look
dependencies:
  - design-system
---

<!-- markdownlint-disable single-title -->

# Feature: Design Foundations

## Purpose

Define the values that make Genesis look like Genesis: Deep neutrals, one precise brand blue, restrained gradients, mono data type, small corners, and hairline strokes. Ends at the values; motion and component use live elsewhere.

## Scenarios

### FR:color: Color

Product Designer needs one color system for light and dark so that every interface keeps its meaning and its contrast.

- **FR:color.ramps** (P1): Foundations MUST define ramp values for neutral, brand, violet, info, status, and chart colors
  - **FR:color.ramps.neutral** (P1): Neutral ramp MUST hold cool-tinted steps from white to near-black
    - Steps: 0 `#FFFFFF`, 50 `#F6F8FB`, 100 `#EEF1F6`, 150 `#E3E8F0`, 200 `#D2D9E4`, 300 `#B3BCCB`, 400 `#7A8599`, 500 `#5E6A7E`, 600 `#515C70`, 700 `#3B4455`, 800 `#272E3C`, 850 `#1C222E`, 900 `#131822`, 950 `#0B0F17`, 1000 `#05070B`
  - **FR:color.ramps.brand** (P1): Brand ramp MUST be one electric blue in 12 steps
    - Steps: 10 `#F2F6FF`, 20 `#E3ECFF`, 30 `#C7D9FF`, 40 `#A3BFFF`, 50 `#7A9FFF`, 60 `#5580FF`, 70 `#3A66F5`, 80 `#2B52D9`, 90 `#2243B0`, 100 `#1B368B`, 110 `#152A6B`, 120 `#0F1F4D`
  - **FR:color.ramps.accent** (P1): Accent ramp MUST be one violet, the far end of the accent gradient
    - Violet: 30 `#D9CCFD`, 50 `#A78BFA`, 60 `#8B6CF0`, 70 `#6D45E0`
  - **FR:color.ramps.info** (P1): Info ramp MUST be one cyan-teal hue at least 30 degrees of hue from brand 70
    - Info: Foreground light `#096075`, foreground dark `#4FD0E2`, background light `#E1F5F9`, background dark `#0A2A31`, border light `#0B7F93`, border dark `#1AA6BC`, contrast mode `#6FE6F5`
  - **FR:color.ramps.chart** (P2): Chart ramp MUST hold eight categorical colors in this order
    - Order: Blue `#3A66F5`, cyan `#0E8EA3`, teal `#1FA37A`, amber `#B07800`, orange `#E8702A`, red `#D6455D`, pulse `#C23AA6`, slate `#5E6A7E`
  - **FR:color.ramps.status** (P1): Status ramp MUST hold fixed values that the role maps alias
    - Success: Foreground light `#137A4B`, foreground dark `#3DD68C`, background light `#E6F5EE`, background dark `#0F2A20`, border `#2E9C6A`
    - Warning: Foreground light `#8A5A00`, foreground dark `#FFB547`, background light `#FFF3DB`, background dark `#33260A`, border `#B87A00`
    - Danger: Foreground light `#C4263A`, foreground dark `#FF6B7A`, background light `#FDE8EB`, background dark `#3A1319`, border `#D9596B`
  - **FR:color.ramps.mode** (P1): Foundations MUST define dark chart values as named ramp values that the role maps alias
    - Dark chart: `#7A9FFF`, `#4FD0E2`, `#3DD6A0`, `#E0A100`, `#FF9255`, `#FF6B7A`, `#E46FCB`, `#9AA5B8`
    - Contrast mode: Roles take literals from the contrast mode map, not ramp steps
- **FR:color.roles** (P1): Foundations MUST define role values in these groups
  - **FR:color.roles.surface** (P1): Surface roles MUST be canvas, base, raised, sunken, overlay, inverse, and scrim
  - **FR:color.roles.text** (P1): Text roles MUST be primary, secondary, tertiary, disabled, inverse, link, and on-brand
  - **FR:color.roles.border** (P1): Border roles MUST be subtle, default, strong, and focus
  - **FR:color.roles.brand** (P1): Brand roles MUST be background, foreground, and tint, each with hover and pressed states
  - **FR:color.roles.status** (P1): Status roles MUST be success, warning, danger, and info, each with foreground, background, and border
    - **FR:color.roles.status.icon** (P1): Foundations MUST color each status icon with its status foreground value
      > - @req FR:color.contrast.nontext
  - **FR:color.roles.ai** (P2): AI roles MUST be stroke, glow, and tint
  - **FR:color.roles.chart** (P2): Chart roles MUST be series 1 to 8, grid, and axis
- **FR:color.light** (P1): Light mode MUST map every role to the ramps as follows
  - Surface: Canvas neutral 50, base 0, raised 0, sunken 100, overlay 0, inverse 900
  - Text: Primary 950, secondary 600, tertiary 500, disabled 400, inverse 0, link brand 80, on-brand 0
  - Border: Subtle 150, default 200, strong 400, focus brand 70
  - Brand: Background 80, hover 90, pressed 100; foreground 90, hover 100, pressed 110; tint 10, hover 20, pressed 30
  - Status: Foreground, background, and border alias the light values of the status and info ramps
  - AI: Stroke accent gradient, glow violet 60 at 24%, tint brand 20
  - Chart: Series 1 to 8 as the chart ramp, grid neutral 150, axis neutral 500
- **FR:color.dark** (P1): Dark mode MUST map every role to the ramps as follows
  - Surface: Canvas neutral 950, base 900, raised 850, sunken 1000, overlay 800, inverse 50
  - Text: Primary 50, secondary 200, tertiary 300, disabled 500, inverse 950, link brand 40, on-brand 1000
  - Border: Subtle 800, default 700, strong 400, focus brand 50
  - Brand: Background 50, hover 40, pressed 30; foreground 40, hover 30, pressed 20; tint 120, hover 110, pressed 100
  - Status: Foreground, background, and border alias the dark values of the status and info ramps
  - AI: Stroke accent gradient, glow violet 60 at 24%, tint brand 120
  - Chart: Series 1 to 8 are blue `#7A9FFF`, cyan `#4FD0E2`, teal `#3DD6A0`, amber `#E0A100`, orange `#FF9255`, red `#FF6B7A`, pulse `#E46FCB`, slate `#9AA5B8`; grid neutral 800, axis neutral 300
- **FR:color.contrast-mode** (P1): Contrast mode MUST map every role to these values
  - Surface: Canvas, base, raised, sunken, and overlay `#000000`; inverse `#FFFFFF`
  - Text: Primary `#FFFFFF`, secondary `#E6E6E6`, tertiary `#CCCCCC`, disabled `#8C8C8C`, inverse `#000000`, link `#7FB2FF`, on-brand `#000000`
  - Border: Subtle `#B3B3B3`, default `#FFFFFF`, strong `#FFFFFF`, focus `#FFD400`
  - Brand: Background `#FFFFFF`, hover `#E6E6E6`, pressed `#CCCCCC`; foreground `#7FB2FF`, hover `#8DB5FF`, pressed `#A3C4FF`; tint `#000000` with a 2px border
  - Status foreground and border: Success `#5CFFA8`, warning `#FFD166`, danger `#FF8A94`, info `#6FE6F5`; status background `#000000`
  - AI: Stroke solid `#FFFFFF` at 2px, no glow, tint `#000000`
  - Chart: Series 1 to 8 are `#8DB5FF`, `#4FE3F5`, `#5CFFA8`, `#FFD166`, `#FFA066`, `#FF8A94`, `#FF8AE6`, `#C8D0DC`; grid `#666666`, axis `#FFFFFF`
- **FR:color.contrast** (P1): Foundations MUST give every text and surface pair 4.5:1 or more
  - **FR:color.contrast.nontext** (P1): Foundations MUST give every control, icon, and data mark 3:1 or more against its surface
  - **FR:color.contrast.decor** (P2): Foundations MAY draw decorative borders and chart grid below 3:1
    - **FR:color.contrast.decor.default** (P2): Foundations MUST use the subtle and default borders and the grid for decoration only
  - **FR:color.contrast.disabled** (P2): Disabled text MAY fall under 4.5:1
    - **FR:color.contrast.disabled.default** (P2): Disabled text MUST use neutral 400 in light, neutral 500 in dark, and `#8C8C8C` in contrast mode
  - **FR:color.contrast.chart-surface** (P2): Light mode MUST draw chart series on base or raised surfaces only
  - **FR:color.contrast.boundary** (P1): Controls MUST use the strong border, not the default border, as the visible boundary
  - **FR:color.contrast.chart-dark** (P2): Dark mode MUST lift each chart color to 3:1 or more on the raised surface
- **FR:color.status-redundancy** (P1): Foundations MUST pair every status color with an icon and a label
- **FR:color.chart-redundancy** (P2): Foundations MUST pair every chart color with a shape, pattern, or direct label

### FR:type: Type

Product Designer needs one type system so that text reads well, in every language, at every density.

- **FR:type.families** (P1): Foundations MUST define two families: Geist Sans for text and Geist Mono for data
  - **FR:type.families.fallback** (P2): Foundations MUST list system fonts after each family: `system-ui`, `Segoe UI`, `Roboto`, `sans-serif`; and `ui-monospace`, `Cascadia Code`, `monospace`
  - **FR:type.families.license** (P2): Foundations MUST use only families under the SIL Open Font License, self-hosted and subset
  - **FR:type.families.script** (P3): Foundations MUST name a system fallback for each script that the families lack
- **FR:type.scale** (P1): Foundations MUST define this scale as size/line-height in px
  - caption 12/16, body 14/20, body-large 16/24, subtitle 16/22, title-3 20/28, title-2 24/32, title-1 28/36, title-large 32/40, display 40/52, hero 56/64
  - Data styles: Data-small 12/16 and data 13/20, both in mono
- **FR:type.weights** (P1): Foundations MUST use weight 400 for text and 600 for emphasis, and nothing else
- **FR:type.tracking** (P3): Foundations MUST set tracking to -0.02em from 40px up, +0.06em for uppercase labels, and 0 otherwise
- **FR:type.minimum** (P1): Foundations MUST NOT set text below 12px
- **FR:type.base** (P2): Foundations MUST set 14px as the product base and 16px as the reading base
- **FR:type.mono** (P1): Foundations MUST set ids, code, metrics, timestamps, and terminal text in mono
  - **FR:type.mono.numerals** (P2): Foundations MUST use tabular numerals for every column and metric
- **FR:type.measure** (P3): Foundations MUST cap reading lines at 72 characters
- **FR:type.relative** (P1): Foundations MUST define sizes in rem
  - **FR:type.relative.scale** (P1): Text MUST scale with the user setting
- **FR:type.case** (P3): Foundations MUST use sentence case for all text, with uppercase only in small labels

### FR:space: Space, grid, and density

Product Engineer needs one spacing grid and one set of size classes so that layouts line up and adapt.

- **FR:space.grid** (P1): Foundations MUST build all space on a 4px grid
- **FR:space.scale** (P1): Foundations MUST define the space scale in px
  - 0 0, 0.5 2, 1 4, 2 8, 3 12, 4 16, 5 20, 6 24, 8 32, 10 40, 12 48, 16 64
- **FR:space.size-classes** (P1): Foundations MUST define five size classes by viewport width
  - small below 640, medium 640 to 1007, large 1008 to 1365, x-large 1366 to 1919, xx-large 1920 and up
- **FR:space.columns** (P2): Foundations MUST set a 12-column grid with margin and gutter by size class
  - small margin 16 gutter 16; medium 24 and 16; large and above 32 and 24
- **FR:space.max-width** (P3): Foundations MUST cap app content at 1280px and reading content at 680px
- **FR:space.density** (P1): Foundations MUST define three densities by control height
  - compact 32, default 40, comfortable 48
  - **FR:space.density.floor** (P1): Controls MUST be 40px or taller at Medium and Large sizes
  - **FR:space.density.small** (P2): Controls MAY be 32px at Small size in dense data views on fine pointers
  - **FR:space.density.compact** (P2): Foundations MUST limit compact to dense data views on fine pointers
    - **FR:space.density.compact.coarse** (P2): Foundations MUST use default density in place of compact on coarse pointers
- **FR:space.gap** (P1): Foundations MUST keep 12px or more between adjacent interactive targets
  - **FR:space.gap.focus** (P2): The gap MUST keep neighbor rings apart
    - **FR:space.gap.focus.glow** (P2): Neighbor glows MAY overlap
  - **FR:space.gap.joined** (P2): Parts of one joined control, such as a split button, MAY touch
- **FR:space.icon-gap** (P1): Foundations MUST set an 8px gap between an icon and its label
- **FR:space.target** (P1): Foundations MUST set every touch target to 44px or more on coarse pointers, whatever the density
  - Coarse pointer: The primary input reports a coarse pointer. A hybrid device follows its primary input
  - Control height on coarse pointers: The larger of the density height and 44px. A fine pointer keeps the density height
  - **FR:space.target.minimum** (P1): Foundations MUST NOT set any target below 24px by 24px on any pointer
    - **FR:space.target.minimum.fine** (P1): A fine pointer MAY use targets from 24px up where density allows
  - **FR:space.target.inline** (P2): Foundations MUST exempt a link inside a sentence from the target sizes
- **FR:space.logical** (P2): Foundations MUST define space with logical properties (start, end) and not left and right

### FR:shape: Shape, stroke, and elevation

Product Designer needs small corners, hairlines, and shallow depth so that the surface looks precise and not soft.

- **FR:shape.radius** (P1): Foundations MUST define radii in px
  - none 0, sm 2, md 4, lg 6, xl 8, full 9999
  - **FR:shape.radius.use** (P2): Foundations MUST assign md to controls, lg to cards and menus, xl to dialogs, and full to avatars and tags
  - **FR:shape.radius.cap** (P2): Foundations MUST NOT set any radius above 8px except full
- **FR:shape.stroke** (P1): Foundations MUST define stroke widths of 1px for hairline and 2px for strong
- **FR:shape.focus** (P1): Foundations MUST define the focus ring as a 2px outline with a 2px offset and a soft glow
  - **FR:shape.focus.inset** (P1): An inset ring MUST keep 3:1 against the control fill
    - **FR:shape.focus.inset.filled** (P1): An inset ring MUST use the on-brand text color on a filled control
  - **FR:shape.focus.glow** (P2): The glow MUST be a 4px halo in the focus color at 22% alpha in light and 30% in dark
    - **FR:shape.focus.glow.ring** (P2): The glow MUST NOT count toward the 3:1 contrast of the ring
    - **FR:shape.focus.glow.contrast** (P1): Foundations MUST remove the glow in contrast mode and forced colors and keep the solid ring
  - **FR:shape.focus.contrast** (P1): Focus ring MUST keep 3:1 against the surface behind it, with a 2px gap that separates it from the control
  - **FR:shape.focus.color** (P2): Focus ring MUST use brand 70 in light and brand 50 in dark, except inset on a fill
    > - @req FR:shape.focus.inset.filled
- **FR:shape.elevation** (P1): Foundations MUST define five elevation levels
  - 0 flat: Hairline only. 1 raised, for cards: `0 1px 2px` at 8% neutral 950. 2 menus: `0 4px 12px` at 12%. 3 dialogs: `0 8px 24px` at 16%. 4 toasts and popovers: `0 16px 40px` at 20%
  - **FR:shape.elevation.dark** (P2): Foundations MUST show depth in dark mode with lighter surfaces and a 1px top highlight, and with weaker shadows
  - **FR:shape.elevation.separation** (P2): Foundations MUST pair every shadow with a hairline border
  - **FR:shape.elevation.contrast** (P1): Foundations MUST draw no shadows in contrast mode
- **FR:shape.tier** (P1): Foundations MUST group surfaces into three tiers: Resting, raised, and floating
  - Resting: Page and in-flow content on canvas, base, or sunken, with a hairline and no shadow. Raised: Cards and rows on the raised surface, with elevation 1. Floating: Menus, popovers, toasts, and dialogs on the overlay surface, with elevation 2 to 4
  - **FR:shape.tier.light** (P1): Light mode MUST separate tiers with the elevation shadow and a hairline
  - **FR:shape.tier.dark** (P1): Dark mode MUST separate tiers with lighter surfaces, a 1px top highlight at 8% white, and the weaker elevation shadow
    > - @req FR:shape.elevation.dark
  - **FR:shape.tier.edge** (P1): Floating layers MUST draw a luminous hairline in place of the default border
    - Edge: A 1px stroke from brand to violet at 160 degrees, with a neutral middle stop that keeps the edge quiet
    - Light: Brand 70 at 38%, neutral 950 at 10% at 45%, violet 60 at 34%. Dark: Brand 40 at 48%, white at 8% at 45%, violet 50 at 42%
    - **FR:shape.tier.edge.stops** (P1): The edge MUST use its own three stops, separate from the accent gradient fill
      > - @req FR:gradient.defined
    - **FR:shape.tier.edge.count** (P1): Foundations MUST NOT count the edge as a second gradient
    - **FR:shape.tier.edge.solid** (P1): The edge MUST fall back to a solid 2px default border in contrast mode and in forced colors
    - **FR:shape.tier.edge.ai** (P2): A floating layer in an AI state MUST draw the AI stroke in place of the edge
  - **FR:shape.tier.blur** (P2): Floating layers MAY blur the content behind them with a 16px backdrop blur and 1.4 saturation
    - Glass surface: Overlay at 94% alpha in light and 92% in dark, raised until every text role keeps 4.5:1
    - **FR:shape.tier.blur.default** (P2): Floating layers MUST NOT blur by default
    - **FR:shape.tier.blur.fallback** (P1): A floating layer MUST use the solid overlay surface when blur is unavailable, in contrast mode, or with reduced transparency
    - **FR:shape.tier.blur.contrast** (P1): Text on a glass surface MUST keep 4.5:1 over the worst content behind it
- **FR:shape.keycap** (P2): Foundations MUST define a keycap for keyboard hints
  - Keycap: 20px minimum width, 4px inline padding, the data-small type style (mono 12/16), 4px radius, sunken surface, secondary text, a 1px default border, and a 2px bottom border in the default border color. Disabled uses the subtle border and disabled text
  - **FR:shape.keycap.forced** (P2): A keycap MUST keep its border and drop its fill in forced colors
- **FR:shape.scrim** (P1): Foundations MUST dim the page behind a modal with a scrim
  - Scrim: Neutral 950 at 40% in light and neutral 1000 at 60% in dark
  - **FR:shape.scrim.contrast** (P1): Foundations MUST set the scrim to `#000000` at 70% in contrast mode
- **FR:shape.scrim.role** (P2): Foundations MUST expose the scrim as the surface role `scrim`, with light, dark, and contrast mode values
- **FR:shape.layers** (P2): Foundations MUST define the z-order by name
  - base 0, sticky 100, nav 200, dropdown 300, scrim 400, modal 500, popover 600, toast 700, tooltip 800

### FR:icon: Icons and terminal glyphs

Product Designer needs one icon style so that every interface draws the same symbols.

- **FR:icon.style** (P1): Foundations MUST draw icons as Fluent System Icons (MIT license) in the Regular weight
  - **FR:icon.style.filled** (P1): Foundations MUST use the Filled variant for selected and active icons
  - **FR:icon.style.fallback** (P2): An icon with no Filled variant MUST stay Regular
  - **FR:icon.style.source** (P2): Foundations MUST keep icon path data unchanged from the official package and keep the license notice with it
- **FR:icon.sizes** (P2): Foundations MUST define icon sizes of 16 and 20px, plus 24px for empty states and large surfaces
  - **FR:icon.sizes.use** (P2): Foundations MUST assign 16px to controls and flags, and 20px to menu items and toasts
- **FR:icon.color** (P1): Foundations MUST color icons with the current text color (`currentColor`)
- **FR:icon.align** (P2): Foundations MUST align icons optically to the label: Centered on the first line's x-height box
- **FR:icon.label** (P1): Foundations MUST give every icon a text label nearby or an accessible name
- **FR:icon.glyphs** (P2): Foundations MUST define a terminal glyph for each status with a plain-ASCII fallback
  - success `✔` / `ok`, error `✖` / `x`, warning `▲` / `!`, info `●` / `i`, pending `○` / `-`, running `◐` / `*`, ai `✦` / `~`, arrow `→` / `->`
- **FR:icon.mirror** (P2): Foundations MUST mirror directional icons in right-to-left text
  - Mirror: Arrows, chevrons, back, forward, list indents, and progress direction. Keep: Media controls, clocks, check marks, logos, and numerals

### FR:gradient: Gradient, glow, and AI look

Product Designer needs gradients with firm rules so that they stay restrained and mark meaning.

- **FR:gradient.defined** (P1): Foundations MUST define one accent gradient with two color stops, from brand to violet, at 135 degrees
  - Light: Brand 80 to violet 70. Dark: Brand 50 to violet 50. Both stops keep 4.5:1 against the on-brand text color
  - **FR:gradient.defined.states** (P1): Hover and pressed fills MUST move only the brand stop, to the brand hover and pressed roles
  - **FR:gradient.defined.forms** (P1): Foundations MUST draw the gradient in these forms only: Fill, stroke, bar, and tint
  - **FR:gradient.defined.wash** (P2): Foundations MUST define a wash as the brand tint at 8% alpha, fading to transparent
    - **FR:gradient.defined.wash.selected** (P2): Foundations MUST define a selected wash at 10% alpha, fading across 70% of the width
- **FR:gradient.where** (P1): Foundations MUST limit the gradient to these uses
  - Primary action fill, AI stroke, AI draft wash, accent bar on a selected pill or row, luminous edge of floating layers, and page wash
- **FR:gradient.form** (P1): Foundations MUST use gradient strokes, bars, or tints before a solid fill
  - **FR:gradient.form.stroke** (P1): Foundations MUST draw a gradient stroke at 1px to 2px
  - **FR:gradient.form.tint** (P1): Foundations MUST draw a gradient tint under 12% alpha
  - **FR:gradient.form.bar** (P1): Foundations MUST draw a gradient bar at 2px to 4px wide
- **FR:gradient.count** (P1): Foundations MUST allow one gradient fill per view
  - **FR:gradient.count.wash** (P1): Foundations MUST NOT count a wash, stroke, or bar as a gradient fill
- **FR:gradient.area** (P1): Foundations MUST NOT fill a gradient on large areas
  - **FR:gradient.area.limit** (P1): A gradient fill MUST stay on a primary action
- **FR:gradient.text** (P1): Foundations MUST NOT color text with a gradient
  - **FR:gradient.text.contrast** (P1): Text on a gradient fill MUST keep 4.5:1 against the worst stop in every state, including hover and pressed
- **FR:gradient.meaning** (P1): Foundations MUST NOT use a gradient as the only carrier of meaning
- **FR:gradient.glow** (P1): Foundations MUST define the AI glow as a 1px accent gradient stroke plus a 16px blur at 24% violet 60
  - **FR:gradient.glow.cap** (P2): Foundations MUST NOT set a glow above 24px blur or 30% alpha
  - **FR:gradient.glow.only** (P1): Foundations MUST NOT put a glow on anything that is not AI state, except the focus glow
- **FR:gradient.contrast** (P2): Foundations MUST remove gradients and glow in contrast mode
  > - @req FR:shape.tier.edge.solid
  - **FR:gradient.contrast.stroke** (P2): Contrast mode MUST draw a solid 2px stroke in place of a gradient stroke

### FR:mirror: Right-to-left

Product Engineer needs layout rules for right-to-left so that every language gets the same product.

- **FR:mirror.layout** (P2): Foundations MUST mirror layout in right-to-left text
  > - @req FR:space.logical
  > - @req FR:icon.mirror
- **FR:mirror.data** (P3): Foundations MUST NOT mirror numerals, logos, or time axes in charts
- **FR:mirror.type** (P3): Foundations MUST NOT apply tracking or italics to scripts that do not use them

### Non-functional Requirements

- **NFR:foundations.pairs** (P1): Tests MUST check every text and surface role pair in light, dark, and contrast modes
- **NFR:foundations.names** (P2): Tests MUST fail when a foundation value name changes
- **NFR:foundations.chart** (P3): Chart colors MUST stay distinct under deuteranopia, protanopia, and tritanopia simulation
- **NFR:foundations.font-size** (P4): Font files for the first view MUST stay under 100 KB

## Data Model

None

## Architecture Constraints

- Decision: Genesis defines its own structure (ramps, roles, size classes), drawn from proven systems. Genesis sets control heights and adds mono data type, AI glow, and deep neutrals.
- Decision: A cool-tinted neutral ramp. Pure grays look flat; a blue tint gives the technical edge without color noise.
- Decision: One brand blue, with one restrained blue-to-violet accent gradient. Two stops and small areas keep it precise; the gradient never colors text or fills large areas.
- Decision: Weights 400 and 600 only. Fewer weights make a calmer page and smaller files.
- Decision: Geist Sans and Geist Mono. Both are open license (SIL OFL), have a variable weight range of 100 to 900, a technical and contemporary look, and tabular numerals. Readability at 12 to 14px is the first test. Fall back to Segoe UI and system fonts, and to platform monospace fonts.
- Decision: Radii cap at 8px. Larger corners look toy-like.

## External Dependencies

Geist Sans, Geist Mono, and Fluent System Icons, all under open licenses.
