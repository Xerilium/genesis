---
id: react
title: React Package
description: The @xerilium/genesis-react package: components, gen-* CSS, modes, fonts, stable contract, compatibility policy
dependencies:
  - design-foundations
  - design-inclusion
  - design-interaction
  - design-system
  - design-themes
---

<!-- markdownlint-disable single-title -->

# Feature: React Package

## Purpose

Give React products the Genesis look as one installable package: components, the CSS they render, and the foundations values. The package owns what it promises to keep stable. It ends at the package; products compose their own screens.

## Scenarios

### FR:package: Install and import

Product Engineer needs to install one package and import its components and CSS so that a product shows the Genesis look.

- **FR:package.@npm** (P1): Interface: npm package `@xerilium/genesis-react`, published with public access
- **FR:package.@esm** (P1): Interface: ES module export `.` with the components and their prop types
- **FR:package.@css** (P1): Interface: CSS export `./css`, the full stylesheet with font files beside it
- **FR:package.@asset** (P2): Interface: Release asset `genesis.css`, one stylesheet with the fonts embedded
- **FR:package.input** (P1): Product — imports `@xerilium/genesis-react/css` once and components from `@xerilium/genesis-react`
- **FR:package.peers** (P1): Package MUST accept React 18.2 and later and React 19 as peer dependencies
- **FR:package.types** (P1): Package MUST ship type declarations for every component and prop
- **FR:package.sideeffects** (P3): Package MUST mark only its CSS files as having side effects
- **FR:package.notices** (P2): Package MUST ship the license and the third-party notices for icons and fonts
- **FR:package.output** (P1): Styled components and the `--gen-*` values in the product

### FR:components: Components

Product Engineer needs typed components so that every product builds the same controls without writing CSS.

- **FR:components.set** (P1): Package MUST export Button, SplitButton, Input, TextField, Menu, MenuItem, MenuSeparator, Toast, FilterPill, Flag, Head, List, ListRow, and Icon
- **FR:components.classes** (P1): Each component MUST render the `gen-*` classes that its props select
  > - @req FR:design-foundations/shape
- **FR:components.passthrough** (P2): Each component MUST pass through the native attributes of its root element
- **FR:components.ref** (P2): Button, Input, TextField, and MenuItem MUST forward a ref to the native element
- **FR:components.button** (P1): Button MUST accept these props
  - **FR:components.button.importance** (P1): Button MUST accept `importance` as `primary`, `secondary` (default), or `tertiary`
  - **FR:components.button.intent** (P1): Button MUST accept `intent` as `default` or `danger`
  - **FR:components.button.intelligence** (P1): Button MUST accept `intelligence` as `none` (default), `contextual`, or `hero`
    > - @req FR:design-foundations/gradient
  - **FR:components.button.size** (P1): Button MUST accept `size` as `small` (32px), `medium` (40px, default), `large` (48px), or `hero` (56px)
  - **FR:components.button.presentation** (P1): Button MUST accept `presentation` as `default` or `icon`
  - **FR:components.button.slots** (P2): Button MUST accept `icon` and `iconEnd` content beside the label
  - **FR:components.button.busy** (P1): Button MUST accept `busy` and `disabled` as booleans
- **FR:components.split** (P2): SplitButton MUST accept `importance`, `size`, `onClick`, `menu`, `menuLabel`, `disabled`, `open`, `defaultOpen`, and `onOpenChange`
- **FR:components.field** (P1): Input and TextField MUST accept these props
  - **FR:components.field.state** (P1): Input MUST accept `state` as `default`, `warning`, or `error`
  - **FR:components.field.mono** (P2): Input MUST accept `mono` to show data text in the mono font
  - **FR:components.field.intelligence** (P2): Input MUST accept `intelligence` as `none` or `contextual`
  - **FR:components.field.field** (P1): TextField MUST accept `label` and `help` in addition
- **FR:components.menu** (P1): Menu, MenuItem, and MenuSeparator MUST accept these props
  - **FR:components.menu.menu** (P1): Menu MUST accept `label`, `trigger`, `glass`, `open`, `defaultOpen`, and `onOpenChange`
  - **FR:components.menu.item** (P1): MenuItem MUST accept `onSelect`, `icon`, `shortcut`, `danger`, `disabled`, and `checked`
  - **FR:components.menu.trigger** (P1): Menu MUST pass the trigger wiring to the `trigger` render function
- **FR:components.toast** (P1): Toast MUST accept `status` as `neutral` (default), `success`, `info`, `warning`, or `danger`, plus `title`, `actions`, `onDismiss`, `duration`, and `dismissLabel`
- **FR:components.pill** (P2): FilterPill MUST accept toggle props `pressed`, `count`, and `disabled`, or applied props `field`, `onRemove`, `onEdit`, `editLabel`, and `removeLabel`
- **FR:components.flag** (P2): Flag MUST accept these props
  - **FR:components.flag.status** (P2): Flag MUST accept `status` as `neutral` (default), `success`, `info`, `warning`, `danger`, or `intelligence`
  - **FR:components.flag.size** (P2): Flag MUST accept `size` as `default` or `compact`
  - **FR:components.flag.emphasis** (P2): Flag MUST accept `emphasis` as `default` or `quiet`
  - **FR:components.flag.icon** (P3): Flag MUST accept `icon` to replace the icon of its status
  - **FR:components.flag.static** (P2): Flag MUST render a non-interactive element with an icon and a text label
- **FR:components.head** (P2): Head MUST accept `title`, `level`, `variant`, `breadcrumb`, `actions`, `description`, `meta`, `intelligence`, `state`, `error`, `loadingLabel`, and `breadcrumbLabel`
  - **FR:components.head.variant** (P2): Head MUST accept `variant` as `page` (default) or `section`
  - **FR:components.head.intelligence** (P2): Head MUST accept `intelligence` as `none` (default) or `contextual`
  - **FR:components.head.state** (P2): Head MUST accept `state` as `default`, `loading`, or `error`
  - **FR:components.head.breadcrumb** (P2): Head MUST render `breadcrumb` as links with the last item as the current page
  - **FR:components.head.level** (P2): Head MUST render its title as a heading at `level`, 1 by default for a page head and 2 for a section head
- **FR:components.list** (P2): List and ListRow MUST accept `title`, `href`, `onClick`, `meta`, `trailing`, `selected`, `disabled`, `intelligence`, `state`, `selectedLabel`, `loadingLabel`, and `leading`
  - **FR:components.list.state** (P2): ListRow MUST accept `state` as `default`, `loading`, or `error`
  - **FR:components.list.element** (P2): ListRow MUST render a link when `href` is set and a button when only `onClick` is set
- **FR:components.icon** (P2): Icon MUST accept `path` as SVG path data and `size` as 16, 20, or 24
  - **FR:components.icon.decorative** (P1): Icon MUST hide itself from assistive technology unless it has an `aria-label`
- **FR:components.strings** (P3): Each component MUST take its built-in strings as props with an English default
  > - @req FR:design-content/translate

### FR:css: CSS only

Product Engineer needs to use the styles without React so that any stack gets the same look.

- **FR:css.markup** (P1): Stylesheet MUST style the documented `gen-*` markup with no JavaScript
- **FR:css.prefix** (P1): Stylesheet MUST prefix every class with `gen-` and every value with `--gen-`
  > - @req FR:design-system/values.@css
- **FR:css.states** (P3): Stylesheet MUST render a state for reference through the classes `is-hover`, `is-active`, `is-focus`, `is-selected`, and `is-disabled`
- **FR:css.focusable** (P1): Stylesheet MUST show the focus ring on any element with `gen-focusable` on `:focus-visible` only
- **FR:css.roles** (P1): Component rules MUST read role values only
  > - @req FR:design-system/contract.roles
- **FR:css.output** (P1): `genesis.css` — one stylesheet, no network requests for fonts

### FR:modes: Modes

Product Engineer needs light and dark modes so that every person reads the product in their setting.

- **FR:modes.@attr** (P1): Interface: `data-gen-mode` attribute on any element
  > - @req FR:design-system/contract.mode
- **FR:modes.input** (P1): Mode (string) — `light`, `dark`, `contrast`, or `auto`
- **FR:modes.scope** (P1): Stylesheet MUST apply a mode to the element that carries the attribute and its descendants
  > - @req FR:design-themes/mode.scope
- **FR:modes.switch** (P1): Stylesheet MUST switch every role value with the attribute and no reload
  > - @req FR:design-themes/mode.switch
- **FR:modes.base** (P2): Stylesheet MUST set canvas, text color, font, and size on any element with the attribute
- **FR:modes.contrast** (P3): Stylesheet SHOULD define a `contrast` mode with the values the themes feature sets
  > - @req FR:design-themes/mode.contrast
- **FR:modes.auto** (P3): Stylesheet SHOULD resolve `auto` in the order the themes feature sets
  > - @req FR:design-themes/mode.auto

### FR:fonts: Fonts

Product Engineer needs the fonts to ship with the styles so that text renders the same with no network call.

- **FR:fonts.family** (P1): Stylesheet MUST ship Geist Sans for text and Geist Mono for data
  > - @req FR:design-foundations/type
- **FR:fonts.variable** (P2): Stylesheet MUST ship both families as variable fonts
- **FR:fonts.split** (P2): `./css` MUST load font files from a `fonts` folder beside the stylesheet by relative URL
- **FR:fonts.embed** (P2): `genesis.css` release asset MUST embed the font files as data
- **FR:fonts.network** (P1): Stylesheet MUST NOT request fonts from a third-party host

### FR:access: Accessible behavior

Product Engineer needs components that meet the access rules so that every person and agent can use the product.

- **FR:access.focus** (P1): Action controls MUST show a 2px solid neutral focus ring at a 2px offset on `:focus-visible`
  > - @req FR:design-inclusion/keyboard
- **FR:access.inert** (P1): Button MUST stay focusable and set `aria-disabled` when disabled
  - **FR:access.inert.busy** (P1): Button MUST set `aria-busy` and ignore activation when busy
- **FR:access.name** (P1): Button MUST require `aria-label` when it uses the icon presentation
  > - @req FR:design-inclusion/reader
- **FR:access.menu** (P1): Menu trigger MUST carry `aria-haspopup="menu"`, `aria-expanded`, and `aria-controls`
  - **FR:access.menu.keys** (P1): Menu MUST move focus with ArrowUp, ArrowDown, Home, and End
  - **FR:access.menu.opening** (P1): Menu trigger MUST open the menu on ArrowUp and ArrowDown
  - **FR:access.menu.close** (P1): Menu MUST close on Escape, return focus to the trigger, and close on Tab
  - **FR:access.menu.outside** (P2): Menu MUST close on a press outside it
  - **FR:access.menu.roles** (P1): MenuItem MUST use role `menuitem`, or `menuitemcheckbox` with `aria-checked` when `checked` is set
- **FR:access.toast** (P1): Toast MUST use role `alert` for `danger` and role `status` for every other status
  - **FR:access.toast.pause** (P2): Toast MUST pause auto-dismiss while hovered or focused
- **FR:access.pill** (P2): FilterPill MUST set `aria-pressed` on a toggle pill
  - **FR:access.pill.names** (P2): Applied FilterPill MUST name its edit and remove buttons with the field
- **FR:access.field** (P1): TextField MUST link the label, and the help text through `aria-describedby`
  - **FR:access.field.error** (P1): Input MUST set `aria-invalid` when `state` is `error`
- **FR:access.flag** (P2): Flag MUST carry its meaning in its icon and label, never in color alone
  > - @req FR:design-inclusion/wcag.color
- **FR:access.head** (P2): Head MUST name its breadcrumb navigation, mark the current page with `aria-current="page"`, set `aria-busy` while loading, and announce an error with role `alert`
- **FR:access.row** (P2): ListRow MUST announce a selected row and a loading row to screen readers
- **FR:access.motion** (P1): Stylesheet MUST remove nonessential movement under reduced motion and keep static states
  > - @req FR:design-inclusion/motion
- **FR:access.touch** (P1): Stylesheet MUST grow compact controls to a 44px target under a coarse pointer
  > - @req FR:design-inclusion/wcag
- **FR:access.forced** (P1): Stylesheet MUST swap gradient edges for system colors under forced colors
  > - @req FR:design-inclusion/forced

### FR:contract: Stable contract

Product Engineer needs to know what the package promises so that an upgrade never breaks a product silently.

- **FR:contract.surface** (P1): Package MUST treat exactly three surfaces as stable: `--gen-*` values, `gen-*` classes, and component props
  - **FR:contract.surface.values** (P1): Stable values MUST include each `--gen-*` name and its role, not its literal value
    > - @req FR:design-system/values.pin
  - **FR:contract.surface.classes** (P1): Stable classes MUST include every `gen-*` class that the documented markup uses
  - **FR:contract.surface.props** (P1): Stable props MUST include every prop name, allowed value, and default of an exported component
- **FR:contract.internal** (P1): Package MUST treat everything else as internal
  - **FR:contract.internal.list** (P2): Internal surface MUST include source file layout, CSS rule order and specificity, build output paths, and unexported helpers
  - **FR:contract.internal.markup** (P2): Internal surface MUST include DOM structure that no documented `gen-*` markup shows
- **FR:contract.docs** (P2): Package README MUST list the stable surfaces and the component props

### FR:compat: Compatibility policy

Product Engineer needs a clear version policy so that a product can take updates with known risk.

- **FR:compat.semver** (P1): Package MUST follow semantic versioning
  - **FR:compat.semver.minor** (P1): Package MUST add stable surface only in a minor or major version
  - **FR:compat.semver.patch** (P1): Package MUST limit a patch version to fixes that change no stable surface
  - **FR:compat.semver.major** (P1): Package MUST ship in a major version any rename or removal of a stable surface
    - **FR:compat.semver.major.behavior** (P1): Package MUST ship in a major version any change to the behavior of a stable surface
- **FR:compat.deprecate** (P2): Package MUST keep a deprecated stable surface, with its replacement named, for one major version
  > - @req FR:design-system/values.deprecate
- **FR:compat.changelog** (P2): Package MUST list every release in the changelog
- **FR:compat.immutable** (P1): Package MUST NOT change a published MAJOR.MINOR version
  - **FR:compat.immutable.hosted** (P1): Hosted CSS for a MAJOR.MINOR version MUST NOT change after release
- **FR:compat.moving** (P1): Package MUST move the `css/<MAJOR>` and `css/latest` hosted copies to each new release
  - **FR:compat.moving.major** (P1): `css/<MAJOR>` MUST point only to releases within that major version
  - **FR:compat.moving.latest** (P1): `css/latest` MUST point to the newest release

### FR:release: Release assets

Product Engineer needs each release to carry its CSS in every form so that a product picks the way it consumes the styles.

- **FR:release.npm** (P1): Release MUST publish the npm package with provenance
- **FR:release.asset** (P2): Release MUST attach `genesis.css` with embedded fonts to the GitHub release for the version
- **FR:release.site** (P1): Release MUST produce the hosted CSS folders for the docs site
  > - @req FR:design-system/values.generate
- **FR:release.site.@cli** (P2): Interface: `build:css:site <dir>` writes `<dir>/<MAJOR.MINOR>/`, `<dir>/<MAJOR>/`, `<dir>/latest/`, and `<dir>/fonts/`
  - **FR:release.site.immutable** (P1): `build:css:site` MUST fail when `<dir>/<MAJOR.MINOR>/` exists
    > - @req FR:compat.immutable.hosted
  - **FR:release.site.skip** (P2): `build:css:site --skip-existing` MUST leave every folder unchanged and succeed when `<dir>/<MAJOR.MINOR>/` exists

## Data Model

None

## Architecture Constraints

- Package MUST NOT read a literal color, space, or type value in a component rule; role values only
  > - @req FR:design-system/contract.roles
- Package MUST NOT read the docs site or any other product at runtime

## External Dependencies

- `react` and `react-dom` (peer)
- `@fontsource-variable/geist` and `@fontsource-variable/geist-mono` (fonts)
- `esbuild` and `tsup` (build)
