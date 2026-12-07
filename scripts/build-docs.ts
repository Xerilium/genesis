/*
  Builds the Genesis design-language site into docs/.
  Source: .xe/features/design-system/direction*.md, docs/mockups/*.html.
  Run: pnpm docs:build
*/
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import MarkdownIt from "markdown-it";
import { parse } from "node-html-parser";
import {
  playgrounds,
  defaults,
  format,
  highlight,
} from "../docs/assets/playgrounds.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const SRC = join(ROOT, ".xe/features/design-system");
const DOCS = join(ROOT, "docs");
const SITE_URL = "https://xerilium.github.io/genesis/";

const read = (p: string) => readFileSync(p, "utf8");
const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/<[^>]+>/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/* ---------- Page model ---------- */
interface PageDef {
  group: "Foundations" | "Components" | "Resources";
  id: string;
  title: string;
  path: string; // directory under docs, no trailing slash
  blurb: string;
  kind: "foundation" | "component" | "resource" | "mockups";
}

const direction = read(join(SRC, "direction.md"));

/* "What it establishes" text per page comes from the direction's page table */
const established: Record<string, string> = {};
for (const m of direction.matchAll(
  /^\| \d\d\s+\| ([^|]+?)\s+\| ([^|]+?)\s+\|$/gm,
))
  established[m[1]] = m[2];

const pages: PageDef[] = [
  {
    group: "Foundations",
    id: "color",
    title: "Color",
    path: "foundations/color",
    blurb: "Deep, rich neutrals with saturated electric colors.",
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "typography",
    title: "Typography",
    path: "foundations/typography",
    blurb:
      "Geist Sans for interface and reading, Geist Mono for technical information.",
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "geometry",
    title: "Geometry",
    path: "foundations/geometry",
    blurb: "Spacing, radius, and density: orthogonal, restrained, and precise.",
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "layering",
    title: "Layering",
    path: "foundations/layering",
    blurb: established["Layering"],
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "motion",
    title: "Motion and Flux",
    path: "foundations/motion",
    blurb: established["Motion and Flux"],
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "composition",
    title: "Composition",
    path: "foundations/composition",
    blurb: established["Composition"],
    kind: "foundation",
  },
  {
    group: "Components",
    id: "actions",
    title: "Actions",
    path: "components/actions",
    blurb: established["Actions"],
    kind: "component",
  },
  {
    group: "Components",
    id: "inputs",
    title: "Inputs and selection",
    path: "components/inputs",
    blurb: established["Inputs and selection"],
    kind: "component",
  },
  {
    group: "Components",
    id: "navigation",
    title: "Navigation",
    path: "components/navigation",
    blurb: established["Navigation"],
    kind: "component",
  },
  {
    group: "Components",
    id: "feedback",
    title: "Feedback",
    path: "components/feedback",
    blurb: established["Feedback"],
    kind: "component",
  },
  {
    group: "Components",
    id: "data",
    title: "Data and tables",
    path: "components/data",
    blurb: established["Data"],
    kind: "component",
  },
  {
    group: "Components",
    id: "intelligence",
    title: "Intelligence",
    path: "components/intelligence",
    blurb: established["Intelligence"],
    kind: "component",
  },
  {
    group: "Resources",
    id: "principles",
    title: "Design principles",
    path: "resources/principles",
    blurb: "Vision, philosophy, foundation, and what to avoid.",
    kind: "resource",
  },
  {
    group: "Resources",
    id: "voice",
    title: "Voice",
    path: "resources/voice",
    blurb: "Plain language, short sentences, clear intent.",
    kind: "resource",
  },
  {
    group: "Resources",
    id: "mockups",
    title: "Component mockups",
    path: "mockups",
    blurb: "Static mockups of ten base components, light and dark.",
    kind: "mockups",
  },
];
const byId = Object.fromEntries(pages.map((p) => [p.id, p]));

/* ---------- Markdown ---------- */
const md = new MarkdownIt({ html: true, typographer: false });
md.core.ruler.push("heading_ids", (state) => {
  const used = new Set<string>();
  state.tokens.forEach((t, i) => {
    if (t.type !== "heading_open") return;
    let id = slug(state.tokens[i + 1].content);
    let n = 2;
    const base = id;
    while (used.has(id)) id = `${base}-${n++}`;
    used.add(id);
    t.attrSet("id", id);
  });
});
md.renderer.rules.table_open = () =>
  '<div class="gen-doc-scroll" tabindex="0" role="region" aria-label="Scrollable table"><table>';
md.renderer.rules.table_close = () => "</table></div>";

interface Section {
  title: string;
  body: string;
}
function sections(file: string): Section[] {
  const text = read(join(SRC, file)).replace(/^# .*\n/, "");
  const out: Section[] = [];
  for (const part of text.split(/^## /m).slice(1)) {
    const nl = part.indexOf("\n");
    out.push({ title: part.slice(0, nl).trim(), body: part.slice(nl + 1) });
  }
  return out;
}
const skip =
  /^(Validation status|Validation and open decisions|Design system pages)$/;
function renderSections(list: Section[], root: string): string {
  return list
    .filter((s) => !skip.test(s.title))
    .map((s) => {
      const body = s.body
        .split("\n")
        .filter((l) => !/\btokens?\b/i.test(l))
        .join("\n");
      return linkRefs(md.render(`## ${s.title}\n${body}`), root);
    })
    .join("\n");
}
const refMap: Record<string, string> = {
  actions: "components/actions",
  inputs: "components/inputs",
  intelligence: "components/intelligence",
  navigation: "components/navigation",
  feedback: "components/feedback",
  data: "components/data",
  layering: "foundations/layering",
  composition: "foundations/composition",
  motion: "foundations/motion",
};
function linkRefs(html: string, root: string): string {
  return html.replace(/<code>direction-([a-z]+)\.md<\/code>/g, (m, k) => {
    const p = byId[k === "motion" ? "motion" : k];
    return p ? `<a href="${root}${p.path}/">${esc(p.title)}</a>` : m;
  });
}
const pick = (file: string, titles: string[]) => {
  const all = sections(file);
  return titles
    .map((t) => all.find((s) => s.title === t))
    .filter(Boolean) as Section[];
};

/* ---------- Mockup extraction ---------- */
const mockHtml: Record<string, ReturnType<typeof parse>> = {};
function mock(file: string) {
  if (!mockHtml[file]) {
    const src = read(join(DOCS, "mockups", `${file}.html`));
    const light = src.split('data-gen-mode="dark"')[0];
    mockHtml[file] = parse(light);
  }
  return mockHtml[file];
}
function prefixIds(html: string, p: string): string {
  return html
    .replace(/\b(id|for)="([^"]+)"/g, (_m, a, v) => `${a}="${p}-${v}"`)
    .replace(
      /\b(aria-controls|aria-describedby|aria-labelledby)="([^"]+)"/g,
      (_m, a, v) =>
        `${a}="${v
          .split(/\s+/)
          .map((x: string) => `${p}-${x}`)
          .join(" ")}"`,
    );
}
const clean = (h: string) =>
  h
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/\s+/g, " ")
    .replace(/> </g, "><")
    .trim();

const btn = (attrs: string, label: string, extra = "") =>
  `<button type="button" class="gen-btn gen-btn--subtle gen-btn--compact gen-focusable" ${attrs}><span class="gen-btn__label">${label}</span></button>${extra}`;

function tools(id: string, copyLabel = "Copy HTML", flip = true): string {
  return `<div class="gen-doc-tools">${flip ? btn('data-flip aria-pressed="false" title="Preview this example in the other mode"', "Flip mode") : ""}${btn(`data-code-toggle aria-expanded="false" aria-controls="${id}"`, "Code")}${btn(`data-code-copy="${id}"`, copyLabel)}<span class="gen-sr" role="status" data-copy-status></span></div>`;
}
function codePre(html: string, id: string): string {
  return `<pre class="gen-doc-code" id="${id}" hidden tabindex="0"><code>${highlight(format(html))}</code></pre>`;
}

let uid = 0;
function variant(label: string, html: string, wide = false): string {
  const id = `code-${++uid}`;
  return `<figure class="gen-doc-variant${wide ? " gen-doc-variant--wide" : ""}"><div class="gen-doc-variant__bar"><figcaption>${esc(label)}</figcaption>${tools(id)}</div><div class="gen-doc-stage">${html}</div>${codePre(html, id)}</figure>`;
}

function embed(file: string, title: string): string {
  const doc = mock(file);
  const group = doc
    .querySelectorAll(".mk-group")
    .find((g) => g.querySelector("h3")?.text.trim() === title);
  if (!group) throw new Error(`Missing group ${file}: ${title}`);
  const cells = group.querySelectorAll(":scope > .mk-cell");
  let body: string;
  if (cells.length) {
    body = cells
      .map((c) => {
        const label = c.querySelector(".mk-label")?.text.trim() ?? "";
        const demo = c.querySelector(".mk-demo")!;
        return variant(label, prefixIds(clean(demo.innerHTML), file));
      })
      .join("");
  } else {
    const copy = parse(group.innerHTML);
    copy.querySelector("h3")!.remove();
    body = variant(title, prefixIds(clean(copy.innerHTML), file), true);
  }
  return `<section class="gen-doc-set" aria-labelledby="set-${slug(file + title)}"><h3 id="set-${slug(file + title)}">${esc(title)}</h3><div class="gen-doc-grid">${body}</div></section>`;
}

function playground(key: string): string {
  const pg = playgrounds[key];
  const state = defaults(pg);
  const dis = pg.disabled(state);
  const id = `code-${++uid}`;
  const controls = pg.controls
    .map((c: any) => {
      const off = dis[c.id];
      const opts = c.options
        .map(
          ([v, l]: string[]) =>
            `<label class="gen-doc-opt"><input type="radio" name="${key}-${c.id}" value="${v}"${state[c.id] === v ? " checked" : ""}${off ? " disabled" : ""} /><span>${esc(l)}</span></label>`,
        )
        .join("");
      return `<fieldset class="gen-doc-ctl" data-control="${c.id}"><legend>${esc(c.label)}</legend><div class="gen-doc-opts">${opts}</div><p class="gen-hint gen-doc-note" data-note${off ? "" : " hidden"}>${off ? esc(off) : ""}</p></fieldset>`;
    })
    .join("");
  const html = pg.render(state);
  return `<section class="gen-doc-set" aria-labelledby="pg-${key}"><h3 id="pg-${key}">${esc(pg.title)} playground</h3><div class="gen-doc-play" data-playground="${key}"><div class="gen-doc-variant__bar"><span class="gen-doc-variant__cap">Live preview</span>${tools(id)}</div><div class="gen-doc-stage gen-doc-stage--play" data-stage aria-live="polite">${html}</div><form class="gen-doc-play__controls" aria-label="${esc(pg.title)} options" onsubmit="return false">${controls}</form>${codePre(html, id)}</div></section>`;
}

/* ---------- Foundations demos ---------- */
const css = read(join(DOCS, "mockups/mockups.css"));
function ramp(prefix: string): [string, string][] {
  const out: [string, string][] = [];
  for (const m of css.matchAll(
    new RegExp(`--gen-color-${prefix}-(\\d+): (#[0-9a-fA-F]{6});`, "g"),
  ))
    out.push([`${prefix}-${m[1]}`, m[2].toUpperCase()]);
  return out;
}
function swatches(
  items: [string, string][],
  varPrefix = "--gen-color-",
): string {
  return `<ul class="gen-doc-sw" role="list">${items
    .map(
      ([n, v]) =>
        `<li><span class="gen-doc-sw__chip" style="background:var(${varPrefix}${n})"></span><span class="gen-doc-sw__name">${esc(n)}</span><span class="gen-mono gen-doc-sw__val">${v}</span></li>`,
    )
    .join("")}</ul>`;
}
function roleSwatches(roles: string[]): string {
  return `<ul class="gen-doc-sw" role="list">${roles
    .map(
      (r) =>
        `<li><span class="gen-doc-sw__chip" style="background:var(--gen-color-${r})"></span><span class="gen-doc-sw__name">${esc(r)}</span><span class="gen-mono gen-doc-sw__val" data-gen-var="--gen-color-${r}"></span></li>`,
    )
    .join("")}</ul>`;
}

function colorDemos(): string {
  const accents: [string, string][] = [
    ["accent-cyan", "#00C8FF"],
    ["accent-blue", "#3B7BFF"],
    ["accent-violet", "#7A4DFF"],
    ["accent-orchid", "#C64DFF"],
  ];
  const fills: [string, string][] = [
    ["fill-start", "#0069CE"],
    ["fill-mid", "#4146D9"],
    ["fill-end", "#822AC2"],
  ];
  const rolesSurface = [
    "surface-canvas",
    "surface-base",
    "surface-raised",
    "surface-sunken",
    "surface-overlay",
    "surface-inverse",
  ];
  const rolesText = [
    "text-primary",
    "text-secondary",
    "text-tertiary",
    "text-disabled",
    "text-link",
    "text-on-fill",
  ];
  const rolesBorder = [
    "border-subtle",
    "border-default",
    "border-strong",
    "border-focus",
  ];
  const rolesStatus = [
    "status-success-foreground",
    "status-warning-foreground",
    "status-danger-foreground",
    "status-info-foreground",
    "status-success-background",
    "status-warning-background",
    "status-danger-background",
    "status-info-background",
  ];
  const pairs = [
    ["text-primary", "surface-canvas"],
    ["text-secondary", "surface-base"],
    ["text-tertiary", "surface-base"],
    ["text-link", "surface-base"],
    ["status-success-foreground", "status-success-background"],
    ["status-warning-foreground", "status-warning-background"],
    ["status-danger-foreground", "status-danger-background"],
    ["status-info-foreground", "status-info-background"],
  ];
  return `
<section class="gen-doc-set" aria-labelledby="c-acc"><h3 id="c-acc">Accents</h3><p class="gen-hint">Referential colors for rims, halos, and Flux. Never under text.</p>${swatches(accents)}</section>
<section class="gen-doc-set" aria-labelledby="c-fill"><h3 id="c-fill">Text-bearing fills</h3><p class="gen-hint">White text passes 4.5:1 along the whole fill.</p>${swatches(fills)}<div class="gen-doc-fillbar" aria-hidden="true"></div></section>
<section class="gen-doc-set" aria-labelledby="c-neu"><h3 id="c-neu">Neutral ramp</h3>${swatches(ramp("neutral"))}</section>
<section class="gen-doc-set" aria-labelledby="c-brand"><h3 id="c-brand">Brand ramp</h3>${swatches(ramp("brand"))}</section>
<section class="gen-doc-set" aria-labelledby="c-roles"><h3 id="c-roles">Role values in the current mode</h3><p class="gen-hint">Switch the page mode to compare light and dark.</p><h4>Surface</h4>${roleSwatches(rolesSurface)}<h4>Text</h4>${roleSwatches(rolesText)}<h4>Border</h4>${roleSwatches(rolesBorder)}<h4>Status</h4>${roleSwatches(rolesStatus)}</section>
<section class="gen-doc-set" aria-labelledby="c-con"><h3 id="c-con">Contrast in the current mode</h3><div class="gen-doc-scroll" tabindex="0" role="region" aria-label="Scrollable table"><table><thead><tr><th>Text</th><th>Surface</th><th>Sample</th><th>Ratio</th></tr></thead><tbody>${pairs
    .map(
      ([f, b]) =>
        `<tr data-contrast data-fg="--gen-color-${f}" data-bg="--gen-color-${b}"><td>${f}</td><td>${b}</td><td><span class="gen-doc-chip" style="color:var(--gen-color-${f});background:var(--gen-color-${b})">Aa</span></td><td class="gen-mono" data-ratio></td></tr>`,
    )
    .join("")}</tbody></table></div></section>
<section class="gen-doc-set" aria-labelledby="c-sem"><h3 id="c-sem">Semantic color with a label</h3><p class="gen-hint">Status never depends on color alone.</p><div class="gen-doc-grid">${variant("Flags", ["success", "info", "warning", "danger"].map((k) => playgrounds.flag.render({ kind: k, size: "default", emphasis: "default" })).join(""))}</div></section>`;
}

function typographyDemos(): string {
  const scale = [
    [
      "Title 1",
      "var(--gen-font-size-title-1)",
      "var(--gen-font-line-title-1)",
      "300",
      "Review quarterly access changes",
    ],
    [
      "Title 3",
      "var(--gen-font-size-title-3)",
      "var(--gen-font-line-title-3)",
      "300",
      "Open requests and recent activity",
    ],
    [
      "Body large",
      "var(--gen-font-size-body-large)",
      "var(--gen-font-line-body-large)",
      "400",
      "Check the summary, add comments, and approve or return the request.",
    ],
    [
      "Body",
      "var(--gen-font-size-body)",
      "var(--gen-font-line-body)",
      "400",
      "Check the summary, add comments, and approve or return the request.",
    ],
    [
      "Caption",
      "var(--gen-font-size-caption)",
      "var(--gen-font-line-caption)",
      "400",
      "Updated by the system at the end of each run.",
    ],
  ];
  const weights = [
    ["200", "Display"],
    ["300", "Heading"],
    ["400", "Body"],
    ["500", "Control"],
    ["600", "Strong"],
  ];
  return `
<section class="gen-doc-set" aria-labelledby="t-scale"><h3 id="t-scale">Type scale</h3><div class="gen-doc-type">${scale
    .map(
      ([n, s, l, w, t]) =>
        `<div class="gen-doc-type__row"><span class="gen-doc-type__name">${n}</span><span class="gen-doc-type__sample" style="font-size:${s};line-height:${l};font-weight:${w}">${t}</span></div>`,
    )
    .join("")}</div></section>
<section class="gen-doc-set" aria-labelledby="t-weight"><h3 id="t-weight">Geist Sans weights</h3><div class="gen-doc-type">${weights
    .map(
      ([w, r]) =>
        `<div class="gen-doc-type__row"><span class="gen-doc-type__name">${w} ${r}</span><span class="gen-doc-type__sample" style="font-size:${Number(w) === 200 ? "2rem" : "1.5rem"};line-height:1.25;font-weight:${w}">Engineered precision</span></div>`,
    )
    .join(
      "",
    )}</div><p class="gen-hint">Weight 200 is for text of 32px or larger.</p></section>
<section class="gen-doc-set" aria-labelledby="t-mono"><h3 id="t-mono">Geist Mono</h3><div class="gen-doc-type"><div class="gen-doc-type__row"><span class="gen-doc-type__name">Identifier</span><span class="gen-mono">REQ-1042</span></div><div class="gen-doc-type__row"><span class="gen-doc-type__name">Timestamp</span><span class="gen-mono">2035-03-14 09:42:07</span></div><div class="gen-doc-type__row"><span class="gen-doc-type__name">Metric</span><span class="gen-mono">1,284.50 ms</span></div></div></section>
<section class="gen-doc-set" aria-labelledby="t-head"><h3 id="t-head">Heading treatment</h3><p class="gen-doc-accent">Sentence-cased heading with the accent line</p></section>`;
}

function geometryDemos(): string {
  const space: [string, string][] = [
    ["0px", "No separation"],
    ["4px", "Minimal internal spacing"],
    ["8px", "Closely related elements"],
    ["12px", "Compact component spacing"],
    ["16px", "Standard internal spacing"],
    ["24px", "Generous component spacing"],
    ["32px", "Related content groups"],
    ["48px", "Distinct content groups"],
    ["64px", "Major section separation"],
    ["96px", "Large structural separation"],
  ];
  const radius: [string, string, string][] = [
    ["0px", "none", "Structural elements"],
    ["2px", "sm", "Compact elements"],
    ["4px", "md", "Standard controls"],
    ["8px", "xl", "Large or floating surfaces"],
    ["Full", "full", "Radios, toggles, filter pills"],
  ];
  return `
<section class="gen-doc-set" aria-labelledby="g-space"><h3 id="g-space">Spacing ramp</h3><ul class="gen-doc-space" role="list">${space
    .map(
      ([v, p]) =>
        `<li><span class="gen-mono gen-doc-space__v">${v}</span><span class="gen-doc-space__bar" style="inline-size:${v === "0px" ? "1px" : v}"></span><span class="gen-doc-space__p">${p}</span></li>`,
    )
    .join("")}</ul></section>
<section class="gen-doc-set" aria-labelledby="g-rad"><h3 id="g-rad">Radius</h3><ul class="gen-doc-rad" role="list">${radius
    .map(
      ([v, k, p]) =>
        `<li><span class="gen-doc-rad__box" style="border-radius:var(--gen-shape-radius-${k})"></span><span class="gen-mono">${v}</span><span class="gen-doc-space__p">${p}</span></li>`,
    )
    .join("")}</ul></section>
${embed("button", "Size")}`;
}

function layeringDemos(): string {
  const menu = mock("action-menu").querySelector(".gen-menu");
  const glassMenu = menu
    ? menu.outerHTML
        .replace('class="gen-menu', 'class="gen-menu gen-menu--glass')
        .replace(/\sid="[^"]*"/, "")
        .replace(/\shidden(="")?/, "")
    : "";
  return `
<section class="gen-doc-set" aria-labelledby="l-el"><h3 id="l-el">Elevation</h3><ul class="gen-doc-elev" role="list"><li><span class="gen-doc-elev__box" style="box-shadow:none"></span><strong>L0 Resting</strong><span class="gen-hint">Integrated into the canvas</span></li><li><span class="gen-doc-elev__box" style="box-shadow:var(--gen-shape-elevation-1)"></span><strong>L1 Raised</strong><span class="gen-hint">Tonal separation and a shallow shadow</span></li><li><span class="gen-doc-elev__box" style="box-shadow:var(--gen-shape-elevation-2)"></span><strong>L2 Floating</strong><span class="gen-hint">A defined shadow with depth</span></li></ul></section>
<section class="gen-doc-set" aria-labelledby="l-gl"><h3 id="l-gl">Glass over content</h3><div class="gen-doc-glass"><div class="gen-doc-glass__back" aria-hidden="true"><span></span><span></span><span></span></div>${glassMenu ? `<div class="gen-doc-glass__front">${prefixIds(clean(glassMenu), "glass")}</div>` : ""}</div></section>
${embed("action-menu", "Live menu")}`;
}

function motionDemos(): string {
  const dur = [
    ["immediate", "100ms"],
    ["small", "150ms"],
    ["standard", "200ms"],
    ["expand", "250ms"],
    ["large", "300ms"],
  ];
  const ease = [
    ["out", "Ease out"],
    ["in", "Ease in"],
    ["in-out", "Ease in-out"],
    ["linear", "Linear"],
  ];
  const opt = (
    name: string,
    items: string[][],
    sel: string,
    fmt: (a: string[]) => string,
  ) =>
    `<fieldset class="gen-doc-ctl"><legend>${name}</legend><div class="gen-doc-opts">${items.map((i) => `<label class="gen-doc-opt"><input type="radio" name="mo-${name}" value="${i[0]}"${i[0] === sel ? " checked" : ""} /><span>${fmt(i)}</span></label>`).join("")}</div></fieldset>`;
  return `
<section class="gen-doc-play" data-motion aria-labelledby="m-tr"><h3 id="m-tr">Timing and easing</h3><div class="gen-doc-play__grid"><div class="gen-doc-play__main"><div class="gen-doc-stage gen-doc-stage--play gen-doc-motion"><span class="gen-doc-motion__track" aria-hidden="true"><span class="gen-doc-motion__dot" data-dot></span></span><div><button type="button" class="gen-btn gen-btn--primary gen-focusable" data-play><span class="gen-btn__label">Play</span></button> <span class="gen-hint" data-motion-note>Moves 240px with the chosen duration and easing.</span></div></div></div><form class="gen-doc-play__controls" aria-label="Motion options" onsubmit="return false">${opt("Duration", dur, "standard", (i) => `${i[1]}`)}${opt("Easing", ease, "in-out", (i) => i[1])}</form></div></section>
${embed("button", "Intelligent operation in progress")}
<section class="gen-doc-set" aria-labelledby="m-sk"><h3 id="m-sk">Loading</h3><div class="gen-doc-grid">${variant("Skeleton and spinner", '<div class="gen-head" aria-busy="true"><span class="gen-skeleton" style="inline-size:96px"></span><span class="gen-skeleton" style="inline-size:40%;block-size:24px"></span><span class="gen-skeleton" style="inline-size:64%"></span><span class="gen-sr">Loading request</span></div>', true)}</div></section>`;
}

/* ---------- Anatomy, guidance, search ---------- */
function groupHtml(file: string, title: string): string {
  const g = mock(file)
    .querySelectorAll(".mk-group")
    .find((x) => x.querySelector("h3")?.text.trim() === title)!;
  const copy = parse(g.innerHTML);
  copy.querySelector("h3")!.remove();
  return prefixIds(clean(copy.innerHTML), file);
}
interface Anat {
  title: string;
  html: () => string;
  parts: [string, string][];
}
const R = playgrounds as any;
const anatomies: Record<string, Anat> = {
  button: {
    title: "Button",
    html: () =>
      R.button.render({
        importance: "primary",
        intent: "standard",
        intelligence: "hero",
        size: "medium",
        presentation: "icon-text",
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
      R.flag.render({ kind: "success", size: "default", emphasis: "default" }),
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
      R.row.render({ state: "resting", intelligence: "none", status: "info" }),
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
function anatomy(key: string): string {
  const a = anatomies[key];
  const html = a.html();
  const items = a.parts
    .map(
      ([l, sel], i) =>
        `<li><button type="button" class="gen-doc-part gen-focusable" data-part="${esc(sel)}" data-n="${i + 1}"><span class="gen-doc-part__n" aria-hidden="true">${i + 1}</span><span class="gen-doc-part__l">${esc(l)}</span><code>${esc(sel)}</code></button></li>`,
    )
    .join("");
  return `<section class="gen-doc-set" aria-labelledby="an-${key}"><h3 id="an-${key}">Anatomy: ${esc(a.title)}</h3><div class="gen-doc-anat" data-anatomy><div class="gen-doc-stage gen-doc-stage--anat" data-anatomy-stage>${html}</div><ol class="gen-doc-parts">${items}</ol></div></section>`;
}

const plain = (t: string) =>
  t
    .replace(/`/g, "")
    .replace(/\*\*/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
function guidance(list: Section[]): string {
  const dos: string[] = [];
  const donts: string[] = [];
  const seen = new Set<string>();
  for (const sec of list) {
    if (skip.test(sec.title)) continue;
    for (const line of sec.body.split("\n")) {
      const m = line.match(/^[-*] (.+)$/);
      if (!m) continue;
      const t = plain(m[1]).trim();
      if (
        t.length > 130 ||
        t.length < 12 ||
        /\btokens?\b/i.test(t) ||
        seen.has(t)
      )
        continue;
      seen.add(t);
      if (/^(Avoid|Do not|Don't|Never|No )/i.test(t)) donts.push(t);
      else if (
        /^(Use|Prefer|Keep|Reserve|Always|Make|Show|Pair|Group)\b/i.test(t)
      )
        dos.push(t);
    }
  }
  if (dos.length < 2 && donts.length < 2) return "";
  const li = (a: string[]) =>
    a
      .slice(0, 5)
      .map((t) => `<li>${esc(t)}</li>`)
      .join("");
  const ok =
    '<svg class="gen-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M2 8a6 6 0 1 1 12 0A6 6 0 0 1 2 8m6-7a7 7 0 1 0 0 14A7 7 0 0 0 8 1m2.85 5.85a.5.5 0 0 0-.7-.7l-2.9 2.9-1.4-1.4a.5.5 0 1 0-.7.7L6.9 10.1c.2.2.5.2.7 0z"/></svg>';
  const no =
    '<svg class="gen-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M8 1a7 7 0 1 1 0 14A7 7 0 0 1 8 1m0 1a6 6 0 1 0 0 12A6 6 0 0 0 8 2m2.35 3.65a.5.5 0 0 0-.7 0L8 7.29 6.35 5.65a.5.5 0 1 0-.7.7L7.29 8 5.65 9.65a.5.5 0 0 0 .7.7L8 8.71l1.65 1.64a.5.5 0 0 0 .7-.7L8.71 8l1.64-1.65a.5.5 0 0 0 0-.7"/></svg>';
  return `<section class="gen-doc-set" aria-labelledby="dd"><h3 id="dd">Do and don't</h3><div class="gen-doc-dd"><div class="gen-doc-dd__col gen-doc-dd__col--do"><h4>${ok}Do</h4><ul>${li(dos)}</ul></div><div class="gen-doc-dd__col gen-doc-dd__col--dont"><h4>${no}Don't</h4><ul>${li(donts)}</ul></div></div></section>`;
}

const searchIndex: { t: string; g: string; u: string; h: string; x: string }[] =
  [];
function indexPage(p: PageDef, list: Section[]) {
  for (const sec of list) {
    if (skip.test(sec.title)) continue;
    const text = plain(
      sec.body
        .replace(/^#+ .*$/gm, " ")
        .replace(/[|>#]/g, " ")
        .replace(/\s+/g, " "),
    ).trim();
    searchIndex.push({
      t: p.title,
      g: p.group,
      u: p.path + "/#" + slug(sec.title),
      h: sec.title,
      x: text.slice(0, 420),
    });
  }
}

/* ---------- Page configs ---------- */
interface Spec {
  src: { file: string; titles?: string[] };
  demos: () => string;
}
const foundationSpecs: Record<string, Spec> = {
  color: {
    src: { file: "direction.md", titles: ["Color", "Light and luminosity"] },
    demos: colorDemos,
  },
  typography: {
    src: { file: "direction.md", titles: ["Typography"] },
    demos: typographyDemos,
  },
  geometry: {
    src: { file: "direction.md", titles: ["Density", "Spacing", "Geometry"] },
    demos: geometryDemos,
  },
  layering: { src: { file: "direction-layering.md" }, demos: layeringDemos },
  motion: { src: { file: "direction-motion.md" }, demos: motionDemos },
  composition: {
    src: { file: "direction-composition.md" },
    demos: () =>
      [
        embed("head", "Page head"),
        embed("head", "Section head"),
        embed("list-row", "States"),
        embed("filter-pills", "Command bar and table"),
      ].join(""),
  },
};
const componentSpecs: Record<
  string,
  { file: string; pg: string[]; anat?: string[]; embeds: [string, string][] }
> = {
  actions: {
    file: "direction-actions.md",
    pg: ["button"],
    anat: ["button"],
    embeds: [
      ["button", "Importance by intelligence"],
      ["button", "Destructive intent"],
      ["button", "Size"],
      ["button", "Presentation"],
      ["button", "Links"],
      ["button", "Intelligent operation in progress"],
      ["split-button", "Primary"],
      ["split-button", "Secondary"],
      ["action-menu", "Live menu"],
    ],
  },
  inputs: {
    file: "direction-inputs.md",
    pg: ["input"],
    anat: ["input"],
    embeds: [
      ["input", "Text field states"],
      ["input", "Validation"],
      ["input", "Contextual intelligence"],
      ["input", "Search"],
      ["input", "Selection"],
      ["input", "Progress"],
    ],
  },
  navigation: {
    file: "direction-navigation.md",
    pg: [],
    anat: ["head"],
    embeds: [
      ["head", "Page head"],
      ["head", "Section head"],
      ["action-menu", "Live menu"],
      ["action-menu", "Open menu: item states"],
    ],
  },
  feedback: {
    file: "direction-feedback.md",
    pg: ["flag", "toast"],
    anat: ["flag", "toast"],
    embeds: [
      ["flag", "Kinds"],
      ["flag", "Variants"],
      ["toast", "Kinds"],
      ["toast", "Region: at most three toasts"],
      ["toast", "Banner"],
      ["toast", "Inline feedback"],
    ],
  },
  data: {
    file: "direction-data.md",
    pg: ["row"],
    anat: ["row"],
    embeds: [
      ["list-row", "States"],
      ["list-row", "Content"],
      ["filter-pills", "Filter bar"],
      ["filter-pills", "Pill states"],
      ["filter-pills", "Command bar and table"],
      ["list-row", "Loading and error"],
    ],
  },
  intelligence: {
    file: "direction-intelligence.md",
    pg: ["button"],
    anat: ["headAi"],
    embeds: [
      ["button", "Importance by intelligence"],
      ["button", "Intelligent operation in progress"],
      ["input", "Contextual intelligence"],
      ["head", "Page head with contextual intelligence"],
      ["flag", "Kinds"],
    ],
  },
};

/* ---------- Layout ---------- */
const FONTS = `<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin /><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/geist@5.2.8/index.css" /><link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@fontsource-variable/geist-mono@5.2.8/index.css" />`;

function nav(current: string, root: string): string {
  const groups = ["Foundations", "Components", "Resources"] as const;
  return groups
    .map((g) => {
      const items = pages
        .filter((p) => p.group === g)
        .map(
          (p) =>
            `<li><a class="gen-doc-nav__link gen-focusable" href="${root}${p.path}/"${p.id === current ? ' aria-current="page"' : ""}>${esc(p.title)}</a></li>`,
        )
        .join("");
      return `<div class="gen-doc-nav__group"><h2 class="gen-doc-nav__h">${g}</h2><ul role="list">${items}</ul></div>`;
    })
    .join("");
}

function layout(o: {
  title: string;
  desc: string;
  path: string;
  current: string;
  body: string;
  toc?: [string, string][];
  home?: boolean;
}): string {
  const depth = o.path ? o.path.split("/").length : 0;
  const root = depth ? "../".repeat(depth) : "./";
  const toc =
    o.toc && o.toc.length
      ? `<aside class="gen-doc-toc" aria-label="On this page"><h2>On this page</h2><ul role="list">${o.toc.map(([id, t]) => `<li><a class="gen-focusable" href="#${id}">${esc(t)}</a></li>`).join("")}</ul></aside>`
      : "";
  const i = pages.findIndex((p) => p.id === o.current);
  const prev = i > 0 && pages[i - 1].kind !== "mockups" ? pages[i - 1] : null;
  const next =
    i >= 0 && i < pages.length - 1 && pages[i + 1].kind !== "mockups"
      ? pages[i + 1]
      : null;
  const pn =
    i >= 0
      ? `<nav class="gen-doc-pn" aria-label="Previous and next">${prev ? `<a class="gen-focusable" href="${root}${prev.path}/"><span class="gen-hint">Previous</span><span>${esc(prev.title)}</span></a>` : "<span></span>"}${next ? `<a class="gen-focusable gen-doc-pn__next" href="${root}${next.path}/"><span class="gen-hint">Next</span><span>${esc(next.title)}</span></a>` : ""}</nav>`
      : "";
  const full =
    o.title === "Genesis"
      ? "Genesis design language"
      : `${o.title} | Genesis design language`;
  return `<!doctype html>
<html lang="en" data-gen-mode="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(full)}</title>
<meta name="description" content="${esc(o.desc)}" />
<script>(function(){var m="light";try{m=localStorage.getItem("gen-mockup-mode")||(matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light")}catch(e){}document.documentElement.setAttribute("data-gen-mode",m);document.documentElement.className="js"})()</script>
${FONTS}
<link rel="stylesheet" href="${root}mockups/mockups.css" />
<link rel="stylesheet" href="${root}assets/site.css" />
</head>
<body>
<a class="gen-doc-skip gen-focusable" href="#main">Skip to content</a>
<header class="gen-doc-bar">
<button type="button" class="gen-btn gen-btn--subtle gen-btn--icon gen-focusable gen-doc-menu" aria-expanded="false" aria-controls="site-nav" aria-label="Navigation"><svg class="gen-icon" width="20" height="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true" focusable="false"><path d="M2 5.5a.5.5 0 0 1 .5-.5h15a.5.5 0 0 1 0 1h-15a.5.5 0 0 1-.5-.5m0 4.5a.5.5 0 0 1 .5-.5h15a.5.5 0 0 1 0 1h-15A.5.5 0 0 1 2 10m.5 4a.5.5 0 0 0 0 1h15a.5.5 0 0 0 0-1z"/></svg></button>
<a class="gen-doc-brand gen-focusable" href="${root}">Genesis</a><span class="gen-doc-bar__sub">Design language</span>
<span class="gen-doc-bar__fill"></span>
<button type="button" class="gen-doc-search gen-focusable" data-search-open aria-haspopup="dialog" aria-label="Search"><svg class="gen-icon" width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true" focusable="false"><path d="M6.5 2a4.5 4.5 0 0 1 3.55 7.26l3.8 3.79a.5.5 0 0 1-.7.7l-3.8-3.79A4.5 4.5 0 1 1 6.5 2m0 1a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7"/></svg><span class="gen-doc-search__t">Search</span><kbd class="gen-mono gen-doc-search__k">Ctrl K</kbd></button>
<a class="gen-link gen-focusable gen-doc-bar__link" href="https://github.com/Xerilium/genesis">GitHub</a>
<button class="gen-btn gen-btn--compact mk-toggle gen-focusable" id="mode-toggle" aria-pressed="false"><span class="gen-btn__label">Dark mode</span></button>
</header>
<div class="gen-doc-shell">
<nav class="gen-doc-nav" id="site-nav" aria-label="Site">${nav(o.current, root)}</nav>
<main id="main" class="gen-doc-main${o.home ? " gen-doc-main--home" : ""}" tabindex="-1">
${o.body}
${pn}
</main>
${toc}
</div>
<dialog class="gen-doc-dlg" id="search-dlg" aria-label="Search the design language"><div class="gen-doc-dlg__box"><div class="gen-search"><input class="gen-input" type="search" id="search-q" placeholder="Search foundations, components, and guidance" aria-label="Search" role="combobox" aria-expanded="false" aria-controls="search-results" aria-autocomplete="list" autocomplete="off" /></div><ul id="search-results" role="listbox" aria-label="Results"></ul><p class="gen-hint gen-doc-dlg__foot" id="search-status" role="status">Type to search. Arrow keys move, Enter opens, Escape closes.</p></div></dialog>
<script src="${root}mockups/mockups.js"></script>
<script type="module" src="${root}assets/site.js" data-root="${root}"></script>
</body>
</html>
`;
}

function pageHead(p: PageDef): string {
  return `<header class="gen-doc-head"><p class="gen-doc-eyebrow">${p.group}</p><h1 class="gen-doc-title">${esc(p.title)}</h1><p class="gen-doc-lede">${esc(p.blurb)}</p></header>`;
}

function write(path: string, html: string) {
  const dir = join(DOCS, path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
}

const setupSnippet = () => {
  const id = `code-${++uid}`;
  return `<div class="gen-doc-setup"><div class="gen-doc-setup__row"><p>Every example uses the shared stylesheet and the <code>data-gen-mode</code> attribute.</p>${tools(id, "Copy setup", false)}</div>${codePre(`<link rel="stylesheet" href="${SITE_URL}mockups/mockups.css" />\n<html data-gen-mode="light">`, id)}</div>`;
};

/* ---------- Build pages ---------- */
function examples(demos: string): [string, string] {
  return [
    `<section class="gen-doc-examples" aria-labelledby="examples"><h2 id="examples">Examples</h2>${setupSnippet()}${demos}</section>`,
    "examples",
  ];
}

function tocFrom(html: string): [string, string][] {
  return [...html.matchAll(/<h2 id="([^"]+)">([^<]*)<\/h2>/g)].map((m) => [
    m[1],
    m[2].replace(/&amp;/g, "&"),
  ]);
}

function buildTopic(
  p: PageDef,
  root: string,
  prose: string,
  demos: string,
  list: Section[],
) {
  const [ex] = examples(demos);
  const g = guidance(list);
  return `<article class="gen-doc">${pageHead(p)}${ex}${g ? `<section class="gen-doc-examples">${g}</section>` : ""}<div class="gen-doc-prose">${prose}</div></article>`;
}

for (const p of pages) {
  const depth = p.path.split("/").length;
  const root = "../".repeat(depth);
  if (p.kind === "foundation") {
    const spec = foundationSpecs[p.id];
    const list = spec.src.titles
      ? pick(spec.src.file, spec.src.titles)
      : sections(spec.src.file);
    const prose = renderSections(list, root);
    indexPage(p, list);
    const body = buildTopic(p, root, prose, spec.demos(), list);
    write(
      p.path,
      layout({
        title: p.title,
        desc: p.blurb,
        path: p.path,
        current: p.id,
        body,
        toc: [["examples", "Examples"], ...tocFrom(prose)],
      }),
    );
  } else if (p.kind === "component") {
    const spec = componentSpecs[p.id];
    const list = sections(spec.file);
    indexPage(p, list);
    const prose = renderSections(list, root);
    const demos =
      spec.pg.map(playground).join("") +
      (spec.anat ?? []).map(anatomy).join("") +
      spec.embeds.map(([f, t]) => embed(f, t)).join("");
    const body = buildTopic(p, root, prose, demos, list);
    write(
      p.path,
      layout({
        title: p.title,
        desc: p.blurb,
        path: p.path,
        current: p.id,
        body,
        toc: [["examples", "Examples"], ...tocFrom(prose)],
      }),
    );
  }
}

/* Resources */
{
  const p = byId["principles"];
  const root = "../../";
  const list = pick("direction.md", [
    "Vision",
    "Design philosophy",
    "Engineering foundation",
    "Customization",
    "Avoid",
    "Acceptance criteria",
  ]);
  indexPage(p, list);
  const prose = renderSections(list, root);
  write(
    p.path,
    layout({
      title: p.title,
      desc: p.blurb,
      path: p.path,
      current: p.id,
      body: `<article class="gen-doc">${pageHead(p)}<div class="gen-doc-prose">${prose}</div></article>`,
      toc: tocFrom(prose),
    }),
  );
}
{
  const p = byId["voice"];
  const root = "../../";
  const prose = renderSections(pick("direction.md", ["Voice"]), root);
  const demos = embed("toast", "Kinds") + embed("flag", "In context");
  const [ex] = examples(demos);
  write(
    p.path,
    layout({
      title: p.title,
      desc: p.blurb,
      path: p.path,
      current: p.id,
      body: `<article class="gen-doc">${pageHead(p)}${ex}<div class="gen-doc-prose">${prose}</div></article>`,
      toc: [["examples", "Examples"], ...tocFrom(prose)],
    }),
  );
}

/* Landing */
{
  const root = "./";
  const vision = pick("direction.md", ["Vision"])[0];
  const found = pick("direction.md", ["Engineering foundation"])[0];
  const visionHtml = md.render(vision.body);
  const foundHtml = md.render(found.body);
  const accents = [
    ["Cyan", "#00C8FF", "accent-cyan"],
    ["Blue", "#3B7BFF", "accent-blue"],
    ["Violet", "#7A4DFF", "accent-violet"],
    ["Orchid", "#C64DFF", "accent-orchid"],
  ];
  const R2 = playgrounds as any;
  const previews: Record<string, string> = {
    color:
      '<span class="gen-doc-mini-sw"><i style="background:var(--gen-color-accent-cyan)"></i><i style="background:var(--gen-color-accent-blue)"></i><i style="background:var(--gen-color-accent-violet)"></i><i style="background:var(--gen-color-accent-orchid)"></i></span>',
    typography:
      '<span class="gen-doc-mini-type">Aa <span class="gen-mono">0123</span></span>',
    geometry:
      '<span class="gen-doc-mini-rad"><i style="border-radius:0"></i><i style="border-radius:2px"></i><i style="border-radius:4px"></i><i style="border-radius:8px"></i></span>',
    layering:
      '<span class="gen-doc-mini-elev"><i style="box-shadow:none"></i><i style="box-shadow:var(--gen-shape-elevation-1)"></i><i style="box-shadow:var(--gen-shape-elevation-2)"></i></span>',
    motion: R2.button.render({
      importance: "primary",
      intent: "standard",
      intelligence: "contextual",
      size: "small",
      presentation: "text",
      state: "progress",
    }),
    composition: '<span class="gen-doc-mini-comp"><i></i><i></i><i></i></span>',
    actions:
      R2.button.render({
        importance: "primary",
        intent: "standard",
        intelligence: "none",
        size: "small",
        presentation: "text",
        state: "resting",
      }) +
      R2.button.render({
        importance: "secondary",
        intent: "standard",
        intelligence: "none",
        size: "small",
        presentation: "text",
        state: "resting",
      }),
    inputs: R2.input
      .render({
        state: "resting",
        validation: "none",
        intelligence: "none",
        format: "text",
      })
      .replace(/pg-input/g, "pg-card-input"),
    navigation:
      '<ol class="gen-head__crumbs"><li>Workspace</li><li>Requests</li><li aria-current="page">REQ-1042</li></ol>',
    feedback: ["success", "warning", "danger"]
      .map((k) =>
        R2.flag.render({ kind: k, size: "compact", emphasis: "default" }),
      )
      .join(""),
    data:
      '<span class="gen-mono">REQ-1042</span>' +
      R2.flag.render({ kind: "info", size: "default", emphasis: "default" }),
    intelligence:
      R2.flag.render({ kind: "ai", size: "default", emphasis: "default" }) +
      R2.button.render({
        importance: "secondary",
        intent: "standard",
        intelligence: "contextual",
        size: "small",
        presentation: "text",
        state: "resting",
      }),
  };
  const card = (p: PageDef) =>
    `<li><a class="gen-doc-card gen-focusable" href="${root}${p.path}/">${previews[p.id] ? `<span class="gen-doc-card__pv" aria-hidden="true" inert>${previews[p.id]}</span>` : ""}<span class="gen-doc-card__t">${esc(p.title)}</span><span class="gen-doc-card__d">${esc(p.blurb)}</span></a></li>`;
  const hero = [
    playgrounds.button.render({
      importance: "primary",
      intent: "standard",
      intelligence: "hero",
      size: "large",
      presentation: "text",
      state: "resting",
    }),
    playgrounds.button.render({
      importance: "secondary",
      intent: "standard",
      intelligence: "contextual",
      size: "large",
      presentation: "text",
      state: "resting",
    }),
    playgrounds.flag.render({
      kind: "ai",
      size: "default",
      emphasis: "default",
    }),
  ].join("");
  const body = `<article class="gen-doc gen-doc--home">
<header class="gen-doc-hero"><p class="gen-doc-eyebrow">Genesis design language</p><h1 class="gen-doc-title gen-doc-title--display">Software designed for 2035</h1><p class="gen-doc-lede">Professional through structure. Premium through materials. Futuristic through behavior.</p><div class="gen-doc-hero__live">${hero}</div><p class="gen-doc-hero__cta"><a class="gen-btn gen-btn--primary gen-focusable" href="${root}foundations/color/"><span class="gen-btn__label">Start with foundations</span></a> <a class="gen-btn gen-focusable" href="${root}components/actions/"><span class="gen-btn__label">Browse components</span></a></p></header>
<section class="gen-doc-set" aria-labelledby="vision"><h2 id="vision">Vision</h2><div class="gen-doc-prose">${visionHtml}</div></section>
<section class="gen-doc-set" aria-labelledby="base"><h2 id="base">Fluent 2 base, Geist type, electric accents</h2><div class="gen-doc-prose">${foundHtml}</div>
<div class="gen-doc-trio"><div><h3>Fluent 2</h3><p>Semantic roles, color ramps, and accessibility patterns. The Microsoft Writing Style Guide is the base for content.</p></div><div><h3>Geist</h3><p class="gen-doc-geist">Aa 0123</p><p>Geist Sans and Geist Mono carry a contemporary, technical identity.</p></div><div><h3>Accents</h3><ul class="gen-doc-sw gen-doc-sw--tight" role="list">${accents.map(([n, v, k]) => `<li><span class="gen-doc-sw__chip" style="background:var(--gen-color-${k})"></span><span class="gen-doc-sw__name">${n}</span><span class="gen-mono gen-doc-sw__val">${v}</span></li>`).join("")}</ul></div></div></section>
<section class="gen-doc-set" aria-labelledby="fnd"><h2 id="fnd">Foundations</h2><ul class="gen-doc-cards" role="list">${pages
    .filter((p) => p.group === "Foundations")
    .map(card)
    .join("")}</ul></section>
<section class="gen-doc-set" aria-labelledby="cmp"><h2 id="cmp">Components</h2><ul class="gen-doc-cards" role="list">${pages
    .filter((p) => p.group === "Components")
    .map(card)
    .join("")}</ul></section>
<section class="gen-doc-set" aria-labelledby="res"><h2 id="res">Resources</h2><ul class="gen-doc-cards gen-doc-cards--plain" role="list">${pages
    .filter((p) => p.group === "Resources")
    .map(card)
    .join("")}</ul></section>
</article>`;
  const html = layout({
    title: "Genesis",
    desc: "Genesis is the design system for Xerilium's next generation of intelligent products.",
    path: "",
    current: "home",
    body,
    home: true,
  });
  writeFileSync(join(DOCS, "index.html"), html);
}

/* Search */
searchIndex.push({
  t: "Genesis",
  g: "Home",
  u: "",
  h: "Vision",
  x: "Software designed for 2035. Professional through structure. Premium through materials. Futuristic through behavior.",
});
for (const p of pages.filter((x) => x.kind === "mockups"))
  searchIndex.push({
    t: p.title,
    g: p.group,
    u: p.path + "/",
    h: "",
    x: p.blurb,
  });
writeFileSync(join(DOCS, "assets/search.json"), JSON.stringify(searchIndex));

/* Assets */
writeFileSync(join(DOCS, ".nojekyll"), "");
console.log(`Built ${pages.length - 1 + 1} pages into docs/`);
