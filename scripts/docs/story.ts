/*
  The home page: one scrolling story of the Genesis design language.
  Each chapter is a full-bleed set piece built from real gen-* markup.
  Live parts render here for the first state; docs/assets/story.js updates them.
*/
import { esc, R, SITE_URL } from "./lib.ts";
import { embeds } from "../../docs/assets/playgrounds.mjs";
import { ICON } from "./icons.ts";

export interface Principle {
  t: string;
  d: string;
}

export const CHAPTERS = [
  ["vision", "Vision"],
  ["color", "Color"],
  ["type", "Type"],
  ["geometry", "Geometry"],
  ["layering", "Layering"],
  ["motion", "Motion"],
  ["intelligence", "Intelligence"],
  ["components", "Components"],
  ["adopt", "Adopt"],
] as const;

const E = embeds as any;

/**
 * One chapter: heading, lede, one set piece, and a link to the detail page.
 * @req FR:docs-site/story.setpiece, FR:docs-site/story.setpiece.words, FR:docs-site/story.depth
 */
function chapter(
  id: string,
  title: string,
  headline: string,
  lede: string,
  set: string,
  link: [string, string],
  cls = "",
): string {
  const n = String(CHAPTERS.findIndex(([i]) => i === id) + 1).padStart(2, "0");
  return `<section class="st-ch ${cls}" id="${id}" data-ch aria-labelledby="${id}-h">
<header class="st-ch__head"><p class="st-ch__n gen-mono">${n} / ${esc(title)}</p><h2 class="st-ch__h" id="${id}-h">${headline}</h2><p class="st-ch__lede">${esc(lede)}</p></header>
<div class="st-ch__set">${set}</div>
<p class="st-ch__go"><a class="st-go gen-focusable" href="${link[0]}">${esc(link[1])}${ICON.arrow}</a></p>
<\/section>`;
}

const ACCENTS = [
  ["Cyan", "#00C8FF", "var(--gen-color-accent-cyan)", "dark"],
  ["Blue", "#3B7BFF", "var(--gen-color-accent-blue)", "dark"],
  ["Violet", "#7A4DFF", "var(--gen-color-accent-violet)", "light"],
  ["Orchid", "#C64DFF", "var(--gen-color-accent-orchid)", "dark"],
] as const;

/**
 * One group of radio choices for an embed, named by a legend.
 * @req FR:docs-playground/embed.control.names, FR:docs-playground/embed.control.keyboard
 */
const radio = (
  name: string,
  legend: string,
  opts: [string, string][],
  checked: string,
) =>
  `<fieldset class="st-seg" data-embed-control="${name}"><legend class="gen-sr">${esc(legend)}</legend><span class="st-seg__l gen-mono" aria-hidden="true">${esc(legend)}</span>${opts
    .map(
      ([v, l]) =>
        `<label><input type="radio" name="st-${name}" value="${v}"${v === checked ? " checked" : ""} /><span>${esc(l)}</span><\/label>`,
    )
    .join("")}<\/fieldset>`;

/**
 * A code snippet with a copy button.
 * @req FR:docs-site/story.chapters.adopt.copy
 */
const code = (id: string, label: string, text: string) =>
  `<div class="st-code"><div class="st-code__bar"><span class="gen-mono">${esc(label)}</span><button type="button" class="gen-btn gen-btn--subtle gen-btn--compact gen-focusable" data-copy="${id}"><span class="gen-btn__label">Copy</span></button></div><pre><code id="${id}">${esc(text)}</code></pre><\/div>`;

/**
 * The hero: one line that states the design language, with two links.
 * @req FR:docs-site/story.hero, FR:docs-site/story.hero.links
 */
function heroSection(): string {
  return `<section class="st-hero" id="top" aria-labelledby="hero-h">
<canvas class="st-hero__flux" data-flux="hero" aria-hidden="true"></canvas>
<div class="st-hero__in">
 <p class="st-eyebrow gen-mono">Genesis design language</p>
 <h1 class="st-hero__h" id="hero-h">Software designed<br />for 2035.</h1>
 <p class="st-hero__sub">Fluent 2, extended for intelligence.</p>
 <p class="st-hero__cta"><a class="gen-btn gen-btn--primary gen-btn--hero gen-btn--lg gen-focusable" href="#vision"><span class="gen-btn__glow" aria-hidden="true"><i></i></span><span class="gen-btn__label">Begin the walkthrough</span></a><a class="gen-btn gen-btn--lg gen-focusable" href="foundations/color/"><span class="gen-btn__label">Reference</span></a></p>
</div>
<dl class="st-hero__facts gen-mono">
 <div><dt>Accents</dt><dd>00C8FF 3B7BFF 7A4DFF C64DFF</dd></div>
 <div><dt>Type</dt><dd>Geist Sans / Mono</dd></div>
 <div><dt>Radii</dt><dd>0 · 2 · 4 · 8</dd></div>
 <div><dt>Focus</dt><dd>2px ring, 2px offset</dd></div>
</dl>
<a class="st-hero__cue gen-mono gen-focusable" href="#vision" aria-label="Scroll to the vision">Scroll ${ICON.chev}</a>
<\/section>`;
}

/**
 * The chapter rail: one link per chapter and the pause button.
 * @req FR:docs-site/story.rail, FR:docs-site/story.rail.keyboard
 */
function railNav(): string {
  return `<nav class="st-rail" aria-label="Chapters"><ol role="list">${CHAPTERS.map(([id, t]) => `<li><a class="st-rail__a gen-focusable" href="#${id}" data-rail="${id}"><span class="st-rail__t gen-mono">${t}</span><i aria-hidden="true"></i></a></li>`).join("")}</ol><button type="button" class="st-rail__pause gen-focusable gen-mono" data-pause aria-pressed="false"><span class="st-rail__pt">Pause motion</span></button><\/nav>`;
}

/**
 * The home page body: nine chapters in order, the rail, and the reference index.
 * @req FR:docs-site/story.@web, FR:docs-site/story.chapters, FR:docs-site/story.chapters.vision, FR:docs-site/story.chapters.foundations, FR:docs-site/story.chapters.flux, FR:docs-site/story.chapters.intelligence, FR:docs-site/story.chapters.components, FR:docs-site/story.chapters.adopt, FR:docs-site/story.live, FR:docs-site/story.output, FR:docs-playground/embed.@attr, FR:docs-playground/embed.first, FR:docs-site/pages.groups.home, FR:docs-site/story.mode, FR:docs-site/browse.responsive.story, FR:docs-playground/embed.mode
 */
export function storyBody(principles: Principle[]): string {
  const hero = heroSection();

  /* ---- Vision ---- */
  const vision = chapter(
    "vision",
    "Vision",
    "Controlled energy.<br />Engineered precision.",
    "Three promises, six principles. Every decision answers to them.",
    `<ol class="st-promise" role="list" data-scrub><li>Professional through <b>structure</b>.</li><li>Premium through <b>materials</b>.</li><li>Futuristic through <b>behavior</b>.</li></ol>
<ol class="st-principles" role="list">${principles
      .slice(0, 6)
      .map(
        (p, i) =>
          `<li class="st-principle"><span class="gen-mono st-principle__n">${String(i + 1).padStart(2, "0")}</span><h3>${esc(p.t)}</h3><p>${esc(p.d)}</p><\/li>`,
      )
      .join("")}<\/ol>`,
    ["resources/principles/", "All design principles"],
    "st-ch--vision",
  );

  /* ---- Color ---- */
  const pillars = ACCENTS.map(
    ([name, hex, v, ink], i) =>
      `<li class="st-pillar st-pillar--${ink}" style="--c:${v}"><button type="button" class="st-pillar__b gen-focusable" data-copy-text="${hex}" aria-label="Copy ${name} ${hex}"><span class="st-pillar__i gen-mono">0${i + 1}</span><span class="st-pillar__n">${name}</span><span class="st-pillar__h gen-mono">${hex}</span><span class="st-pillar__c gen-mono" aria-hidden="true">Copy</span></button><\/li>`,
  ).join("");
  const room = (m: "dark" | "light", name: string, hex: string) =>
    `<div class="st-room" data-gen-mode="${m}"><p class="st-room__n gen-mono">${name} canvas <b>${hex}</b></p><div class="st-room__card"><p class="st-room__t">Access review</p><p class="st-room__m gen-mono">REQ-1042 · 09:42</p><p class="st-room__row">${R.flag.render({ kind: "success", size: "default", emphasis: "default" })}${R.button.render({ importance: "primary", intent: "default", intelligence: "none", size: "small", presentation: "default", state: "resting" })}</p></div><\/div>`;
  const color = chapter(
    "color",
    "Color",
    "Deep neutrals.<br />Electric accents.",
    "Four accents sweep from cyan to orchid. Press a pillar to copy its value.",
    `<ul class="st-pillars" role="list">${pillars}</ul>
<div class="st-rooms">${room("dark", "Dark", "#0B0F17")}${room("light", "Light", "#F6F8FB")}<\/div>`,
    ["foundations/color/", "Color foundations"],
  );

  /* ---- Type ---- */
  const type = chapter(
    "type",
    "Type",
    "Geist for reading.<br />Geist Mono for facts.",
    "Light weights at large sizes. Mono for anything a person compares or copies.",
    `<div class="st-type" data-type>
 <p class="st-type__big" data-type-big aria-hidden="true">Aa</p>
 <div class="st-type__side">
  <p class="st-type__line" data-type-line>Controlled energy, engineered precision.</p>
  <label class="st-range"><span class="gen-mono">Weight <b data-type-w>300</b></span><input type="range" min="300" max="700" step="50" value="300" data-type-range aria-label="Font weight" /></label>
  <p class="st-type__mono gen-mono"><span>REQ-1042</span><span>09:42:17.204</span><span>128.4 ms</span><span>0xC64DFF</span></p>
 </div>
<\/div>`,
    ["foundations/typography/", "Type foundations"],
  );

  /* ---- Geometry ---- */
  const geometry = chapter(
    "geometry",
    "Geometry",
    "A 4px grid.<br />Small radii. One ring.",
    "Space organizes before any border does. Focus is always visible.",
    `<div class="st-geo" data-geo>
 <div class="st-geo__radii" role="list">${[0, 2, 4, 8]
   .map(
     (r) =>
       `<div class="st-rad" role="listitem"><b class="st-rad__z" style="border-top-left-radius:${r * 8}px" aria-hidden="true"></b><span class="st-rad__a"><i style="border-radius:${r}px"></i><span class="gen-mono">${r}px</span></span><\/div>`,
   )
   .join("")}</div>
 <div class="st-geo__ring"><div class="st-ring"><span class="st-ring__a gen-mono" aria-hidden="true">2px ring · 2px offset</span>${R.button.render({ importance: "primary", intent: "default", intelligence: "none", size: "large", presentation: "default", state: "focus" })}</div>
 <label class="st-check"><input type="checkbox" data-grid /><span>Show the 4px grid</span></label></div>
<\/div>`,
    ["foundations/geometry/", "Geometry foundations"],
  );

  /* ---- Layering ---- */
  const layering = chapter(
    "layering",
    "Layering",
    "Solid by default.<br />Glass where it overlaps.",
    "Material and elevation are separate choices. Glass earns its place.",
    `<div class="st-lay" data-embed="layering">
 <canvas class="st-lay__flux" data-flux="layer" aria-hidden="true"></canvas>
 <div class="st-lay__stack" data-lay-stack>
  <div class="st-plane st-plane--base"><span class="gen-mono">Base</span></div>
  <div class="st-plane st-plane--raised"><span class="gen-mono">Raised · elevation 2</span></div>
  <div class="st-plane st-plane--top" data-lay-top><span class="gen-mono">Overlay · <b data-lay-name>glass</b></span>${R.toast.render({ kind: "info", action: "none" })}</div>
 </div>
 ${radio(
   "material",
   "Material",
   [
     ["glass", "Glass"],
     ["solid", "Solid"],
   ],
   "glass",
 )}
<\/div>`,
    ["foundations/layering/", "Layering foundations"],
  );

  /* ---- Motion ---- */
  const motion = chapter(
    "motion",
    "Motion and Flux",
    "Motion explains change.<br />Flux shows thought.",
    "Flux is the living motion of active intelligence, at two levels.",
    `<div class="st-mo" data-embed="flux">
 <canvas class="st-mo__flux" data-flux="motion" aria-hidden="true"></canvas>
 <div class="st-mo__ui">${radio(
   "flux",
   "Flux level",
   [
     ["living", "Living"],
     ["ambient", "Ambient"],
   ],
   "living",
 )}
 <ul class="st-ease" role="list"><li><span class="gen-mono">Out</span><i class="st-ease__d st-ease__d--out"></i></li><li><span class="gen-mono">In-out</span><i class="st-ease__d st-ease__d--io"></i></li><li><span class="gen-mono">In</span><i class="st-ease__d st-ease__d--in"></i></li></ul></div>
<\/div>`,
    ["foundations/motion/", "Motion foundations"],
  );

  /* ---- Intelligence ---- */
  const intelligence = chapter(
    "intelligence",
    "Intelligence",
    "Presence, not<br />decoration.",
    "Three levels. The label says what an action does; the light only says where help lives.",
    `<div class="st-int" data-embed="intelligence">${radio(
      "state",
      "State",
      [
        ["resting", "Resting"],
        ["working", "Working"],
      ],
      "resting",
    )}<div class="st-int__cols" data-embed-stage>${E.intelligence.render({ state: "resting" })}</div><\/div>`,
    ["components/intelligence/", "Intelligence components"],
  );

  /* ---- Components in context ---- */
  const components = chapter(
    "components",
    "Components",
    "One workflow.<br />Every part is real.",
    "Select a request. Approve it. These are the same gen-* parts products ship.",
    `<div class="st-win" data-embed="workflow">${radio(
      "intel",
      "Intelligence",
      [
        ["contextual", "Contextual"],
        ["none", "None"],
      ],
      "contextual",
    )}<div class="st-win__frame" data-embed-stage>${E.workflow.render({ intel: "contextual" })}</div></div>
<ul class="st-chips" role="list">${[
      ["actions", "Actions"],
      ["inputs", "Inputs"],
      ["navigation", "Navigation"],
      ["feedback", "Feedback"],
      ["data", "Data"],
      ["intelligence", "Intelligence"],
    ]
      .map(
        ([p, t]) =>
          `<li><a class="gen-pill gen-focusable" href="components/${p}/"><span>${t}</span></a><\/li>`,
      )
      .join("")}<\/ul>`,
    ["components/actions/", "Component reference"],
  );

  /* ---- Adopt ---- */
  const adopt = chapter(
    "adopt",
    "Adopt",
    "One link.<br />Or one package.",
    "Prefix gen. Values --gen-*. Mode on any ancestor.",
    `<div class="st-adopt">
 <div class="st-adopt__c">
  <p class="st-adopt__k gen-mono">CSS · no build</p>
  ${code("cd-css", "index.html", `<link rel="stylesheet"\n  href="${SITE_URL}css/0.1/genesis.min.css" />\n\n<html data-gen-mode="dark">`)}
 </div>
 <div class="st-adopt__c">
  <p class="st-adopt__k gen-mono">React</p>
  ${code("cd-react", "App.tsx", `pnpm add @xerilium/genesis-react\n\nimport "@xerilium/genesis-react/css";\nimport { Button } from "@xerilium/genesis-react";\n\n<Button importance="primary" intelligence="hero">\n  Run analysis\n</Button>`)}
 </div>
 <div class="st-adopt__c st-adopt__c--theme" data-embed="themes">
  <p class="st-adopt__k gen-mono">Themes</p>
  <div class="st-theme" data-theme-box data-gen-mode="dark"><p class="st-theme__n gen-mono" data-theme-name>data-gen-mode="dark"</p>${R.button.render({ importance: "primary", intent: "default", intelligence: "contextual", size: "medium", presentation: "default", state: "resting" })}${R.flag.render({ kind: "ai", size: "default", emphasis: "default" })}</div>
  ${radio(
    "theme",
    "Mode",
    [
      ["light", "Light"],
      ["dark", "Dark"],
      ["contrast", "Contrast"],
      ["auto", "Auto"],
    ],
    "dark",
  )}
 </div>
<\/div>`,
    ["https://github.com/Xerilium/genesis", "Genesis on GitHub"],
  );

  /* ---- Reference index ---- */
  const idx = (h: string, items: [string, string][]) =>
    `<div class="st-idx__g"><h3 class="st-idx__h gen-mono">${h}</h3><ul role="list">${items.map(([p, t]) => `<li><a class="gen-focusable" href="${p}/">${esc(t)}${ICON.arrow}</a></li>`).join("")}</ul><\/div>`;
  const index = `<section class="st-idx" aria-labelledby="idx-h"><h2 class="st-idx__title" id="idx-h">Go deeper.</h2><div class="st-idx__grid">${idx(
    "Foundations",
    [
      ["foundations/color", "Color"],
      ["foundations/typography", "Typography"],
      ["foundations/geometry", "Geometry"],
      ["foundations/layering", "Layering"],
      ["foundations/motion", "Motion and Flux"],
      ["foundations/composition", "Composition"],
    ],
  )}${idx("Components", [
    ["components/actions", "Actions"],
    ["components/inputs", "Inputs and selection"],
    ["components/navigation", "Navigation"],
    ["components/feedback", "Feedback"],
    ["components/data", "Data and tables"],
    ["components/intelligence", "Intelligence"],
  ])}${idx("Resources", [
    ["resources/principles", "Design principles"],
    ["resources/voice", "Voice"],
    ["mockups", "Component mockups"],
  ])}</div><\/section>`;

  const rail = railNav();

  return `<article class="st">${rail}${hero}${vision}${color}${type}${geometry}${layering}${motion}${intelligence}${components}${adopt}${index}<\/article>`;
}
