/*
  Component pages: one page for each board component.
  Each page shows real gen-* markup from the playground renderers and the static mockups.
*/
import { R } from "./lib.ts";
import type { Cfg, PageDef } from "./types.ts";

const hero = (html: string, min = 0) =>
  `<div class="gen-doc-herostage"${min ? ` style="min-block-size:${min}px"` : ""}>${html}</div>`;
const row = (html: string) =>
  `<div class="gen-doc-herostage__row">${html}</div>`;
const col = (html: string) =>
  `<div class="gen-doc-herostage__col">${html}</div>`;
const flag = (status: string, size = "default", emphasis = "default") =>
  R.flag.render({ status, size, emphasis });

export const boardPages: PageDef[] = [
  // @req FR:component-list/page.@doc
  {
    group: "Components",
    id: "list-row",
    title: "List row",
    path: "components/list-row",
    blurb:
      "One item in a list: a title link, quiet metadata, status, and row actions.",
    kind: "component",
  },
  // @req FR:component-head/page.@doc
  {
    group: "Components",
    id: "head",
    title: "Head",
    path: "components/head",
    blurb:
      "The top of a page or section: location, title, actions, and metadata, with no container.",
    kind: "component",
  },
  // @req FR:component-split-button/page.@doc
  {
    group: "Components",
    id: "split-button",
    title: "Split button",
    path: "components/split-button",
    blurb: "One main action with a menu of related actions beside it.",
    kind: "component",
  },
  // @req FR:component-menu/page.@doc
  {
    group: "Components",
    id: "action-menu",
    title: "Action menu",
    path: "components/action-menu",
    blurb:
      "A floating list of actions that opens from a trigger and closes on a choice.",
    kind: "component",
  },
  // @req FR:component-pill/page.@doc
  {
    group: "Components",
    id: "filter-pills",
    title: "Filter pills",
    path: "components/filter-pills",
    blurb:
      "Toggle a view on or off, or show an applied filter that people can edit and remove.",
    kind: "component",
  },
  // @req FR:component-flag/page.@doc
  {
    group: "Components",
    id: "flag",
    title: "Flag",
    path: "components/flag",
    blurb:
      "A small status marker with an icon and a label. It reports state and takes no input.",
    kind: "component",
  },
  // @req FR:component-toast/page.@doc
  {
    group: "Components",
    id: "toast",
    title: "Toast",
    path: "components/toast",
    blurb:
      "A short, dismissible notice about the result of an action. It never holds the only copy of critical news.",
    kind: "component",
  },
];

export const board: Record<string, Cfg> = {
  "list-row": {
    hero: () =>
      hero(
        col(
          R["list-row"].render({
            state: "default",
            intelligence: "none",
            selected: "no",
          }) +
            R["list-row"].render({
              state: "default",
              intelligence: "none",
              selected: "yes",
            }) +
            R["list-row"].render({
              state: "default",
              intelligence: "contextual",
              selected: "no",
            }),
        ),
      ),
    pg: ["list-row"],
    states: [["list-row", "state", "Row states"]],
    embeds: [
      ["list-row", "Content"],
      ["list-row", "States"],
      ["list-row", "Loading and error"],
    ],
    anat: ["row"],
    pairs: [
      {
        title: "Label every status",
        do: `<span class="gen-mono">REQ-1042</span>${flag("warning")}`,
        dont: '<span class="gen-mono">REQ-1042</span><span style="display:inline-block;inline-size:12px;block-size:12px;border-radius:50%;background:var(--gen-color-status-warning-foreground)"></span>',
        dc: "Show status with an icon and a plain label.",
        nc: "Never show status with color alone.",
      },
      {
        title: "Set identifiers in mono",
        do: '<span class="gen-mono">REQ-1042 · 09:42:07</span>',
        dont: "<span>REQ-1042 · 09:42:07</span>",
        dc: "Use Geist Mono for ids, times, and metrics.",
        nc: "Avoid the interface face for technical values.",
      },
    ],
    keys: [
      [
        "Tab",
        "Moves to the row title, then to each row action, in reading order.",
      ],
      ["Enter", "Follows the title link, or presses the title button."],
      [
        "Selected",
        "Adds a spoken suffix and aria-current or aria-pressed on the title.",
      ],
      ["Loading", "Sets aria-busy and speaks the loading label once."],
    ],
    a11y: [
      "A selected row must be announced as selected, not only tinted.",
      "A loading row must set aria-busy and name the wait in text.",
      "Row actions must have accessible names that include the row title.",
      "Status in a row must carry an icon and a label.",
      "Focus must land on the real link or button, never on the row container.",
    ],
    guide: [
      [
        "When to use",
        "Use a list row for a short list of items that people open or scan. Prefer a table when people compare columns.",
      ],
      [
        "Content",
        "Put the item name in the title. Put ids and times in the metadata line in mono. Keep status and actions in the trailing area.",
      ],
      [
        "Intelligence",
        "Mark a row as contextual only when the item came from intelligence. Do not use the treatment for ordinary rows.",
      ],
    ],
    classes: ["gen-row", "gen-list"],
    related: ["flag", "filter-pills", "action-menu"],
  },
  head: {
    hero: () =>
      hero(
        `<div class="gen-doc-herostage__wide">${R.head.render({ variant: "page", intelligence: "none", state: "default" })}</div>`,
      ),
    pg: ["head"],
    states: [["head", "state", "States"]],
    embeds: [
      ["head", "Page head"],
      ["head", "Page head with contextual intelligence"],
      ["head", "Section head"],
      ["head", "Loading and error"],
    ],
    anat: ["head", "headAi"],
    pairs: [
      {
        title: "Mark the current location",
        do: '<ol class="gen-head__crumbs"><li><a class="gen-focusable" href="#">Workspace</a></li><li><a class="gen-focusable" href="#">Requests</a></li><li aria-current="page">REQ-1042</li></ol>',
        dont: '<ol class="gen-head__crumbs"><li><a class="gen-focusable" href="#">Workspace</a></li><li><a class="gen-focusable" href="#">Requests</a></li><li><a class="gen-focusable" href="#">REQ-1042</a></li></ol>',
        dc: "Mark the last crumb as the current page and do not link it.",
        nc: "Do not link the current page or tell it apart by color alone.",
      },
      {
        title: "Keep the head open",
        do: R.head.render({
          variant: "section",
          intelligence: "none",
          state: "default",
        }),
        dont: `<div style="padding:16px;border:1px solid var(--gen-color-border-strong);border-radius:12px;background:var(--gen-gradient-rim)">${R.head.render({ variant: "section", intelligence: "none", state: "default" })}</div>`,
        dc: "Let space and type carry the hierarchy.",
        nc: "Do not wrap a head in a card or a gradient.",
      },
    ],
    keys: [
      ["Tab", "Moves through crumb links, then actions, in reading order."],
      ["Enter", "Follows a crumb link or presses an action."],
      [
        "Heading",
        "Use one level 1 head per page; section heads use level 2 or lower.",
      ],
    ],
    a11y: [
      "Breadcrumbs must sit in a navigation landmark with a name.",
      "The current page must carry aria-current and look different without color alone.",
      "A loading head must set aria-busy and name the wait in text.",
      "An error must use role alert and give the next step.",
      "The title must be a real heading.",
    ],
    guide: [
      [
        "When to use",
        "Use a page head at the top of a page and a section head above a group of related content.",
      ],
      [
        "Actions",
        "Put at most one primary action in the head. Keep the other actions secondary.",
      ],
      [
        "Intelligence",
        "Use the contextual wash only on content that intelligence wrote. The wash is a tint, never a gradient fill.",
      ],
    ],
    classes: ["gen-head", "gen-alert"],
    related: ["action-menu", "flag", "split-button"],
  },
  "split-button": {
    hero: () =>
      hero(
        row(
          R.split.render({
            importance: "primary",
            size: "large",
            state: "resting",
          }) +
            R.split.render({
              importance: "secondary",
              size: "large",
              state: "resting",
            }),
        ),
      ),
    pg: ["split"],
    states: [
      ["split", "importance", "Importance"],
      ["split", "size", "Sizes", { importance: "secondary" }],
    ],
    embeds: [
      ["split-button", "Primary"],
      ["split-button", "Secondary"],
      ["split-button", "Density and reason"],
    ],
    anat: ["split"],
    pairs: [
      {
        title: "Keep the main action safe",
        do: R.split.render({
          importance: "primary",
          size: "medium",
          state: "resting",
        }),
        dont: '<div class="gen-split" role="group"><button class="gen-btn gen-btn--primary gen-btn--danger gen-focusable"><span class="gen-btn__label">Delete request</span></button><button class="gen-btn gen-btn--primary gen-btn--danger gen-btn--icon gen-focusable" aria-haspopup="menu" aria-expanded="false" aria-label="More options"><svg class="gen-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M3.15 5.65c.2-.2.5-.2.7 0L8 9.79l4.15-4.14a.5.5 0 0 1 .7.7l-4.5 4.5a.5.5 0 0 1-.7 0l-4.5-4.5a.5.5 0 0 1 0-.7"/></svg></button></div>',
        dc: "Make the most common, safe action the main segment.",
        nc: "Do not make a destructive action the main segment.",
      },
      {
        title: "Name the menu segment",
        do: R.split.render({
          importance: "secondary",
          size: "medium",
          state: "resting",
        }),
        dont: R.split
          .render({ importance: "secondary", size: "medium", state: "resting" })
          .replace(' aria-label="More options"', ""),
        dc: "Give the menu segment an accessible name.",
        nc: "This segment looks the same and has no name.",
      },
    ],
    keys: [
      ["Tab", "Moves to the main segment, then to the menu segment."],
      [
        "Enter or Space",
        "Runs the main action, or opens the menu from the menu segment.",
      ],
      ["Arrow Down or Arrow Up", "Opens the menu from the menu segment."],
      ["Escape", "Closes the menu and returns focus to the menu segment."],
    ],
    a11y: [
      "The two segments must be separate buttons in a group.",
      "The menu segment must have an accessible name and set aria-haspopup and aria-expanded.",
      "A disabled split button must stay focusable and set aria-disabled.",
      "Focus must show a solid ring on the segment that holds it.",
      "Both segments must grow to a 44px target under a coarse pointer.",
    ],
    guide: [
      [
        "When to use",
        "Use a split button when one action is common and a few related actions are useful. Use an action menu when no single action leads.",
      ],
      [
        "Importance",
        "A split button follows the importance of its main action. Use primary, secondary, or tertiary.",
      ],
      [
        "Destructive actions",
        "A destructive split action is not a standard variant. Put destructive actions inside the menu.",
      ],
    ],
    classes: ["gen-split", "gen-btn", "gen-menu"],
    related: ["action-menu", "head", "list-row"],
  },
  "action-menu": {
    hero: () =>
      hero(
        R.menu.render({ open: "open", material: "solid", item: "hover" }),
        420,
      ),
    pg: ["menu"],
    states: [],
    embeds: [
      ["action-menu", "Trigger states"],
      ["action-menu", "Open menu: item states"],
      ["action-menu", "Disabled reason"],
      ["action-menu", "Loading"],
      ["action-menu", "Error"],
      ["action-menu", "Live menu"],
    ],
    anat: ["menu"],
    pairs: [
      {
        title: "Say why an item is off",
        do: '<ul class="gen-menu" role="menu" aria-label="Request actions" style="position:static"><li role="none"><button type="button" class="gen-menu__item" role="menuitem" tabindex="-1" aria-disabled="true"><span class="gen-menu__icon" aria-hidden="true"></span><span class="gen-menu__label">Archive<span class="gen-sr">, unavailable until the request closes</span></span><span class="gen-menu__hint">Closed only</span></button></li></ul>',
        dont: '<ul class="gen-menu" role="menu" aria-label="Request actions" style="position:static"><li role="none"><button type="button" class="gen-menu__item" role="menuitem" tabindex="-1" aria-disabled="true"><span class="gen-menu__icon" aria-hidden="true"></span><span class="gen-menu__label">Archive</span></button></li></ul>',
        dc: "Keep a disabled item and give the reason in text.",
        nc: "Do not dim an item with no reason.",
      },
      {
        title: "Separate danger",
        do: '<ul class="gen-menu" role="menu" aria-label="Request actions" style="position:static"><li role="none"><button type="button" class="gen-menu__item" role="menuitem" tabindex="-1"><span class="gen-menu__icon" aria-hidden="true"></span><span class="gen-menu__label">Duplicate</span></button></li><li role="separator" class="gen-menu__sep"></li><li role="none"><button type="button" class="gen-menu__item gen-menu__item--danger" role="menuitem" tabindex="-1"><span class="gen-menu__icon" aria-hidden="true"></span><span class="gen-menu__label">Delete request</span></button></li></ul>',
        dont: '<ul class="gen-menu" role="menu" aria-label="Request actions" style="position:static"><li role="none"><button type="button" class="gen-menu__item gen-menu__item--danger" role="menuitem" tabindex="-1"><span class="gen-menu__icon" aria-hidden="true"></span><span class="gen-menu__label">Delete request</span></button></li><li role="none"><button type="button" class="gen-menu__item" role="menuitem" tabindex="-1"><span class="gen-menu__icon" aria-hidden="true"></span><span class="gen-menu__label">Duplicate</span></button></li></ul>',
        dc: "Set a destructive item last, after a separator.",
        nc: "Do not place a destructive item where a slip reaches it.",
      },
    ],
    keys: [
      ["Enter, Space, or Arrow Down", "Opens the menu from the trigger."],
      ["Arrow Up, Arrow Down, Home, End", "Move between items."],
      [
        "Enter",
        "Runs the item, closes the menu, and returns focus to the trigger.",
      ],
      ["Escape", "Closes the menu and returns focus to the trigger."],
      ["Tab", "Closes the menu."],
    ],
    a11y: [
      "The trigger must set aria-haspopup, aria-expanded, and aria-controls.",
      "Each item must use role menuitem, or menuitemcheckbox with aria-checked.",
      "The menu must close on Escape, on Tab, and on a press outside it.",
      "A disabled item must stay focusable and give its reason in text.",
      "Glass must fall back to a solid surface under reduced transparency.",
    ],
    guide: [
      [
        "When to use",
        "Use a menu for actions that act on the current item or page. Use a select for choosing a value.",
      ],
      [
        "Material",
        "Menus are solid by default. Use glass only where the content behind the menu helps.",
      ],
      [
        "Length",
        "Keep a menu short. Group related items with a separator and put destructive items last.",
      ],
    ],
    classes: ["gen-menu", "gen-menu-host"],
    related: ["split-button", "head", "list-row"],
  },
  "filter-pills": {
    hero: () =>
      hero(
        row(
          R.pill.render({
            form: "applied",
            state: "resting",
            pressed: "no",
            count: "no",
          }) +
            R.pill.render({ form: "toggle", state: "pressed", count: "no" }) +
            R.pill.render({ form: "toggle", state: "resting", count: "yes" }),
        ),
      ),
    pg: ["pill"],
    states: [
      ["pill", "state", "Toggle states"],
      ["pill", "form", "Forms"],
    ],
    embeds: [
      ["filter-pills", "Filter bar"],
      ["filter-pills", "No filters applied"],
      ["filter-pills", "Pill states"],
      ["filter-pills", "Command bar and table"],
      ["filter-pills", "Loading and error"],
    ],
    anat: ["pill"],
    pairs: [
      {
        title: "Show the field and the value",
        do: R.pill.render({ form: "applied", state: "resting", count: "no" }),
        dont: '<span class="gen-pill gen-pill--applied"><button class="gen-pill__edit gen-focusable" aria-label="Edit filter"><span>Open</span></button></span>',
        dc: "Name the field and the value in an applied pill.",
        nc: "A value alone does not say what it filters.",
      },
      {
        title: "Use pills for filters only",
        do: R.pill.render({ form: "toggle", state: "resting", count: "no" }),
        dont: '<button type="button" class="gen-pill gen-focusable" aria-pressed="false">Approved</button>',
        dc: "Use a pill for a control that filters a view.",
        nc: "Do not use a pill to show status. Use a flag.",
      },
    ],
    keys: [
      [
        "Tab",
        "Moves to each pill, and to the edit and remove buttons of an applied pill.",
      ],
      [
        "Enter or Space",
        "Toggles a toggle pill, or opens the editor of an applied pill.",
      ],
      ["Remove", "Removes the filter and moves focus to a stable place."],
    ],
    a11y: [
      "A toggle pill must set aria-pressed.",
      "An applied pill must name its edit and remove buttons with the field.",
      "A disabled pill must stay focusable and set aria-disabled.",
      "Pressed must look different from resting without color alone.",
      "The remove button must grow to a 44px target under a coarse pointer.",
    ],
    guide: [
      [
        "When to use",
        "Place filters above the list or table they change. Show the applied filters first, then Add filter.",
      ],
      [
        "Shape",
        "Pill geometry is an exception for filter controls only. Do not use it for status or for ordinary actions.",
      ],
      [
        "Clear all",
        "Show Clear all as a tertiary action when any filter is applied. Do not show a count or a Filters label.",
      ],
    ],
    classes: ["gen-pill"],
    related: ["list-row", "action-menu", "flag"],
  },
  flag: {
    hero: () =>
      hero(
        col(
          row(
            ["success", "info", "warning", "danger", "neutral"]
              .map((k) => flag(k))
              .join(""),
          ) +
            row(
              ["success", "info", "warning", "danger", "neutral"]
                .map((k) => flag(k, "default", "quiet"))
                .join("") + flag("intelligence"),
            ),
        ),
      ),
    pg: ["flag"],
    states: [
      ["flag", "status", "Statuses"],
      ["flag", "size", "Sizes", { status: "success" }],
      ["flag", "emphasis", "Emphasis", { status: "warning" }],
    ],
    embeds: [
      ["flag", "Kinds"],
      ["flag", "Variants"],
      ["flag", "In context"],
    ],
    anat: ["flag"],
    pairs: [
      {
        title: "Pair color with a label",
        do: flag("success"),
        dont: '<span style="display:inline-block;inline-size:12px;block-size:12px;background:var(--gen-color-status-success-foreground)"></span>',
        dc: "Pair the status color with an icon and a label.",
        nc: "Never carry meaning with color alone.",
      },
      {
        title: "Intelligence is not status",
        do: flag("warning"),
        dont: flag("intelligence"),
        dc: "Use the warning status for a warning.",
        nc: "The intelligence flag shows provenance and says nothing about status.",
      },
    ],
    keys: [
      ["Tab", "A flag is not a control, so focus skips it."],
      [
        "Screen reader",
        "Reads the label. The icon is hidden from assistive technology.",
      ],
    ],
    a11y: [
      "A flag must carry its meaning in its icon and label, never in color alone.",
      "A flag must not take hover, active, or focus states.",
      "The icon must be hidden from assistive technology.",
      "The label must meet text contrast on the status background in light and dark.",
      "The intelligence edge must become a real border under forced colors.",
    ],
    guide: [
      [
        "When to use",
        "Use a flag to report a state, such as Approved or Needs changes. Use a toast or banner to report an event.",
      ],
      [
        "Emphasis",
        "Use quiet flags in rows and tables, where the icon and label are enough.",
      ],
      [
        "Words",
        "Write a short, plain label that names the state. Do not use the label to give a command.",
      ],
    ],
    classes: ["gen-flag"],
    related: ["toast", "list-row", "head"],
  },
  toast: {
    hero: () =>
      hero(
        col(
          R.toast.render({ kind: "success", action: "none" }) +
            R.toast.render({ kind: "warning", action: "one" }) +
            R.toast.render({ kind: "info", action: "none" }),
        ),
      ),
    pg: ["toast"],
    states: [["toast", "kind", "Kinds"]],
    embeds: [
      ["toast", "Kinds"],
      ["toast", "Action and close states"],
      ["toast", "Loading and disabled"],
      ["toast", "Region: at most three toasts"],
      ["toast", "Banner"],
      ["toast", "Inline feedback"],
    ],
    anat: ["toast"],
    pairs: [
      {
        title: "Keep errors direct",
        do: R.toast.render({ kind: "danger", action: "one" }),
        dont: '<div class="gen-toast gen-toast--danger" role="status"><div><p class="gen-toast__title">Whoops, that did not go well.</p><p class="gen-toast__text">We are so sorry.</p></div></div>',
        dc: "State what failed and give the next step.",
        nc: "Do not use humor or apology in errors.",
      },
      {
        title: "Keep news that matters",
        do: R.toast.render({ kind: "success", action: "one" }),
        dont: R.toast
          .render({ kind: "danger", action: "none" })
          .replace("data-close-toast", "data-close-toast hidden"),
        dc: "Let a toast report an outcome that the page also shows.",
        nc: "Do not leave critical news only in a toast that goes away.",
      },
    ],
    keys: [
      [
        "Tab",
        "Reaches the action and close buttons. A new toast never takes focus.",
      ],
      ["Enter or Space", "Runs the action or dismisses the toast."],
      ["Hover or focus", "Pauses the automatic dismiss."],
    ],
    a11y: [
      "A danger toast must use role alert. Every other toast must use role status.",
      "A toast must not take focus when it appears.",
      "Auto-dismiss must pause on hover and on focus.",
      "The close button must have an accessible name.",
      "Show at most three toasts at once.",
    ],
    guide: [
      [
        "When to use",
        "Use a toast for a short result, such as Request approved. Use a banner or inline message for news that must stay.",
      ],
      [
        "Actions",
        "Give a toast at most one action. Use the action for recovery or for a closer look.",
      ],
      [
        "Placement",
        "The app owns placement and stacking. Show at most three toasts and keep the newest nearest the edge.",
      ],
    ],
    classes: ["gen-toast"],
    related: ["flag", "head", "action-menu"],
  },
};
