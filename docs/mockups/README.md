# Component mockups

Static HTML mockups for ten base components. Open `index.html` in a browser: no build, no framework.

- `mockups.css` holds the foundations (`--gen-*` values for light and dark) and every component rule
- `mockups.js` holds the mode toggle and a few live interactions
- `shots/` holds a light and a dark screenshot of each component page
- Mode follows the `data-gen-mode` attribute; each page shows both modes side by side, and the page toggle changes only the page chrome
- Compact controls grow to 44px under `pointer: coarse`, and `forced-colors` swaps gradient edges for system borders
- Not covered: the high-contrast mode panel (`FR:color.contrast-mode`)
- Components read role values, with a few ramp values and local washes noted under Local values; icons are inline SVG (see Icons)
- Fonts load from jsDelivr (Geist Sans and Geist Mono, variable); see `THIRD_PARTY_NOTICES.md`
- The direction lives in `.xe/features/design-system/direction*.md`; the written specs win over these mockups

## Foundations used

- Type: Geist Sans at 200 to 600 (headings 300, controls 500) and Geist Mono for identifiers, times, counts, and shortcuts
- Radius: 0, 2, 4, and 8px; full radius only for radios, toggles, and filter pills
- Accents: Cyan `#00C8FF`, Blue `#3B7BFF`, Violet `#7A4DFF`, Orchid `#C64DFF` appear in rims, halos, and Flux only, never under text
- Text-bearing fills use `#0069CE`, `#4146D9`, and `#822AC2`; white labels pass 4.5:1 along the whole fill
- Information is a muted slate blue, never cyan
- Canvas is `#0B0F17` in dark mode and `#F6F8FB` in light mode
- Motion uses 100, 150, 200, 250, and 300ms with ease-out, ease-in, ease-in-out, and linear; reduced motion removes movement and keeps static states

## Icons

- Fluent System Icons, Regular weight, at 16px (controls, flags) and 20px (menu items, toasts)
- Inline SVG with `currentColor`, `aria-hidden="true"`, and the `.gen-icon` class for size
- Path data comes from the `@fluentui/svg-icons` package, except the plain document, add, and search shapes, which are drawn locally
- No sparkle or branded intelligence icons
- License MIT, (c) Microsoft Corporation; see `THIRD_PARTY_NOTICES.md`

## Button

- Pure CSS, no images: importance sets the fill, intelligence sets the rim, and size sets dimensions
- Sizes: Small 32, Medium 40, Large 48, Hero 56 (provisional); the Hero size is `gen-btn--xl`
- Primary uses the Actions fill gradient with a 1px border; secondary uses a subdued fill with a neutral border; tertiary has no fill or border
- Contextual (`gen-btn--ctx`) adds a 2px rim from cyan at top-left to magenta at bottom-right, drawn with `background: fill padding-box, rim border-box`
- Hero intelligence (`gen-btn--hero`) adds a blurred inner glow ring (`gen-btn__glow`) and an outer halo; tertiary actions never take either
- Destructive is an intent (`gen-btn--danger`) with its own primary, secondary, and tertiary ramp, and no intelligence
- Focus is a solid 2px neutral ring at a 2px offset; it never carries a halo or gradient
- Disabled is recessed with no gradient, glow, or motion; in progress keeps importance and shows a spinner, or Flux for intelligent work

## Input

- Opaque fill, flat 1px neutral border, 2px radius
- Focus draws a 2px neutral border with no offset and no size change; an invalid field keeps its border and adds a ring outside it
- Read-only keeps a readable value without an edit surface; disabled uses a desaturated slate fill
- Contextual intelligence uses a 1px gradient perimeter and an inline suggestion with Accept and Dismiss
- Checkbox, radio, toggle, slider, and progress fills use the Actions fill gradient; segmented controls and chips use a restrained tint

## Filters and tables

- Applied filters are tinted full-radius pills with a field, a value, and a close icon; Add filter is an outlined pill; Clear all is tertiary
- Tables are containerless: hairline row dividers, no outer border, no vertical gridlines, transparent resting rows
- Status is an icon and text, never a pill
- Numbers and identifiers use Geist Mono; numbers align to the end
- Selected rows use a cool tint and a leading indicator, not a gradient

## Split button

- Pairs one primary action with a menu trigger for related actions
- The trigger exposes `aria-haspopup="menu"` and `aria-expanded`, and has an accessible name
- Main and arrow parts have separate hover, focus, and active states
- Busy keeps the width, swaps the label for a 16px spinner, and disables the arrow
- Destructive split actions are not a standard variant

## Action menu

- Opens from a trigger and lists actions for one object, with optional shortcuts in Geist Mono
- Items use `menuitem`, `menuitemradio`, separators, and headings; items are 32px tall
- Live menus use roving tabindex: Arrow Down on the trigger opens, arrows, Home, and End move focus, Escape closes and returns focus, and an outside click or Tab closes
- Menus are L2 floating, solid by default, 4px radius, 2px item radius, and a neutral hairline
- `gen-menu--glass` is the opt-in glass material, with an opaque fallback
- Hover and keyboard highlight use a restrained tint; a checkmark marks the committed item

## Flag

- Marks status with an icon, a label, and a color; color never stands alone
- Kinds: success, information, warning, danger, neutral, and generated content
- Flags use a 2px radius and take no input, so they have no hover, focus, or active state
- Long labels truncate with an ellipsis and keep the full text in `title`
- Quiet flags (icon and label only) are the form used in rows and tables
- The generated-content flag uses the contextual 1px gradient perimeter, independent of status

## Toast and banner

- Toasts are L2 floating, solid, 4px radius, with a thin leading edge in the semantic color
- Success and information use `role="status"`; warning and danger use `role="alert"` and stay until closed
- Auto-close pauses on hover and focus; at most three toasts show at once
- Banners are edge-to-edge, tinted, and persist until the condition resolves
- Inline feedback is containerless; a tint and leading edge raise prominence

## List row

- Shows a title link, a mono id, a time, one quiet status, and one trailing action
- The title link covers the whole row; the trailing action stays separately focusable
- Rows are containerless with hairline dividers; hover uses a neutral tint, selected uses a cool tint, a leading bar, and a check
- Focus draws a 2px ring inside the row edge

## Head

- Shows breadcrumb, title, description, status, and actions for a page; a lighter form heads a section
- One primary action per head; the rest are secondary or links
- The contextual intelligence variant uses a restrained tint and a generated-content flag, never a gradient fill
- A disabled primary action states the reason next to it

## Local values

Every other value comes from the foundations spec. These stay local to the mockups:

- `--gen-size-row`: the 56px list row height
- `--gen-wash-hover`, `--gen-wash-active`, and `--gen-tint-selected`: neutral and cool washes for hover, press, and selection
- `--gen-btn-*` fills and `--gen-input-*` fills: composited button and input surfaces
- `--gen-halo-*`: the halo and glow tints for hero intelligence
- `--gen-shimmer`: the skeleton shimmer
- No mockup opens a modal, so the `--gen-color-surface-scrim` role is defined but unused
