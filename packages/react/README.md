# @xerilium/genesis-react

Genesis React components plus the CSS they render: foundations, light, dark, contrast, and auto modes, and `gen-*` component classes.

## Install

```sh
pnpm add @xerilium/genesis-react react react-dom
```

```tsx
import "@xerilium/genesis-react/css";
import { Button } from "@xerilium/genesis-react";
```

Set the mode on any ancestor, usually `<html>`:

```html
<html data-gen-mode="light"></html>
<!-- or "dark", "contrast", or "auto" -->
```

`auto` follows the system: contrast for prefers more contrast, dark for prefers dark, light otherwise.

Geist Sans and Geist Mono ship inside the CSS. No network fonts.

## Hosted CSS

Link the stylesheet with no package. Pin `css/<MAJOR.MINOR>` for an unchanging file; `css/<MAJOR>` takes fixes and additions with no breaking change; `css/latest` can break.

```html
<link
  rel="stylesheet"
  href="https://xerilium.github.io/genesis/css/0.1/genesis.min.css"
/>
```

## CSS only

`@xerilium/genesis-react/css` works without React. Write the `gen-*` markup shown below and the same styles apply.

```html
<button class="gen-btn gen-btn--primary gen-focusable">
  <span class="gen-btn__label">Save</span>
</button>
```

## Public contract

Three surfaces are stable: `--gen-*` values, `gen-*` classes, and component props. A `--gen-*` name keeps its role; its literal value can change. Every `gen-*` class in the documented markup keeps its name.

These are internal and can change in any release: source layout, CSS rule order, build output paths, and any DOM structure that this README does not document.

### Deprecation

A deprecated stable surface stays for one major version. The CHANGELOG names its replacement.

### Foundations values

Names follow `--gen-{group}-{name}`. Groups: `color`, `font`, `space`, `size`, `shape`, `motion`, `gradient`. Role values (`--gen-color-surface-*`, `--gen-color-text-*`, `--gen-color-border-*`, `--gen-color-status-*`) change with `data-gen-mode`. Components read role values only.

### Components

| Component                           | Key props                                                                                                                                                                                                          | Classes                                                                                                            |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `Button`                            | `importance` primary, secondary, tertiary; `intent` default, danger; `intelligence` none, contextual, hero; `size` small, medium, large, hero; `presentation` default, icon; `icon`, `iconEnd`, `busy`, `disabled` | `gen-btn`, `--primary`, `--subtle`, `--danger`, `--ctx`, `--hero`, `--compact`, `--lg`, `--xl`, `--icon`, `--flux` |
| `SplitButton`                       | `importance`, `size`, `onClick`, `menu`, `menuLabel`, `disabled`, `open`, `defaultOpen`, `onOpenChange`                                                                                                            | `gen-split`                                                                                                        |
| `Input`, `TextField`                | `state` default, warning, error; `mono`; `intelligence` none, contextual; TextField adds `label`, `help`                                                                                                           | `gen-field`, `gen-input`, `--mono`, `--ctx`                                                                        |
| `Menu`, `MenuItem`, `MenuSeparator` | Menu: `label`, `trigger`, `glass`, `open`, `defaultOpen`, `onOpenChange`; MenuItem: `onSelect`, `icon`, `shortcut`, `danger`, `disabled`, `checked`                                                                | `gen-menu-host`, `gen-menu`, `--glass`, `gen-menu__item`                                                           |
| `Toast`                             | `status` neutral, success, info, warning, danger; `title`, `actions`, `onDismiss`, `duration`                                                                                                                      | `gen-toast`, `--success`, `--info`, `--warning`, `--danger`                                                        |
| `FilterPill`                        | Toggle: `pressed`, `count`, `disabled`. Applied: `field`, `onRemove`, `onEdit`                                                                                                                                     | `gen-pill`, `--applied`                                                                                            |
| `Flag`                              | `status` neutral, success, info, warning, danger, intelligence; `size` default, compact; `emphasis` default, quiet; `icon`                                                                                         | `gen-flag`, `--success`, `--info`, `--warning`, `--danger`, `--ai`, `--compact`, `--quiet`                         |
| `Head`                              | `title`, `level`, `variant` page, section; `breadcrumb`, `actions`, `description`, `meta`, `intelligence`, `state` default, loading, error; `error`                                                                | `gen-head`, `--section`, `--wash`, `--error`, `gen-alert`                                                          |
| `List`, `ListRow`                   | `title`, `href` or `onClick`, `meta`, `trailing`, `selected`, `disabled`, `intelligence`, `state` default, loading, error                                                                                          | `gen-list`, `gen-row`, `--ai`, `--error`, `--loading`                                                              |
| `Icon`                              | `path`, `size` 16, 20, 24                                                                                                                                                                                          | `gen-icon`                                                                                                         |

State helper classes `is-hover`, `is-active`, `is-focus`, `is-selected`, and `is-disabled` render a state for reference images.

### Accessibility

- Actions use a 2px neutral focus ring at a 2px offset, shown on `:focus-visible` only.
- `disabled` and `busy` Buttons stay focusable and set `aria-disabled` and `aria-busy`.
- Icon-only Buttons require `aria-label`.
- Menu: `aria-haspopup`, `aria-expanded`, `aria-controls` on the trigger; ArrowUp, ArrowDown, Home, End, Escape, and Tab behave as the menu pattern defines; focus returns to the trigger on close.
- Flag carries its meaning in its icon and label; it is not interactive.
- Head names its breadcrumb, marks the current page with `aria-current="page"`, sets `aria-busy` while loading, and announces an error with `role="alert"`.
- Toast uses `role="alert"` for danger and `role="status"` otherwise; auto-dismiss pauses on hover and focus.
- Reduced motion, coarse pointers (44px targets), and forced colors are handled in CSS.

### Menu trigger

`Menu` passes the wiring to your trigger:

```tsx
<Menu label="Actions" trigger={(p) => <Button {...p}>Actions</Button>}>
  <MenuItem onSelect={open}>Open</MenuItem>
  <MenuItem danger onSelect={remove}>
    Delete
  </MenuItem>
</Menu>
```

## Build

```sh
pnpm -F @xerilium/genesis-react build   # dist/index.js, dist/index.d.ts, dist/genesis.css, dist/genesis.standalone.css
pnpm -F @xerilium/genesis-react test
```

`dist/genesis.standalone.css` embeds the fonts and ships as a release asset.

## License

Apache-2.0. See `THIRD_PARTY_NOTICES.md` for icon and font licenses.
