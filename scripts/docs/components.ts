/*
  Component page template: live hero, tabs (Playground, Variants, Anatomy, Usage, Accessibility, Code).
*/
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DOCS,
  SITE_URL,
  esc,
  sections,
  skip,
  plain,
  renderSection,
  embed,
  playground,
  statesRow,
  anatomy,
  groupHtml,
  codePre,
  tools,
  nextId,
  pageHead,
  R,
} from "./lib.ts";
import type { Section } from "./lib.ts";
import type { Cfg, PageDef, Pair } from "./types.ts";
import { board } from "./board.ts";
import { ICON } from "./icons.ts";

const css = readFileSync(join(DOCS, "mockups/mockups.css"), "utf8");
const uniq = (html: string, s: string) =>
  html.replace(/pg-input/g, `${s}-input`);

const btn = (cls: string, label: string, extra = "") =>
  `<button class="gen-btn ${cls} gen-focusable"${extra}><span class="gen-btn__label">${label}</span></button>`;
const hero = (html: string) => `<div class="gen-doc-herostage">${html}</div>`;

// @req FR:docs-site/pages.contribute
const cfg: Record<string, Cfg> = {
  // @req FR:component-button/page.@doc
  // @req FR:component-split-button/page.@doc
  // @req FR:component-icon/page.@doc
  actions: {
    file: "direction-actions.md",
    hero: () =>
      hero(
        `<div class="gen-doc-herostage__row">${R.button.render({ importance: "primary", intent: "default", intelligence: "hero", size: "large", presentation: "default", withIcon: true, state: "resting" })}${R.button.render({ importance: "secondary", intent: "default", intelligence: "none", size: "large", presentation: "default", state: "resting" })}${R.button.render({ importance: "tertiary", intent: "default", intelligence: "none", size: "large", presentation: "default", state: "resting" })}${R.button.render({ importance: "secondary", intent: "danger", intelligence: "none", size: "large", presentation: "default", withIcon: true, state: "resting" })}</div>`,
      ),
    pg: ["button"],
    states: [
      ["button", "state", "States", { importance: "primary" }],
      ["button", "size", "Sizes", { importance: "secondary" }],
      ["button", "intelligence", "Intelligence", { importance: "primary" }],
    ],
    embeds: [
      ["button", "Importance by intelligence"],
      ["button", "Destructive intent"],
      ["button", "Presentation"],
      ["button", "Links"],
      ["button", "Intelligent operation in progress"],
      ["split-button", "Primary"],
      ["split-button", "Secondary"],
      ["action-menu", "Live menu"],
    ],
    anat: ["button"],
    pairs: [
      {
        title: "Destructive stays plain",
        do: R.button.render({
          importance: "primary",
          intent: "danger",
          intelligence: "none",
          size: "medium",
          presentation: "default",
          withIcon: true,
          state: "resting",
        }),
        dont: '<button class="gen-btn gen-btn--primary gen-btn--danger gen-btn--hero gen-focusable"><span class="gen-btn__glow" aria-hidden="true"><i></i></span><span class="gen-btn__label">Delete request</span></button>',
        dc: "Destructive actions carry no intelligence styling.",
        nc: "Do not add intelligence treatment to a destructive action.",
      },
      {
        title: "Name the outcome",
        do: btn("gen-btn--ctx", "Review changes"),
        dont: btn("gen-btn--ctx", "Review with AI"),
        dc: "Prefer functional labels that describe what the action does.",
        nc: "Avoid labels that advertise the intelligence.",
      },
    ],
    keys: [
      [
        "Tab",
        "Moves focus to the action. Focus shows a solid 2px ring at a 2px offset.",
      ],
      ["Enter or Space", "Activates the action."],
      [
        "Disabled",
        "Uses aria-disabled so the action stays focusable and its reason can be read.",
      ],
      [
        "In progress",
        "Uses aria-busy and keeps a text label that names the operation.",
      ],
    ],
    classes: ["gen-btn", "gen-split", "gen-link"],
    related: ["inputs", "intelligence", "feedback"],
  },
  // @req FR:component-field/page.@doc
  inputs: {
    file: "direction-inputs.md",
    hero: () =>
      hero(
        `<div class="gen-doc-herostage__col">${uniq(R.input.render({ state: "filled", validation: "default", intelligence: "contextual", format: "text" }), "h1")}${uniq(R.input.render({ state: "filled", validation: "error", intelligence: "none", format: "text" }), "h2")}</div>`,
      ),
    pg: ["input"],
    states: [
      ["input", "state", "States"],
      ["input", "validation", "Validation", { state: "filled" }],
    ],
    embeds: [
      ["input", "Text field states"],
      ["input", "Validation"],
      ["input", "Contextual intelligence"],
      ["input", "Search"],
      ["input", "Selection"],
      ["input", "Progress"],
    ],
    anat: ["input"],
    pairs: [
      {
        title: "Keep the label",
        do: '<div class="gen-field"><label class="gen-field__label" for="dd-a">Name</label><input class="gen-input" id="dd-a" type="text" placeholder="Enter a value" /></div>',
        dont: '<div class="gen-field"><input class="gen-input" type="text" placeholder="Name" aria-label="Name" /></div>',
        dc: "Show a visible label above the field.",
        nc: "Placeholders must not replace field labels.",
      },
      {
        title: "Say what is wrong",
        do: uniq(
          R.input.render({
            state: "filled",
            validation: "error",
            intelligence: "none",
            format: "text",
          }),
          "dd-b",
        ),
        dont: '<div class="gen-field"><label class="gen-field__label" for="dd-c">Email</label><input class="gen-input" id="dd-c" type="text" value="dana@" aria-invalid="true" /></div>',
        dc: "Pair the error state with a message and an icon.",
        nc: "Do not signal an error with the border color alone.",
      },
    ],
    keys: [
      [
        "Tab",
        "Moves focus into and out of the field. The border is the focus indicator.",
      ],
      [
        "Type",
        "Edits the value. Labels and messages are associated to the control.",
      ],
      ["Space", "Toggles checkboxes and toggles."],
      ["Arrow keys", "Move between radio options in a group."],
    ],
    classes: [
      "gen-input",
      "gen-field",
      "gen-check",
      "gen-radio",
      "gen-toggle",
      "gen-search",
      "gen-segment",
      "gen-suggest",
      "gen-msg",
    ],
    related: ["actions", "feedback", "intelligence"],
  },
  // @req FR:component-menu/page.@doc
  navigation: {
    file: "direction-navigation.md",
    hero: () =>
      hero(
        `<div class="gen-doc-herostage__wide">${groupHtml("head", "Page head", "nh")}</div>`,
      ),
    pg: [],
    states: [],
    embeds: [
      ["head", "Page head"],
      ["head", "Section head"],
      ["action-menu", "Live menu"],
      ["action-menu", "Open menu: item states"],
    ],
    anat: ["head"],
    pairs: [
      {
        title: "Mark the current location",
        do: '<ol class="gen-head__crumbs"><li><a class="gen-link gen-focusable" href="#">Workspace</a></li><li><a class="gen-link gen-focusable" href="#">Requests</a></li><li aria-current="page">REQ-1042</li></ol>',
        dont: '<ol class="gen-head__crumbs"><li><a class="gen-link gen-focusable" href="#">Workspace</a></li><li><a class="gen-link gen-focusable" href="#">Requests</a></li><li><a class="gen-link gen-focusable" href="#">REQ-1042</a></li></ol>',
        dc: "Distinguish the current location with aria-current and a non-link treatment.",
        nc: "Never communicate current location through color alone.",
      },
      {
        title: "Name icon-only controls",
        do: '<button class="gen-btn gen-btn--subtle gen-btn--icon gen-focusable" aria-label="More actions"><svg class="gen-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M5 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0m4 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 1a1 1 0 1 0 0-2 1 1 0 0 0 0 2"/></svg></button>',
        dont: '<button class="gen-btn gen-btn--subtle gen-btn--icon gen-focusable"><svg class="gen-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M5 8a1 1 0 1 1-2 0 1 1 0 0 1 2 0m4 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0m3 1a1 1 0 1 0 0-2 1 1 0 0 0 0 2"/></svg></button>',
        dc: "Provide an accessible name for icon-only navigation.",
        nc: "This control looks identical and has no accessible name.",
      },
    ],
    keys: [
      [
        "Tab",
        "Moves through links and triggers in order. Focus uses a shared solid, offset ring.",
      ],
      ["Enter", "Follows a link or activates a trigger."],
      [
        "Arrow Down",
        "Opens a menu from its trigger and moves to the first item.",
      ],
      ["Arrow Up, Arrow Down, Home, End", "Move between menu items."],
      ["Escape", "Closes the menu and returns focus to its trigger."],
    ],
    classes: ["gen-head", "gen-menu", "gen-link"],
    related: ["actions", "composition", "data"],
  },
  // @req FR:component-toast/page.@doc
  feedback: {
    file: "direction-feedback.md",
    hero: () =>
      hero(
        `<div class="gen-doc-herostage__col">${R.toast.render({ kind: "success", action: "none" })}${R.toast.render({ kind: "warning", action: "one" })}${R.toast.render({ kind: "info", action: "none" })}</div>`,
      ),
    pg: ["toast"],
    states: [
      ["flag", "status", "Flag statuses"],
      ["toast", "kind", "Toast kinds"],
    ],
    embeds: [
      ["flag", "Variants"],
      ["toast", "Region: at most three toasts"],
      ["toast", "Banner"],
      ["toast", "Inline feedback"],
    ],
    anat: ["flag", "toast"],
    pairs: [
      {
        title: "Pair color with a label",
        do: R.flag.render({
          status: "success",
          size: "default",
          emphasis: "default",
        }),
        dont: '<span style="display:inline-block;inline-size:12px;block-size:12px;background:var(--gen-color-status-success-foreground)"></span>',
        dc: "Pair semantic color with an icon and a label.",
        nc: "Never communicate meaning through color alone.",
      },
      {
        title: "Keep errors direct",
        do: R.toast.render({ kind: "danger", action: "one" }),
        dont: '<div class="gen-toast gen-toast--danger" role="status"><div><p class="gen-toast__title">Whoops, that did not go well.</p><p class="gen-toast__text">We are so sorry.</p></div></div>',
        dc: "Errors are actionable, direct, and free of humor.",
        nc: "Do not use humor or apology in errors.",
      },
    ],
    keys: [
      [
        "Tab",
        "Reaches a toast's action and close buttons. A new toast never steals focus.",
      ],
      ["Enter or Space", "Activates the action or dismisses the toast."],
      [
        "Announcements",
        "Toasts use role=status so changes are announced without moving focus.",
      ],
    ],
    classes: [
      "gen-flag",
      "gen-toast",
      "gen-banner",
      "gen-alert",
      "gen-progress",
      "gen-skeleton",
      "gen-spinner",
      "gen-msg",
    ],
    related: ["actions", "data", "intelligence"],
  },
  // @req FR:component-pill/page.@doc
  // @req FR:component-list/page.@doc
  data: {
    file: "direction-data.md",
    hero: () =>
      hero(
        `<div class="gen-doc-herostage__wide">${groupHtml("list-row", "States", "dh")}</div>`,
      ),
    pg: ["list-row"],
    states: [["list-row", "state", "Row states"]],
    embeds: [
      ["list-row", "Content"],
      ["filter-pills", "Filter bar"],
      ["filter-pills", "Pill states"],
      ["filter-pills", "Command bar and table"],
      ["list-row", "Loading and error"],
    ],
    anat: ["row"],
    pairs: [
      {
        title: "Label every status",
        do: `<span class="gen-mono">REQ-1042</span>${R.flag.render({ status: "warning", size: "default", emphasis: "default" })}`,
        dont: '<span class="gen-mono">REQ-1042</span><span style="display:inline-block;inline-size:12px;block-size:12px;border-radius:50%;background:var(--gen-color-status-warning-foreground)"></span>',
        dc: "Show status with an icon and a plain label.",
        nc: "Never communicate data or status through color alone.",
      },
      {
        title: "Set identifiers in mono",
        do: '<span class="gen-mono">REQ-1042 · 09:42:07</span>',
        dont: "<span>REQ-1042 · 09:42:07</span>",
        dc: "Use Geist Mono for identifiers, timestamps, and metrics.",
        nc: "Avoid setting technical values in the interface face.",
      },
    ],
    keys: [
      [
        "Tab",
        "Reaches each row's title link and its row actions in reading order.",
      ],
      ["Enter", "Follows the row title link."],
      [
        "Sorting",
        "Sortable headers expose their direction to assistive technology.",
      ],
    ],
    classes: [
      "gen-row",
      "gen-list",
      "gen-pill",
      "gen-table",
      "gen-status",
      "gen-sort",
    ],
    related: ["navigation", "feedback", "composition"],
  },
  intelligence: {
    file: "direction-intelligence.md",
    hero: () =>
      hero(
        `<div class="gen-doc-herostage__col"><div class="gen-doc-herostage__row">${R.flag.render({ status: "intelligence", size: "default", emphasis: "default" })}${R.button.render({ importance: "primary", intent: "default", intelligence: "hero", size: "large", presentation: "default", state: "resting" })}${R.button.render({ importance: "secondary", intent: "default", intelligence: "contextual", size: "large", presentation: "default", state: "resting" })}</div>${uniq(R.input.render({ state: "filled", validation: "default", intelligence: "contextual", format: "text" }), "ih")}</div>`,
      ),
    pg: ["button"],
    states: [
      [
        "button",
        "intelligence",
        "Presence levels",
        { importance: "secondary" },
      ],
    ],
    embeds: [
      ["button", "Importance by intelligence"],
      ["button", "Intelligent operation in progress"],
      ["input", "Contextual intelligence"],
      ["head", "Page head with contextual intelligence"],
    ],
    anat: ["headAi"],
    pairs: [
      {
        title: "Describe what it does",
        do: btn("gen-btn--ctx", "Summarize request"),
        dont: btn("gen-btn--ctx", "Ask AI"),
        dc: "Use functional language that describes what the product does.",
        nc: "Avoid AI-branded labels, sparkles, and magic metaphors.",
      },
      {
        title: "Intelligence is not meaning",
        do: `${R.flag.render({ status: "warning", size: "default", emphasis: "default" })}`,
        dont: `${R.flag.render({ status: "intelligence", size: "default", emphasis: "default" })}`,
        dc: "Warnings use the warning role with an icon and label.",
        nc: "An intelligence treatment carries no status meaning on its own.",
      },
    ],
    keys: [
      [
        "Tab",
        "Focus is independent of intelligence treatments and stays visible.",
      ],
      [
        "Enter or Space",
        "Activates an action. Intervention controls remain focusable during processing.",
      ],
      [
        "Announcements",
        "Activity and outcome are described in text, never by glow or motion alone.",
      ],
    ],
    classes: [
      "gen-btn--ctx",
      "gen-btn--hero",
      "gen-btn--flux",
      "gen-input--ctx",
      "gen-flag--ai",
      "gen-row--ai",
      "gen-toast--ai",
      "gen-head--wash",
      "gen-suggest",
    ],
    related: ["actions", "inputs", "feedback"],
  },
};
Object.assign(cfg, board);

function classRef(cfgClasses: string[]): string {
  const found = new Set<string>();
  for (const p of cfgClasses)
    for (const m of css.matchAll(
      new RegExp(`\\.(${p}(?:--|__)?[a-z0-9_-]*)`, "g"),
    ))
      found.add(m[1]);
  const list = [...found].filter((c) => !/--(?:xl)$/.test(c)).sort();
  return `<ul class="gen-doc-classes" role="list">${list.map((c) => `<li><code>.${esc(c)}</code></li>`).join("")}</ul>`;
}

function a11yTable(c: Cfg): string {
  const lines =
    c.a11y ??
    sections(c.file!)
      .find((s) => s.title === "Accessibility")
      ?.body.split("\n")
      .filter((l) => /^- /.test(l))
      .map((l) => plain(l.replace(/^- /, ""))) ??
    [];
  if (!lines.length) return "";
  const rows = lines
    .map((t) => {
      const tag = /contrast|\d(\.\d)?:1/i.test(t)
        ? "Contrast"
        : /focus|keyboard/i.test(t)
          ? "Focus"
          : /motion/i.test(t)
            ? "Motion"
            : /color|glow|meaning/i.test(t)
              ? "Meaning"
              : /label|name|announce|header/i.test(t)
                ? "Semantics"
                : "Quality";
      return `<tr><th scope="row"><span class="gen-flag gen-flag--info gen-flag--quiet gen-flag--compact"><span class="gen-flag__label">${tag}</span></span></th><td>${esc(t)}</td></tr>`;
    })
    .join("");
  return `<div class="gen-doc-scroll" tabindex="0" role="region" aria-label="Scrollable table"><table class="gen-doc-a11y"><thead><tr><th scope="col">Area</th><th scope="col">Requirement</th></tr></thead><tbody>${rows}</tbody></table></div>`;
}

function pairHtml(p: Pair): string {
  return `<div class="gen-doc-pair"><h4 class="gen-doc-pair__t">${esc(p.title)}</h4><div class="gen-doc-pair__grid"><div class="gen-doc-pair__c gen-doc-pair__c--do"><div class="gen-doc-stage gen-doc-stage--mini">${p.do}</div><p><span class="gen-doc-pair__k">${ICON.ok}Do</span>${esc(p.dc)}</p></div><div class="gen-doc-pair__c gen-doc-pair__c--dont"><div class="gen-doc-stage gen-doc-stage--mini" aria-hidden="true" inert>${p.dont}</div><p><span class="gen-doc-pair__k">${ICON.no}Don't</span>${esc(p.nc)}</p></div></div></div>`;
}

function related(ids: string[], pages: PageDef[]): string {
  const prev: Record<string, string> = {
    actions: R.button.render({
      importance: "primary",
      intent: "default",
      intelligence: "none",
      size: "small",
      presentation: "default",
      state: "resting",
    }),
    inputs: uniq(
      R.input.render({
        state: "resting",
        validation: "default",
        intelligence: "none",
        format: "text",
      }),
      "rl",
    ),
    navigation:
      '<ol class="gen-head__crumbs"><li>Workspace</li><li>Requests</li><li aria-current="page">REQ-1042</li></ol>',
    feedback: ["success", "warning"]
      .map((k) =>
        R.flag.render({ status: k, size: "compact", emphasis: "default" }),
      )
      .join(""),
    data: `<span class="gen-mono">REQ-1042</span>${R.flag.render({ status: "info", size: "compact", emphasis: "default" })}`,
    intelligence: R.flag.render({
      status: "intelligence",
      size: "compact",
      emphasis: "default",
    }),
    composition: '<span class="gen-doc-mini-comp"><i></i><i></i><i></i></span>',
    /* A related card is one link: its preview holds no link or button. */
    "list-row": `<span class="gen-mono">REQ-1042</span>${R.flag.render({ status: "info", size: "compact", emphasis: "default" })}`,
    head: '<ol class="gen-head__crumbs"><li>Workspace</li><li>Requests</li><li aria-current="page">REQ-1042</li></ol>',
    "split-button":
      '<span class="gen-split"><span class="gen-btn gen-btn--primary gen-btn--compact"><span class="gen-btn__label">Create</span></span></span>',
    "action-menu":
      '<span class="gen-btn gen-btn--compact"><span class="gen-btn__label">Actions</span></span>',
    "filter-pills":
      '<span class="gen-pill gen-pill--applied"><span class="gen-pill__edit"><span class="gen-pill__field">Status:</span> <span>Open</span></span></span>',
    flag: R.flag.render({
      status: "success",
      size: "default",
      emphasis: "default",
    }),
    toast: R.flag.render({
      status: "danger",
      size: "default",
      emphasis: "default",
    }),
  };
  return `<ul class="gen-doc-related" role="list">${ids
    .map((id) => pages.find((p) => p.id === id)!)
    .map(
      (p) =>
        `<li><a class="gen-doc-related__a gen-focusable" href="../../${p.path}/"><span class="gen-doc-related__pv" aria-hidden="true" inert>${prev[p.id] ?? ""}</span><span class="gen-doc-related__t">${esc(p.title)}</span>${ICON.arrow}</a></li>`,
    )
    .join("")}</ul>`;
}

export function componentBody(
  p: PageDef,
  pages: PageDef[],
): { body: string; toc: [string, string][]; src: Section[] } {
  const c = cfg[p.id];
  const src: Section[] = c.file
    ? sections(c.file)
    : (c.guide ?? []).map(([title, body]) => ({ title, body }));
  const tabs: [string, string][] = [
    ["playground", "Playground"],
    ["variants", "Variants"],
    ["anatomy", "Anatomy"],
    ["usage", "Usage"],
    ["accessibility", "Accessibility"],
    ["code", "Code"],
  ];

  const playTab = `${c.pg.map((k) => `<div class="gen-doc-block">${playground(k)}</div>`).join("")}${c.states.map(([k, ctl, label, base]) => statesRow(k, ctl, label, base ?? {})).join("")}`;
  const varTab = c.embeds.map(([f, t]) => embed(f, t)).join("");
  const anatTab = c.anat.map(anatomy).join("");
  const guidance = src
    .filter((s) => !skip.test(s.title) && s.title !== "Accessibility")
    .map(
      (s) =>
        `<details class="gen-doc-acc"><summary class="gen-focusable"><span>${esc(s.title)}</span>${ICON.chev}</summary><div class="gen-doc-acc__body gen-doc-prose">${renderSection(s, "../../", 3).replace(/^<h3[^>]*>[^<]*<\/h3>/, "")}</div></details>`,
    )
    .join("");
  const usageTab = `<div class="gen-doc-block"><h3 class="gen-doc-h3">Do and don't</h3>${c.pairs.map(pairHtml).join("")}</div><div class="gen-doc-block"><h3 class="gen-doc-h3">Guidance</h3><div class="gen-doc-accs">${guidance}</div></div>`;
  const keyRows = c.keys
    .map(
      ([k, d]) =>
        `<tr><th scope="row"><kbd class="gen-mono gen-doc-kbd">${esc(k)}</kbd></th><td>${esc(d)}</td></tr>`,
    )
    .join("");
  const a11yTab = `<div class="gen-doc-block"><h3 class="gen-doc-h3">Keyboard</h3><div class="gen-doc-scroll" tabindex="0" role="region" aria-label="Scrollable table"><table class="gen-doc-a11y"><thead><tr><th scope="col">Key</th><th scope="col">Behavior</th></tr></thead><tbody>${keyRows}</tbody></table></div></div><div class="gen-doc-block"><h3 class="gen-doc-h3">Requirements</h3>${a11yTable(c)}</div>`;
  const first = c.pg[0] ? R[c.pg[0]] : null;
  const sample = first
    ? first.render(
        Object.fromEntries(first.controls.map((x: any) => [x.id, x.value])),
      )
    : c.anat[0]
      ? ""
      : "";
  const setup = `<link rel="stylesheet" href="${SITE_URL}mockups/mockups.css" />\n<html data-gen-mode="dark">`;
  const sid = nextId();
  const xid = nextId();
  const codeTab = `<div class="gen-doc-block"><h3 class="gen-doc-h3">Setup</h3><p class="gen-doc-cap">Link one stylesheet and set <code>data-gen-mode</code> to <code>light</code> or <code>dark</code>.</p><div class="gen-doc-codecard"><div class="gen-doc-variant__bar"><span class="gen-doc-variant__cap">HTML</span>${tools(sid, "Copy", false)}</div>${codePre(setup, sid).replace(" hidden", "")}</div></div>${sample ? `<div class="gen-doc-block"><h3 class="gen-doc-h3">Markup</h3><div class="gen-doc-codecard"><div class="gen-doc-variant__bar"><span class="gen-doc-variant__cap">${esc(first.title)}</span>${tools(xid, "Copy", false)}</div>${codePre(sample, xid).replace(" hidden", "")}</div></div>` : ""}<div class="gen-doc-block"><h3 class="gen-doc-h3">Classes</h3>${classRef(c.classes)}</div>`;

  const panels: Record<string, string> = {
    playground: playTab,
    variants: varTab,
    anatomy: anatTab,
    usage: usageTab,
    accessibility: a11yTab,
    code: codeTab,
  };
  const tablist = tabs
    .map(
      ([id, l], i) =>
        `<button type="button" role="tab" class="gen-doc-tab gen-focusable" id="tab-${id}" aria-controls="panel-${id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${l}</button>`,
    )
    .join("");
  const tabPanels = tabs
    .map(
      ([id]) =>
        `<section role="tabpanel" class="gen-doc-panel" id="panel-${id}" aria-labelledby="tab-${id}" tabindex="0">${panels[id]}</section>`,
    )
    .join("");
  const body = `<article class="gen-doc gen-doc--comp">
${pageHead(p)}
${c.hero()}
<div class="gen-doc-tabs" data-tabs><div class="gen-doc-tablist" role="tablist" aria-label="${esc(p.title)} sections">${tablist}</div>${tabPanels}</div>
<section class="gen-doc-block" aria-labelledby="rel"><h2 class="gen-doc-h2" id="rel">Related</h2>${related(c.related, pages)}</section>
</article>`;
  return {
    body,
    toc: tabs
      .map(([id, l]) => [`tab-${id}`, l] as [string, string])
      .concat([["rel", "Related"]]),
    src,
  };
}
