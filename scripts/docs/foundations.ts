/*
  Foundations page templates: interactive visualizers instead of prose.
*/
import {
  esc,
  pick,
  sections,
  skip,
  renderSection,
  firstPara,
  tableRows,
  embed,
  groupHtml,
  R,
  read,
  SRC,
} from "./lib.ts";
import type { Section } from "./lib.ts";
import type { PageDef } from "./types.ts";
import { ICON } from "./icons.ts";
import { join } from "node:path";

const head = (p: PageDef) =>
  `<header class="gen-doc-head"><p class="gen-doc-eyebrow gen-mono">${p.group}</p><h1 class="gen-doc-display">${esc(p.title)}</h1><p class="gen-doc-lede">${esc(p.blurb)}</p></header>`;
const sech = (n: string, title: string, id: string, cap = "") =>
  `<div class="gen-doc-sech"><p class="gen-doc-eyebrow gen-mono">${n}</p><h2 class="gen-doc-h2" id="${id}">${esc(title)}</h2>${cap ? `<p class="gen-doc-cap">${esc(cap)}</p>` : ""}</div>`;
const seg = (
  name: string,
  label: string,
  opts: [string, string][],
  sel: string,
) =>
  `<fieldset class="gen-doc-seg" aria-label="${esc(label)}"><legend class="gen-sr">${esc(label)}</legend>${opts.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}"${v === sel ? " checked" : ""} /><span>${esc(l)}</span></label>`).join("")}</fieldset>`;
const accordion = (list: Section[], root = "../../") =>
  `<div class="gen-doc-accs">${list
    .filter((s) => !skip.test(s.title))
    .map(
      (s) =>
        `<details class="gen-doc-acc"><summary class="gen-focusable"><span>${esc(s.title)}</span>${ICON.chev}</summary><div class="gen-doc-acc__body gen-doc-prose">${renderSection(s, root, 3).replace(/^<h3[^>]*>[^<]*<\/h3>/, "")}</div></details>`,
    )
    .join("")}</div>`;
const guidance = (list: Section[]) =>
  `<section class="gen-doc-block" aria-labelledby="guide">${sech("Reference", "Guidance", "guide", "The written direction, one topic at a time.")}${accordion(list)}</section>`;

/* ---------- Color ---------- */
function color(p: PageDef) {
  const css = read(join(SRC, "../../../docs/mockups/mockups.css"));
  const ramp = (prefix: string) =>
    [
      ...css.matchAll(
        new RegExp(`--gen-color-${prefix}-(\\d+): (#[0-9a-fA-F]{6});`, "g"),
      ),
    ].map((m) => [`${prefix}-${m[1]}`, m[2].toUpperCase()]);
  const accents = [
    ["Cyan", "#00C8FF", "accent-cyan"],
    ["Blue", "#3B7BFF", "accent-blue"],
    ["Violet", "#7A4DFF", "accent-violet"],
    ["Orchid", "#C64DFF", "accent-orchid"],
  ];
  const fills = [
    ["Fill start", "#0069CE", "fill-start"],
    ["Fill mid", "#4146D9", "fill-mid"],
    ["Fill end", "#822AC2", "fill-end"],
  ];
  const tile = ([n, v, k]: string[]) =>
    `<button type="button" class="gen-doc-tile gen-focusable" data-copy="${v}" style="--c:var(--gen-color-${k})"><span class="gen-doc-tile__c"></span><span class="gen-doc-tile__n">${n}</span><span class="gen-mono gen-doc-tile__v">${v}</span><span class="gen-doc-tile__hint gen-mono" aria-hidden="true">Copy</span></button>`;
  const rolesBy: [string, string[]][] = [
    [
      "Surface",
      ["surface-canvas", "surface-base", "surface-raised", "surface-sunken"],
    ],
    ["Text", ["text-primary", "text-secondary", "text-tertiary", "text-link"]],
    ["Border", ["border-subtle", "border-default", "border-strong"]],
    [
      "Status",
      [
        "status-success-foreground",
        "status-warning-foreground",
        "status-danger-foreground",
        "status-info-foreground",
      ],
    ],
  ];
  const pairs: [string, string][] = [
    ["text-primary", "surface-canvas"],
    ["text-secondary", "surface-base"],
    ["text-tertiary", "surface-base"],
    ["text-link", "surface-base"],
    ["status-success-foreground", "status-success-background"],
    ["status-warning-foreground", "status-warning-background"],
    ["status-danger-foreground", "status-danger-background"],
    ["status-info-foreground", "status-info-background"],
  ];
  const panel = (mode: string) =>
    `<div class="gen-doc-duo__p" data-gen-mode="${mode}"><h3 class="gen-doc-duo__h gen-mono">${mode === "light" ? "Light" : "Dark"}</h3>${rolesBy.map(([g, rs]) => `<div class="gen-doc-roles"><h4 class="gen-mono">${g}</h4><ul role="list">${rs.map((r) => `<li><button type="button" class="gen-doc-role gen-focusable" data-copy-var="--gen-color-${r}"><span class="gen-doc-role__c" style="background:var(--gen-color-${r})"></span><span class="gen-doc-role__n">${r.replace(/^(surface|text|border|status)-/, "")}</span><span class="gen-mono gen-doc-role__v"></span></button></li>`).join("")}</ul></div>`).join("")}<div class="gen-doc-roles"><h4 class="gen-mono">Contrast</h4><ul class="gen-doc-contrast" role="list">${pairs.map(([f, b]) => `<li data-contrast data-fg="--gen-color-${f}" data-bg="--gen-color-${b}"><span class="gen-doc-chip" style="color:var(--gen-color-${f});background:var(--gen-color-${b})">Aa</span><span class="gen-doc-contrast__n">${f.replace("status-", "").replace("-foreground", "")}</span><span class="gen-mono" data-ratio></span><span class="gen-flag gen-flag--compact gen-doc-aa" data-aa></span></li>`).join("")}</ul></div></div>`;
  const strip = (title: string, items: string[][], pre: string) =>
    `<div class="gen-doc-rampwrap"><h3 class="gen-doc-h3">${title}</h3><ul class="gen-doc-ramp" role="list">${items.map(([n, v]) => `<li><button type="button" class="gen-focusable" data-copy="${v}" style="background:var(--gen-color-${n})" aria-label="Copy ${n} ${v}"><span class="gen-mono">${n.replace(pre + "-", "")}</span></button></li>`).join("")}</ul></div>`;
  const body = `<article class="gen-doc" data-viz="color">${head(p)}
<section class="gen-doc-block" aria-labelledby="accents">${sech("01", "Accents", "accents", "Referential colors for rims, halos, and Flux. Never under text. Click to copy.")}<div class="gen-doc-tiles">${accents.map(tile).join("")}</div><div class="gen-doc-ribbon" aria-hidden="true"></div><div class="gen-doc-tiles gen-doc-tiles--sm">${fills.map(tile).join("")}</div><p class="gen-doc-cap">White text passes 4.5:1 along the whole fill.</p></section>
<section class="gen-doc-block gen-doc-block--wide" aria-labelledby="modes">${sech("02", "Light and dark, side by side", "modes", "Every role resolves in both modes. Values and contrast update from the live styles.")}<div class="gen-doc-duo">${panel("light")}${panel("dark")}</div></section>
<section class="gen-doc-block" aria-labelledby="checker">${sech("03", "Contrast checker", "checker", "Enter any two colors. WCAG 2.2 AA needs 4.5:1 for text and 3:1 for large text and essential graphics.")}
<div class="gen-doc-checker"><div class="gen-doc-checker__in"><label class="gen-field"><span class="gen-field__label">Foreground</span><input class="gen-input gen-input--mono" id="cc-fg" value="#0B0F17" spellcheck="false" /></label><label class="gen-field"><span class="gen-field__label">Background</span><input class="gen-input gen-input--mono" id="cc-bg" value="#F6F8FB" spellcheck="false" /></label></div><div class="gen-doc-checker__out" id="cc-out" role="status"><div class="gen-doc-checker__sample" id="cc-sample">Engineered precision</div><div class="gen-doc-checker__r"><span class="gen-doc-checker__n gen-mono" id="cc-ratio">0.0:1</span><span id="cc-badges"></span></div></div></div></section>
<section class="gen-doc-block" aria-labelledby="ramps">${sech("04", "Ramps", "ramps", "Neutral and brand steps. Click a step to copy its value.")}${strip("Neutral", ramp("neutral"), "neutral")}${strip("Brand", ramp("brand"), "brand")}</section>
${guidance(pick("direction.md", ["Color", "Light and luminosity"]).flatMap((s) => [s]))}
</article>`;
  return {
    body,
    toc: [
      ["accents", "Accents"],
      ["modes", "Light and dark"],
      ["checker", "Contrast"],
      ["ramps", "Ramps"],
      ["guide", "Guidance"],
    ],
    src: pick("direction.md", ["Color", "Light and luminosity"]),
  };
}

/* ---------- Typography ---------- */
function typography(p: PageDef) {
  const src = pick("direction.md", ["Typography"]);
  const rows = [
    [
      "Title 1",
      "var(--gen-font-size-title-1)",
      "var(--gen-font-line-title-1)",
      "300",
      "1.75rem / 2.25rem",
    ],
    [
      "Title 3",
      "var(--gen-font-size-title-3)",
      "var(--gen-font-line-title-3)",
      "300",
      "1.25rem / 1.75rem",
    ],
    [
      "Body large",
      "var(--gen-font-size-body-large)",
      "var(--gen-font-line-body-large)",
      "400",
      "1rem / 1.5rem",
    ],
    [
      "Body",
      "var(--gen-font-size-body)",
      "var(--gen-font-line-body)",
      "400",
      "0.875rem / 1.25rem",
    ],
    [
      "Caption",
      "var(--gen-font-size-caption)",
      "var(--gen-font-line-caption)",
      "400",
      "0.75rem / 1rem",
    ],
  ];
  const weights = [
    ["200", "Display"],
    ["300", "Heading"],
    ["400", "Body"],
    ["500", "Control"],
    ["600", "Strong"],
  ];
  const body = `<article class="gen-doc" data-viz="typography">${head(p)}
<section class="gen-doc-block gen-doc-block--wide" aria-labelledby="play">${sech("01", "Type playground", "play", "Type your own text. Weight 200 is for text of 32px or larger.")}
<div class="gen-doc-tp"><div class="gen-doc-tp__ctl"><label class="gen-field"><span class="gen-field__label">Sample text</span><input class="gen-input" id="tp-text" value="Engineered precision" /></label><label class="gen-doc-range"><span class="gen-field__label">Weight <output class="gen-mono" id="tp-wv">200</output></span><input type="range" id="tp-w" min="200" max="600" step="10" value="200" /></label><label class="gen-doc-range"><span class="gen-field__label">Size <output class="gen-mono" id="tp-sv">72px</output></span><input type="range" id="tp-s" min="12" max="128" step="1" value="72" /></label>${seg(
    "tp-fam",
    "Family",
    [
      ["sans", "Geist Sans"],
      ["mono", "Geist Mono"],
    ],
    "sans",
  )}</div>
<div class="gen-doc-tp__out"><p class="gen-doc-tp__big" id="tp-out" aria-live="off">Engineered precision</p><p class="gen-doc-tp__warn" id="tp-warn" role="status"></p></div></div></section>
<section class="gen-doc-block" aria-labelledby="scale">${sech("02", "Type scale", "scale", "Your text, at every size in the scale.")}<div class="gen-doc-type">${rows.map(([n, s, l, w, spec]) => `<div class="gen-doc-type__row"><span class="gen-mono gen-doc-type__name">${n}<br /><span>${spec} / ${w}</span></span><span class="gen-doc-type__sample" data-tp-bind style="font-size:${s};line-height:${l};font-weight:${w}">Engineered precision</span></div>`).join("")}</div></section>
<section class="gen-doc-block" aria-labelledby="weights">${sech("03", "Geist Sans weights", "weights")}<ul class="gen-doc-weights" role="list">${weights.map(([w, r]) => `<li style="font-weight:${w}" data-w="${w}"><span class="gen-doc-weights__a">Aa</span><span class="gen-mono">${w} ${r}</span></li>`).join("")}</ul></section>
<section class="gen-doc-block" aria-labelledby="mono">${sech("04", "Geist Mono", "mono", "Identifiers, metrics, timestamps, and telemetry.")}<div class="gen-doc-monoGrid"><div><span class="gen-mono gen-doc-monoGrid__l">Identifier</span><p class="gen-doc-monoGrid__v">REQ-1042</p></div><div><span class="gen-mono gen-doc-monoGrid__l">Timestamp</span><p class="gen-doc-monoGrid__v">2035-03-14 09:42:07</p></div><div><span class="gen-mono gen-doc-monoGrid__l">Metric</span><p class="gen-doc-monoGrid__v">1,284.50 ms</p></div></div></section>
<section class="gen-doc-block" aria-labelledby="accent">${sech("05", "Heading treatment", "accent", "A signature accent line may extend to the right of a heading. Use it selectively.")}<p class="gen-doc-accentline">Sentence-cased heading</p></section>
${guidance(src)}
</article>`;
  return {
    body,
    toc: [
      ["play", "Playground"],
      ["scale", "Scale"],
      ["weights", "Weights"],
      ["mono", "Mono"],
      ["accent", "Heading"],
      ["guide", "Guidance"],
    ] as [string, string][],
    src,
  };
}

/* ---------- Geometry ---------- */
function geometry(p: PageDef) {
  const src = pick("direction.md", ["Density", "Spacing", "Geometry"]);
  const geo = src.find((s) => s.title === "Geometry")!;
  const spc = src.find((s) => s.title === "Spacing")!;
  const radii = tableRows(geo.body);
  const roles: Record<string, string> = {};
  for (const [k, v] of radii) roles[k.replace("px", "")] = v;
  const space = tableRows(spc.body);
  const maxW = 96;
  const body = `<article class="gen-doc" data-viz="geometry">${head(p)}
<section class="gen-doc-block" aria-labelledby="radius">${sech("01", "Radius", "radius", "Square and near-square corners are the dominant language.")}
${seg(
  "rad",
  "Radius",
  [
    ["0", "0px"],
    ["2", "2px"],
    ["4", "4px"],
    ["8", "8px"],
    ["full", "Full"],
  ],
  "4",
)}
<div class="gen-doc-rad" id="rad-stage" data-roles='${esc(JSON.stringify(roles))}'><div class="gen-doc-rad__box" id="rad-box"></div><div class="gen-doc-rad__ctl" id="rad-ctl"></div></div><p class="gen-doc-cap" id="rad-role" role="status"></p></section>
<section class="gen-doc-block" aria-labelledby="grid">${sech("02", "The 4px grid", "grid", "Everything snaps to a 4px base. Resize the block and watch the units.")}
<div class="gen-doc-gridv"><div class="gen-doc-gridv__ctl"><label class="gen-doc-range"><span class="gen-field__label">Width <output class="gen-mono" id="gw-v">96px</output></span><input type="range" id="gw" min="4" max="${maxW * 3}" step="4" value="96" /></label><label class="gen-doc-range"><span class="gen-field__label">Height <output class="gen-mono" id="gh-v">48px</output></span><input type="range" id="gh" min="4" max="${maxW * 2}" step="4" value="48" /></label><label class="gen-doc-range"><span class="gen-field__label">Gap <output class="gen-mono" id="gg-v">16px</output></span><input type="range" id="gg" min="0" max="96" step="4" value="16" /></label></div>
<div class="gen-doc-gridv__stage" id="gv-stage"><div class="gen-doc-gridv__row"><div class="gen-doc-gridv__b" id="gv-a"></div><div class="gen-doc-gridv__b" id="gv-b"></div></div></div><p class="gen-doc-cap gen-mono" id="gv-read" role="status"></p></div></section>
<section class="gen-doc-block" aria-labelledby="spacing">${sech("03", "Spacing ramp", "spacing", "A deliberate ramp. Click a row to copy its value.")}<ul class="gen-doc-space" role="list">${space.map(([v, purpose]) => `<li><button type="button" class="gen-doc-space__r gen-focusable" data-copy="${v}"><span class="gen-mono gen-doc-space__v">${v}</span><span class="gen-doc-space__bar" style="inline-size:${v === "0px" ? "1px" : `calc(${v} * 3)`}"></span><span class="gen-doc-space__p">${esc(purpose)}</span></button></li>`).join("")}</ul></section>
<section class="gen-doc-block" aria-labelledby="density">${sech("04", "Density", "density", "Spacious by default. Dense for data-driven views. A product, view, or region chooses.")}${embed("button", "Size", false)}</section>
${guidance(src)}
</article>`;
  return {
    body,
    toc: [
      ["radius", "Radius"],
      ["grid", "4px grid"],
      ["spacing", "Spacing"],
      ["density", "Density"],
      ["guide", "Guidance"],
    ] as [string, string][],
    src,
  };
}

/* ---------- Layering ---------- */
function layering(p: PageDef) {
  const src = sections("direction-layering.md");
  const menu = groupHtml(
    "action-menu",
    "Open menu: item states",
    "lay",
  ).replace(/^[\s\S]*?(<ul class="gen-menu"[\s\S]*?<\/ul>)[\s\S]*$/, "$1");
  const backdrop = `<div class="gen-doc-lay__back" aria-hidden="true"><span></span><span></span><span></span><p>Request summary</p><p>Requests are reviewed in the order they arrive.</p><p class="gen-mono">REQ-1042 · REQ-1043 · REQ-1044</p></div>`;
  const tile = (m: string, e: number) =>
    `<li><div class="gen-doc-lay__stage">${backdrop}<div class="gen-doc-lay__tile gen-doc-lay__tile--${m}" style="box-shadow:${e ? `var(--gen-shape-elevation-${e})` : "none"}"><span class="gen-mono">${m === "glass" ? "Glass" : "Solid"}</span><span class="gen-mono">L${e}</span></div></div></li>`;
  const body = `<article class="gen-doc" data-viz="layering">${head(p)}
<section class="gen-doc-block gen-doc-block--wide" aria-labelledby="stack">${sech("01", "Material and elevation", "stack", "Two independent dimensions. Pick one of each.")}
<div class="gen-doc-lay__ctl">${seg(
    "lay-m",
    "Material",
    [
      ["solid", "Solid"],
      ["glass", "Glass"],
    ],
    "glass",
  )}${seg(
    "lay-e",
    "Elevation",
    [
      ["0", "L0 Resting"],
      ["1", "L1 Raised"],
      ["2", "L2 Floating"],
    ],
    "2",
  )}</div>
<div class="gen-doc-lay__stage gen-doc-lay__stage--big" id="lay-stage">${backdrop}<div class="gen-doc-lay__float" id="lay-float">${menu.replace('class="gen-menu"', 'class="gen-menu gen-menu--glass" id="lay-menu"')}</div></div></section>
<section class="gen-doc-block gen-doc-block--wide" aria-labelledby="matrix">${sech("02", "Every combination", "matrix", "A solid surface can float. A glass surface can float. Neither material defines an elevation.")}<ul class="gen-doc-lay__matrix" role="list">${["solid", "glass"].flatMap((m) => [0, 1, 2].map((e) => tile(m, e))).join("")}</ul></section>
${guidance(src)}
</article>`;
  return {
    body,
    toc: [
      ["stack", "Material and elevation"],
      ["matrix", "Combinations"],
      ["guide", "Guidance"],
    ] as [string, string][],
    src,
  };
}

/* ---------- Motion ---------- */
function motion(p: PageDef) {
  const src = sections("direction-motion.md");
  const dur: [string, string, string][] = [
    ["immediate", "100ms", "Immediate"],
    ["small", "150ms", "Small"],
    ["standard", "200ms", "Standard"],
    ["expand", "250ms", "Expand"],
    ["large", "300ms", "Large"],
  ];
  const ease: [string, string][] = [
    ["out", "Ease out"],
    ["in", "Ease in"],
    ["in-out", "Ease in-out"],
    ["linear", "Linear"],
  ];
  const levels = pick("direction-motion.md", ["Flux extensibility"]);
  void levels;
  const body = `<article class="gen-doc" data-viz="motion">${head(p)}
<section class="gen-doc-block gen-doc-block--wide" aria-labelledby="player">${sech("01", "Duration and easing", "player", "Five durations race on one easing. Ordinary transitions stay short and controlled.")}
<div class="gen-doc-mo"><div class="gen-doc-mo__ctl">${seg("mo-e", "Easing", ease, "in-out")}<label class="gen-doc-check"><input type="checkbox" id="mo-reduce" /><span>Preview reduced motion</span></label><button type="button" class="gen-btn gen-btn--primary gen-focusable" id="mo-play"><span class="gen-btn__label">Play</span></button></div>
<div class="gen-doc-mo__tracks">${dur.map(([k, ms, l]) => `<div class="gen-doc-mo__t"><span class="gen-mono gen-doc-mo__l">${l}<br /><span>${ms}</span></span><span class="gen-doc-mo__track" aria-hidden="true"><span class="gen-doc-mo__dot" data-d="${k}"></span></span></div>`).join("")}</div>
<figure class="gen-doc-mo__curve"><svg viewBox="0 0 100 100" role="img" aria-label="Easing curve" id="mo-curve"><path d="M0 100 L100 0" fill="none" stroke="currentColor" stroke-width="1" opacity=".25"/><path id="mo-path" d="M0 100 C40 100 20 0 100 0" fill="none" stroke="url(#mo-g)" stroke-width="3" stroke-linecap="round"/><defs><linearGradient id="mo-g" x1="0" x2="1"><stop offset="0" stop-color="var(--gen-color-accent-cyan)"/><stop offset=".5" stop-color="var(--gen-color-accent-violet)"/><stop offset="1" stop-color="var(--gen-color-accent-orchid)"/></linearGradient></defs></svg><figcaption class="gen-mono" id="mo-curve-l">cubic-bezier(0.4, 0, 0.2, 1)</figcaption></figure></div></section>
<section class="gen-doc-block gen-doc-block--wide" aria-labelledby="flux">${sech("02", "Flux", "flux", "Ambient is the quiet expression. Living renders procedural ribbons with independent, evolving currents.")}
<div class="gen-doc-flux__ctl">${seg(
    "fx-i",
    "Intensity",
    [
      ["compact", "Compact control"],
      ["action", "Intelligent action"],
      ["surface", "Contextual surface"],
      ["hero", "Hero surface"],
    ],
    "surface",
  )}<button type="button" class="gen-btn gen-btn--compact gen-focusable" id="fx-pause" aria-pressed="false"><span class="gen-btn__label">Settle</span></button></div>
<div class="gen-doc-flux"><figure class="gen-doc-flux__c"><div class="gen-doc-flux__ambient" aria-hidden="true"></div><figcaption><span class="gen-mono">Ambient</span> Slow gradient drift. Compact or constrained cases.</figcaption></figure><figure class="gen-doc-flux__c"><canvas data-flux="card" aria-hidden="true"></canvas><figcaption><span class="gen-mono">Living</span> Procedural ribbons. Chosen by capability, size, and preference.</figcaption></figure></div></section>
<section class="gen-doc-block" aria-labelledby="inctl">${sech("03", "Flux inside controls", "inctl", "Flux preserves the control's own identity. The label states the operation.")}${embed("button", "Intelligent operation in progress", false)}</section>
${guidance(src)}
</article>`;
  return {
    body,
    toc: [
      ["player", "Duration"],
      ["flux", "Flux"],
      ["inctl", "In controls"],
      ["guide", "Guidance"],
    ] as [string, string][],
    src,
  };
}

/* ---------- Composition ---------- */
function composition(p: PageDef) {
  const src = sections("direction-composition.md");
  const patterns = [
    "Single column",
    "Multi-column",
    "Master-detail",
    "Modular",
  ];
  const pcap = Object.fromEntries(
    patterns.map((n) => {
      const body =
        read(join(SRC, "direction-composition.md")).split(`### ${n}`)[1] ?? "";
      return [n, firstPara(body)];
    }),
  );
  const row = (t: string, m: string) =>
    `<li><div class="gen-row"><span class="gen-row__check" aria-hidden="true"></span><div class="gen-row__main"><span class="gen-row__title">${t}</span><span class="gen-row__meta"><span class="gen-mono">${m}</span></span></div></div></li>`;
  const rows = `<ul class="gen-list">${row("Review request", "REQ-1042")}${row("Review request", "REQ-1043")}${row("Review request", "REQ-1044")}</ul>`;
  const field = (l: string) =>
    `<div class="gen-field"><span class="gen-field__label">${l}</span><span class="gen-input gen-doc-fakein"></span></div>`;
  const wf: Record<string, string> = {
    "Single column": `<div class="gen-doc-wf gen-doc-wf--single"><div class="gen-head gen-head--section"><div class="gen-head__row"><h4 class="gen-head__title">Configure request</h4></div></div>${field("Name")}${field("Owner")}${field("Due date")}<div class="gen-doc-wf__act">${R.button.render({ importance: "primary", intent: "standard", intelligence: "none", size: "medium", presentation: "text", state: "resting" })}</div></div>`,
    "Multi-column": `<div class="gen-doc-wf gen-doc-wf--cols">${["Open", "In review", "Approved"].map((t, i) => `<div><span class="gen-mono">${t}</span><p class="gen-doc-wf__big">${[12, 7, 31][i]}</p></div>`).join("")}</div>`,
    "Master-detail": `<div class="gen-doc-wf gen-doc-wf--md"><div>${rows}</div><div class="gen-doc-wf__detail"><div class="gen-head gen-head--section"><div class="gen-head__row"><h4 class="gen-head__title">REQ-1042</h4></div></div><p>Check the summary, add comments, and approve or return the request.</p></div></div>`,
    Modular: `<div class="gen-doc-wf gen-doc-wf--mod">${["Queue", "Activity", "Owners", "Health"].map((t) => `<div class="gen-doc-wf__mod"><span class="gen-mono">${t}</span><span class="gen-doc-wf__line"></span><span class="gen-doc-wf__line gen-doc-wf__line--s"></span></div>`).join("")}</div>`,
  };
  const sep = [
    ["Spacing and proximity", "gen-doc-sep gen-doc-sep--space"],
    ["Alignment", "gen-doc-sep gen-doc-sep--align"],
    ["Tonal separation", "gen-doc-sep gen-doc-sep--tone"],
    ["Elevation", "gen-doc-sep gen-doc-sep--elev"],
    ["Hairline dividers", "gen-doc-sep gen-doc-sep--hair"],
    ["Explicit borders", "gen-doc-sep gen-doc-sep--border"],
  ];
  const rulers: [string, number[]][] = [
    ["Micro", [4, 8, 12]],
    ["Component", [16, 24]],
    ["Group", [32, 48]],
    ["Section", [64, 96]],
  ];
  const body = `<article class="gen-doc" data-viz="composition">${head(p)}
<section class="gen-doc-block gen-doc-block--wide" aria-labelledby="patterns">${sech("01", "Layout patterns", "patterns", "")}
${seg(
  "pat",
  "Layout pattern",
  patterns.map((n) => [n, n] as [string, string]),
  "Master-detail",
)}
<div class="gen-doc-pat" id="pat-stage">${patterns.map((n) => `<div class="gen-doc-pat__p" data-pat="${n}"${n === "Master-detail" ? "" : " hidden"}>${wf[n]}<p class="gen-doc-cap">${esc(pcap[n])}</p></div>`).join("")}</div></section>
<section class="gen-doc-block" aria-labelledby="rulers">${sech("02", "Spacing hierarchy", "rulers", "Related elements sit together. Independent sections get room of their own.")}<div class="gen-doc-rulers">${rulers.map(([n, vs]) => `<div class="gen-doc-ruler"><span class="gen-mono gen-doc-ruler__n">${n}</span><div class="gen-doc-ruler__v">${vs.map((v) => `<div class="gen-doc-ruler__pair" title="${v}px"><span class="gen-doc-ruler__b"></span><span class="gen-doc-ruler__gap" style="inline-size:${v}px"><span class="gen-mono">${v}</span></span><span class="gen-doc-ruler__b"></span></div>`).join("")}</div></div>`).join("")}</div></section>
<section class="gen-doc-block" aria-labelledby="sep">${sech("03", "Visual separation", "sep", "Use the least intrusive treatment that establishes a clear boundary, in this order.")}<ol class="gen-doc-seps" role="list">${sep.map(([n, c], i) => `<li><span class="gen-mono gen-doc-seps__n">${i + 1}</span><div class="${c}"><span></span><span></span></div><span class="gen-doc-seps__t">${n}</span></li>`).join("")}</ol></section>
${guidance(src)}
</article>`;
  return {
    body,
    toc: [
      ["patterns", "Layout patterns"],
      ["rulers", "Spacing"],
      ["sep", "Separation"],
      ["guide", "Guidance"],
    ] as [string, string][],
    src,
  };
}

export function foundationBody(p: PageDef): {
  body: string;
  toc: [string, string][];
  src: Section[];
} {
  const f = { color, typography, geometry, layering, motion, composition }[
    p.id as "color"
  ];
  return f(p) as { body: string; toc: [string, string][]; src: Section[] };
}
