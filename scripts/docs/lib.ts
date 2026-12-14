/*
  Shared helpers for the docs build: markdown sections, mockup extraction, live preview cards.
*/
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { parse } from "node-html-parser";
import type { PageDef } from "./types.ts";
import {
  playgrounds,
  defaults,
  format,
  highlight,
  isBlocked,
  noteOf,
} from "../../docs/assets/playgrounds.mjs";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
export const SRC = join(ROOT, ".xe/features/design-system");
export const DOCS = join(ROOT, "docs");
export const SITE_URL = "https://xerilium.github.io/genesis/";

export const read = (p: string) => readFileSync(p, "utf8");
export const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
export { playgrounds, defaults, format, highlight };
export const R = playgrounds as any;

/* ---------- Markdown ---------- */
export const md = new MarkdownIt({ html: true });
md.core.ruler.push("heading_ids", (state: any) => {
  const used = new Set<string>();
  state.tokens.forEach((t: any, i: number) => {
    if (t.type !== "heading_open") return;
    const base = slug(state.tokens[i + 1].content);
    let id = base;
    let n = 2;
    while (used.has(id)) id = `${base}-${n++}`;
    used.add(id);
    t.attrSet("id", id);
  });
});
md.renderer.rules.table_open = () =>
  '<div class="gen-doc-scroll" tabindex="0" role="region" aria-label="Scrollable table"><table>';
md.renderer.rules.table_close = () => "</table></div>";

export interface Section {
  title: string;
  body: string;
}
export function sections(file: string): Section[] {
  const text = read(join(SRC, file)).replace(/^# .*\n/, "");
  const out: Section[] = [];
  for (const part of text.split(/^## /m).slice(1)) {
    const nl = part.indexOf("\n");
    out.push({ title: part.slice(0, nl).trim(), body: part.slice(nl + 1) });
  }
  return out;
}
export const skip =
  /^(Validation status|Validation and open decisions|Design system pages)$/;
/* Source lines that name internal vocabulary stay out of the published pages. */
export const internalTerm = /\bto[k]ens?\b/i;
export const dropInternalLines = (body: string) =>
  body
    .split("\n")
    .filter((l) => !internalTerm.test(l))
    .join("\n");
export const plain = (t: string) =>
  t
    .replace(/`/g, "")
    .replace(/\*\*/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
export function pick(file: string, titles: string[]): Section[] {
  const all = sections(file);
  return titles
    .map((t) => all.find((s) => s.title === t))
    .filter(Boolean) as Section[];
}
/* Linked references to other pages inside rendered markdown */
export const pagePath: Record<string, string> = {};
export function linkRefs(html: string, root: string): string {
  return html.replace(/<code>direction-([a-z]+)\.md<\/code>/g, (m, k) =>
    pagePath[k]
      ? `<a href="${root}${pagePath[k]}/">${esc(k[0].toUpperCase() + k.slice(1))}</a>`
      : m,
  );
}
export function renderSection(s: Section, root: string, level = 3): string {
  const html = md.render(
    `${"#".repeat(level)} ${s.title}\n${dropInternalLines(s.body).replace(/^### /gm, "#".repeat(level + 1) + " ")}`,
  );
  return linkRefs(html, root);
}
/* First paragraph under a heading, as plain text */
export function firstPara(body: string): string {
  for (const l of body.split("\n")) {
    const t = l.trim();
    if (t && !/^[-*|#>\d]/.test(t)) return plain(t);
  }
  return "";
}
/* Table rows of a markdown table in a section body */
export function tableRows(body: string): string[][] {
  return body
    .split("\n")
    .filter((l) => /^\|/.test(l) && !/^\|\s*-/.test(l))
    .slice(1)
    .map((l) =>
      l
        .split("|")
        .slice(1, -1)
        .map((c) => plain(c.trim())),
    );
}

/* ---------- Mockup extraction ---------- */
const mockCache: Record<string, ReturnType<typeof parse>> = {};
export function mock(file: string) {
  if (!mockCache[file]) {
    const src = read(join(DOCS, "mockups", `${file}.html`));
    mockCache[file] = parse(src.split('data-gen-mode="dark"')[0]);
  }
  return mockCache[file];
}
export function prefixIds(html: string, p: string): string {
  return html
    .replace(/\b(id|for)="([^"]+)"/g, (_m, a, v) => `${a}="${p}-${v}"`)
    .replace(
      /\b(aria-controls|aria-describedby|aria-labelledby)="([^"]+)"/g,
      (_m, a, v) =>
        a +
        '="' +
        v
          .split(/\s+/)
          .map((x: string) => p + "-" + x)
          .join(" ") +
        '"',
    );
}
export const clean = (h: string) =>
  h
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .replace(/> </g, "><")
    .trim();

export function groupHtml(file: string, title: string, idp = file): string {
  const g = mock(file)
    .querySelectorAll(".mk-group")
    .find((x) => x.querySelector("h3")?.text.trim() === title);
  if (!g) throw new Error(`Missing group ${file}: ${title}`);
  const copy = parse(g.innerHTML);
  copy.querySelector("h3")!.remove();
  return prefixIds(clean(copy.innerHTML), idp);
}
export function cellsOf(
  file: string,
  title: string,
  idp = file,
): { label: string; html: string }[] {
  const g = mock(file)
    .querySelectorAll(".mk-group")
    .find((x) => x.querySelector("h3")?.text.trim() === title);
  if (!g) throw new Error(`Missing group ${file}: ${title}`);
  return g.querySelectorAll(":scope > .mk-cell").map((c) => ({
    label: c.querySelector(".mk-label")?.text.trim() ?? "",
    html: prefixIds(clean(c.querySelector(".mk-demo")!.innerHTML), idp),
  }));
}
export function firstOf(file: string, selector: string, idp = file): string {
  const el = mock(file).querySelector(selector);
  return el ? prefixIds(clean(el.outerHTML), idp) : "";
}

/* ---------- Page head ---------- */
// @req FR:docs-site/pages.blurb
export function pageHead(p: PageDef): string {
  return `<header class="gen-doc-head"><p class="gen-doc-eyebrow gen-mono">${p.group}</p><h1 class="gen-doc-display">${esc(p.title)}</h1><p class="gen-doc-lede">${esc(p.blurb)}</p></header>`;
}

/* ---------- Preview cards ---------- */
let uid = 0;
export const nextId = () => `code-${++uid}`;
const btn = (attrs: string, label: string) =>
  `<button type="button" class="gen-btn gen-btn--subtle gen-btn--compact gen-focusable" ${attrs}><span class="gen-btn__label">${label}</span></button>`;
export function tools(
  id: string,
  copyLabel = "Copy HTML",
  flip = true,
): string {
  return `<div class="gen-doc-tools">${flip ? btn('data-flip aria-pressed="false" title="Preview this example in the other mode"', "Flip mode") : ""}${btn(`data-code-toggle aria-expanded="false" aria-controls="${id}"`, "Code")}${btn(`data-code-copy="${id}"`, copyLabel)}<span class="gen-sr" role="status" data-copy-status></span></div>`;
}
export function codePre(html: string, id: string): string {
  return `<pre class="gen-doc-code" id="${id}" hidden tabindex="0"><code>${highlight(format(html))}</code></pre>`;
}
export function variant(label: string, html: string, wide = false): string {
  const id = nextId();
  return `<figure class="gen-doc-variant${wide ? " gen-doc-variant--wide" : ""}"><div class="gen-doc-variant__bar"><figcaption>${esc(label)}</figcaption>${tools(id)}</div><div class="gen-doc-stage">${html}</div>${codePre(html, id)}</figure>`;
}
export function embed(file: string, title: string, heading = true): string {
  const cells = cellsOf(file, title);
  const body = cells.length
    ? cells.map((c) => variant(c.label, c.html)).join("")
    : variant(title, groupHtml(file, title), true);
  return `<section class="gen-doc-set" aria-labelledby="set-${slug(file + title)}">${heading ? `<h3 id="set-${slug(file + title)}">${esc(title)}</h3>` : ""}<div class="gen-doc-grid">${body}</div></section>`;
}

// @req FR:docs-playground/play.control
// @req FR:docs-playground/play.options
// @req FR:docs-playground/controls.blocked
// @req FR:docs-playground/controls.blocked.note
// @req FR:docs-playground/play-access.keyboard
// @req FR:docs-playground/play-access.names
function controlHtml(key: string, c: any, state: any, off?: any): string {
  const opts = c.options
    .map(
      ([v, l]: string[]) =>
        `<label class="gen-doc-opt"><input type="radio" name="${key}-${c.id}" value="${v}"${state[c.id] === v ? " checked" : ""}${isBlocked(off, v) ? " disabled" : ""} /><span>${esc(l)}</span></label>`,
    )
    .join("");
  return `<fieldset class="gen-doc-ctl" data-control="${c.id}"><legend>${esc(c.label)}</legend><div class="gen-doc-opts">${opts}</div><p class="gen-hint gen-doc-note" data-note${off ? "" : " hidden"}>${esc(noteOf(off))}</p></fieldset>`;
}

// @req FR:docs-playground/controls.theme
// @req FR:docs-playground/play-access.names
function themeControl(key: string): string {
  return `<fieldset class="gen-doc-ctl"><legend>Theme</legend><div class="gen-doc-opts"><label class="gen-doc-opt"><input type="radio" name="${key}-theme" value="auto" checked /><span>Page</span></label><label class="gen-doc-opt"><input type="radio" name="${key}-theme" value="light" /><span>Light</span></label><label class="gen-doc-opt"><input type="radio" name="${key}-theme" value="dark" /><span>Dark</span></label></div></fieldset>`;
}

// @req FR:docs-playground/play.@attr
// @req FR:docs-playground/play.first
// @req FR:docs-playground/play.output
export function playground(key: string): string {
  const pg = R[key];
  const state = defaults(pg);
  const dis = pg.disabled(state);
  const id = nextId();
  const controls = pg.controls
    .map((c: any) => controlHtml(key, c, state, dis[c.id]))
    .join("");
  const html = pg.render(state);
  return `<div class="gen-doc-play" data-playground="${key}"><div class="gen-doc-variant__bar"><span class="gen-doc-variant__cap">${esc(pg.title)} playground</span>${tools(id)}</div><div class="gen-doc-stage gen-doc-stage--play" data-stage aria-live="polite">${html}</div><form class="gen-doc-play__controls" aria-label="${esc(pg.title)} options" onsubmit="return false">${controls}${themeControl(key)}</form>${codePre(html, id)}</div>`;
}

/* One row of the component across a control's values */
export function statesRow(
  key: string,
  control: string,
  label: string,
  base: Record<string, string> = {},
): string {
  const pg = R[key];
  const c = pg.controls.find((x: any) => x.id === control);
  const st = { ...defaults(pg), ...base };
  const items = c.options
    .map(
      ([v, l]: string[]) =>
        `<div class="gen-doc-state"><div class="gen-doc-state__demo">${pg
          .render({ ...st, [control]: v })
          .replace(/id="pg-/g, `id="st-${control}-${v}-`)
          .replace(
            /(for|aria-describedby)="pg-/g,
            `$1="st-${control}-${v}-`,
          )}</div><span class="gen-mono gen-doc-state__l">${esc(l)}</span></div>`,
    )
    .join("");
  return `<section class="gen-doc-set"><h3>${esc(label)}</h3><div class="gen-doc-states">${items}</div></section>`;
}

/* ---------- Anatomy ---------- */
export interface Anat {
  title: string;
  html: () => string;
  parts: [string, string][];
}
export const anatomies: Record<string, Anat> = {
  button: {
    title: "Button",
    html: () =>
      R.button.render({
        importance: "primary",
        intent: "default",
        intelligence: "hero",
        size: "medium",
        presentation: "default",
        withIcon: true,
        state: "resting",
      }),
    parts: [
      ["Container", ".gen-btn"],
      ["Glow (hero)", ".gen-btn__glow"],
      ["Icon", ".gen-icon"],
      ["Label", ".gen-btn__label"],
    ],
  },
  input: {
    title: "Text field",
    html: () =>
      R.input.render({
        state: "filled",
        validation: "warning",
        intelligence: "contextual",
        format: "text",
      }),
    parts: [
      ["Field", ".gen-field"],
      ["Label", ".gen-field__label"],
      ["Control", ".gen-input"],
      ["Message", ".gen-msg"],
      ["Suggestion (contextual)", ".gen-suggest"],
    ],
  },
  flag: {
    title: "Flag",
    html: () =>
      R.flag.render({
        status: "success",
        size: "default",
        emphasis: "default",
      }),
    parts: [
      ["Container", ".gen-flag"],
      ["Icon", ".gen-icon"],
      ["Label", ".gen-flag__label"],
    ],
  },
  toast: {
    title: "Toast",
    html: () => R.toast.render({ kind: "danger", action: "one" }),
    parts: [
      ["Container", ".gen-toast"],
      ["Icon", ".gen-toast__icon"],
      ["Title", ".gen-toast__title"],
      ["Message", ".gen-toast__text"],
      ["Action", ".gen-toast__actions .gen-btn"],
      ["Close", "[data-close-toast]"],
    ],
  },
  row: {
    title: "List row",
    html: () =>
      R["list-row"].render({ state: "default", intelligence: "none" }),
    parts: [
      ["Row", ".gen-row"],
      ["Selection", ".gen-row__check"],
      ["Title", ".gen-row__title"],
      ["Metadata", ".gen-row__meta"],
      ["Trailing area", ".gen-row__trail"],
      ["Status flag", ".gen-row__trail .gen-flag"],
      ["Overflow action", ".gen-row__trail .gen-btn"],
    ],
  },
  head: {
    title: "Page head",
    html: () => groupHtml("head", "Page head"),
    parts: [
      ["Head", ".gen-head"],
      ["Breadcrumb", ".gen-head__crumbs"],
      ["Title", ".gen-head__title"],
      ["Actions", ".gen-head__actions"],
      ["Description", ".gen-head__desc"],
      ["Metadata", ".gen-head__meta"],
    ],
  },
  split: {
    title: "Split button",
    html: () =>
      R.split.render({ importance: "primary", size: "medium", state: "open" }),
    parts: [
      ["Group", ".gen-split"],
      ["Main segment", ".gen-split > .gen-btn:first-child"],
      ["Menu segment", ".gen-split > .gen-btn--icon"],
      ["Menu", ".gen-menu"],
    ],
  },
  menu: {
    title: "Action menu",
    html: () =>
      R.menu.render({ open: "open", material: "solid", item: "hover" }),
    parts: [
      ["Host", ".gen-menu-host"],
      ["Trigger", "[aria-haspopup]"],
      ["Menu", ".gen-menu"],
      ["Item", ".gen-menu__item"],
      ["Icon", ".gen-menu__icon"],
      ["Keyboard hint", ".gen-menu__hint"],
      ["Separator", ".gen-menu__sep"],
      ["Danger item", ".gen-menu__item--danger"],
    ],
  },
  pill: {
    title: "Filter pill",
    html: () =>
      R.pill.render({ form: "applied", state: "resting", count: "no" }) +
      R.pill.render({ form: "toggle", state: "pressed", count: "yes" }),
    parts: [
      ["Applied pill", ".gen-pill--applied"],
      ["Edit button", ".gen-pill__edit"],
      ["Field", ".gen-pill__field"],
      ["Remove button", ".gen-pill__close"],
      ["Count", ".gen-pill__count"],
    ],
  },
  headAi: {
    title: "Page head with contextual intelligence",
    html: () => groupHtml("head", "Page head with contextual intelligence"),
    parts: [
      ["Head with wash", ".gen-head--wash"],
      ["Title", ".gen-head__title"],
      ["Intelligence flag", ".gen-flag--ai"],
      ["Actions", ".gen-head__actions"],
    ],
  },
};
export function anatomy(key: string): string {
  const a = anatomies[key];
  const items = a.parts
    .map(
      ([l, sel], i) =>
        `<li><button type="button" class="gen-doc-part gen-focusable" data-part="${esc(sel)}" data-n="${i + 1}"><span class="gen-doc-part__n" aria-hidden="true">${i + 1}</span><span class="gen-doc-part__l">${esc(l)}</span><code>${esc(sel)}</code></button></li>`,
    )
    .join("");
  return `<section class="gen-doc-set"><h3>${esc(a.title)}</h3><div class="gen-doc-anat" data-anatomy><div class="gen-doc-stage gen-doc-stage--anat" data-anatomy-stage>${a.html()}</div><ol class="gen-doc-parts">${items}</ol></div></section>`;
}
