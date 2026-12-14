/*
  Builds the Genesis design-language site into docs/.
  Source: .xe/features/design-system/direction*.md and docs/mockups/*.html.
  Run: pnpm docs:build
*/
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import {
  DOCS,
  esc,
  skip,
  pick,
  plain,
  renderSection,
  pagePath,
  pageHead,
  internalTerm,
  R,
} from "./docs/lib.ts";
import { writePreviewCss } from "./docs/preview-css.ts";
import type { Section } from "./docs/lib.ts";
import type { PageDef } from "./docs/types.ts";
import { foundationBody } from "./docs/foundations.ts";
import { componentBody } from "./docs/components.ts";
import { boardPages } from "./docs/board.ts";
import { ICON } from "./docs/icons.ts";
import { storyBody } from "./docs/story.ts";

writePreviewCss();

/* ---------- Page model ---------- */
// @req FR:docs-site/pages.groups.mockups
const mockupsPage: PageDef = {
  group: "Resources",
  id: "mockups",
  title: "Component mockups",
  path: "mockups",
  blurb: "Static mockups of the base components, light and dark.",
  kind: "mockups",
};
// @req FR:docs-site/pages.groups
const pages: PageDef[] = [
  {
    group: "Foundations",
    id: "color",
    title: "Color",
    path: "foundations/color",
    blurb:
      "Deep, cool neutrals meet saturated electric accents. Pick a value to copy it; contrast is computed live in both modes.",
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "typography",
    title: "Typography",
    path: "foundations/typography",
    blurb:
      "Geist Sans for the interface and Geist Mono for technical information. Light weights belong at large sizes.",
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "geometry",
    title: "Geometry",
    path: "foundations/geometry",
    blurb:
      "A 4px grid, restrained radius, and spacing that organizes information before any border does.",
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "layering",
    title: "Layering",
    path: "foundations/layering",
    blurb:
      "Material and elevation are independent. Solid is the default; glass appears only where content genuinely overlaps.",
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "motion",
    title: "Motion and Flux",
    path: "foundations/motion",
    blurb:
      "Motion explains change. Flux is the living motion language of active intelligence.",
    kind: "foundation",
  },
  {
    group: "Foundations",
    id: "composition",
    title: "Composition",
    path: "foundations/composition",
    blurb: "Containerless by default. Contained by purpose.",
    kind: "foundation",
  },
  {
    group: "Components",
    id: "actions",
    title: "Actions",
    path: "components/actions",
    blurb:
      "Importance, intent, intelligence, size, presentation, and state. Each dimension changes an action independently.",
    kind: "component",
  },
  {
    group: "Components",
    id: "inputs",
    title: "Inputs and selection",
    path: "components/inputs",
    blurb:
      "Fields with clear labels, honest validation, and visible focus in every state.",
    kind: "component",
  },
  {
    group: "Components",
    id: "navigation",
    title: "Navigation",
    path: "components/navigation",
    blurb:
      "Location, hierarchy, and state that stay distinguishable without color alone.",
    kind: "component",
  },
  {
    group: "Components",
    id: "feedback",
    title: "Feedback",
    path: "components/feedback",
    blurb:
      "Status that pairs semantic color with an icon and a plain-language label.",
    kind: "component",
  },
  {
    group: "Components",
    id: "data",
    title: "Data and tables",
    path: "components/data",
    blurb:
      "Rows, filters, and metrics that stay precise and readable at any density.",
    kind: "component",
  },
  {
    group: "Components",
    id: "intelligence",
    title: "Intelligence",
    path: "components/intelligence",
    blurb:
      "Three levels of presence: None, Contextual, Hero. The label, not the treatment, tells people what an action does.",
    kind: "component",
  },
  ...boardPages,
  {
    group: "Resources",
    id: "principles",
    title: "Design principles",
    path: "resources/principles",
    blurb: "The ideas behind every decision.",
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
  mockupsPage,
];
const byId = Object.fromEntries(pages.map((p) => [p.id, p]));
for (const p of pages) pagePath[p.id] = p.path;

/* ---------- Chrome ---------- */
// @req FR:docs-site/browse.nav
function nav(current: string, root: string): string {
  return (["Foundations", "Components", "Resources"] as const)
    .map((g) => {
      const items = pages.filter((p) => p.group === g);
      const open = items.some((p) => p.id === current);
      return `<details class="gen-doc-nav__group"${open ? " open" : ""}><summary class="gen-doc-nav__h gen-focusable"><span>${g}</span><span class="gen-doc-nav__count gen-mono">${String(items.length).padStart(2, "0")}</span>${ICON.chev}</summary><ul role="list">${items.map((p) => `<li><a class="gen-doc-nav__link gen-focusable" href="${root}${p.path}/"${p.id === current ? ' aria-current="page"' : ""}>${esc(p.title)}</a></li>`).join("")}</ul></details>`;
    })
    .join("");
}

interface Layout {
  title: string;
  desc: string;
  path: string;
  current: string;
  body: string;
  toc?: [string, string][];
  home?: boolean;
}
// @req FR:docs-site/pages.toc
function tocAside(toc?: [string, string][]): string {
  return toc?.length
    ? `<aside class="gen-doc-toc" aria-label="On this page"><h2 class="gen-mono">On this page</h2><ul role="list">${toc.map(([id, t]) => `<li><a class="gen-focusable" href="#${id}">${esc(t)}</a></li>`).join("")}</ul></aside>`
    : "";
}

// @req FR:docs-site/pages.sequence
function sequenceNav(current: string, root: string): string {
  const i = pages.findIndex((p) => p.id === current);
  const prev = i > 0 && pages[i - 1].kind !== "mockups" ? pages[i - 1] : null;
  const next =
    i >= 0 && i < pages.length - 1 && pages[i + 1].kind !== "mockups"
      ? pages[i + 1]
      : null;
  return i >= 0
    ? `<nav class="gen-doc-pn" aria-label="Previous and next">${prev ? `<a class="gen-focusable" href="${root}${prev.path}/"><span class="gen-mono gen-doc-pn__d">Previous</span><span class="gen-doc-pn__t">${esc(prev.title)}</span></a>` : "<span></span>"}${next ? `<a class="gen-focusable gen-doc-pn__next" href="${root}${next.path}/"><span class="gen-mono gen-doc-pn__d">Next</span><span class="gen-doc-pn__t">${esc(next.title)}</span></a>` : ""}</nav>`
    : "";
}

// @req FR:docs-site/browse.mode.remember
// @req FR:docs-site/browse.mode.default
// @req FR:docs-site/browse.mode.flash
const MODE_SCRIPT = `<script>(function(){var m="dark";try{m=localStorage.getItem("gen-mockup-mode")||(matchMedia("(prefers-color-scheme: light)").matches?"light":"dark")}catch(e){}document.documentElement.setAttribute("data-gen-mode",m);document.documentElement.className="js"})()</script>`;

// @req FR:docs-site/browse.access.skip
const SKIP_LINK = `<a class="gen-doc-skip gen-focusable" href="#main">Skip to content</a>`;

// @req FR:docs-site/browse.nav.small
const MENU_BUTTON = `<button type="button" class="gen-btn gen-btn--subtle gen-btn--icon gen-focusable gen-doc-menu" aria-expanded="false" aria-controls="site-nav" aria-label="Navigation">${ICON.menu}</button>`;

// @req FR:docs-site/browse.search
const SEARCH_BUTTON = `<button type="button" class="gen-doc-search gen-focusable" data-search-open aria-haspopup="dialog" aria-label="Search">${ICON.search}<span class="gen-doc-search__t">Search</span><kbd class="gen-mono gen-doc-search__k">Ctrl K</kbd></button>`;

// @req FR:docs-site/browse.mode
const MODE_TOGGLE = `<button class="gen-btn gen-btn--subtle gen-btn--icon gen-focusable mk-toggle" id="mode-toggle" aria-pressed="false" aria-label="Dark mode"><span class="gen-doc-ico-moon">${ICON.moon}</span><span class="gen-doc-ico-sun">${ICON.sun}</span></button>`;

// @req FR:docs-site/browse.search.results
// @req FR:docs-site/browse.search.status
const SEARCH_DIALOG = `<dialog class="gen-doc-dlg" id="search-dlg" aria-label="Search the design language"><div class="gen-doc-dlg__box"><div class="gen-search">${ICON.search}<input class="gen-input" type="search" id="search-q" placeholder="Search foundations, components, and guidance" aria-label="Search" role="combobox" aria-expanded="false" aria-controls="search-results" aria-autocomplete="list" autocomplete="off" /></div><ul id="search-results" role="listbox" aria-label="Results"></ul><p class="gen-hint gen-doc-dlg__foot" id="search-status" role="status">Type to search. Arrow keys move, Enter opens, Escape closes.</p></div></dialog>`;

// @req FR:docs-site/browse.responsive
const VIEWPORT = `<meta name="viewport" content="width=device-width, initial-scale=1" />`;

// @req FR:docs-site/browse.fonts
const stylesheets = (
  root: string,
) => `<link rel="stylesheet" href="${root}css/latest/genesis.min.css" />
<link rel="stylesheet" href="${root}assets/preview.css" />
<link rel="stylesheet" href="${root}assets/site.css" />`;

function layout(o: Layout): string {
  const depth = o.path ? o.path.split("/").length : 0;
  const root = depth ? "../".repeat(depth) : "./";
  const toc = tocAside(o.toc);
  const pn = sequenceNav(o.current, root);
  const shell = o.home
    ? `<main id="main" tabindex="-1">${o.body}</main>`
    : `<div class="gen-doc-shell">
<nav class="gen-doc-nav" id="site-nav" aria-label="Site">${nav(o.current, root)}</nav>
<main id="main" class="gen-doc-main" tabindex="-1">
${o.body}
${pn}
</main>
${toc}
</div>`;
  const full =
    o.title === "Genesis"
      ? "Genesis design language"
      : `${o.title} | Genesis design language`;
  return `<!doctype html>
<html lang="en" data-gen-mode="dark">
<head>
<meta charset="utf-8" />
${VIEWPORT}
<title>${esc(full)}</title>
<meta name="description" content="${esc(o.desc)}" />
<meta name="color-scheme" content="dark light" />
${MODE_SCRIPT}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 16 16%27%3E%3Cdefs%3E%3ClinearGradient id=%27g%27 x2=%271%27 y2=%271%27%3E%3Cstop stop-color=%27%2300b4e6%27/%3E%3Cstop offset=%271%27 stop-color=%27%23c93cf0%27/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width=%2716%27 height=%2716%27 rx=%273%27 fill=%27url(%23g)%27/%3E%3C/svg%3E" />
${stylesheets(root)}${
    o.home
      ? `
<link rel="stylesheet" href="${root}assets/story.css" />`
      : ""
  }
</head>
<body${o.home ? ' class="st-home"' : ""}>
${SKIP_LINK}
<header class="gen-doc-bar">
${o.home ? "" : MENU_BUTTON}
<a class="gen-doc-brand gen-focusable" href="${root}" aria-label="Genesis home"><span class="gen-doc-brand__mark" aria-hidden="true"></span><span>Genesis</span></a>
<span class="gen-doc-ver gen-mono" title="Design language preview">Preview</span>
<span class="gen-doc-bar__fill"></span>
${o.home ? `<nav class="st-barnav" aria-label="Reference"><a class="gen-focusable" href="${root}foundations/color/">Foundations</a><a class="gen-focusable" href="${root}components/actions/">Components</a><a class="gen-focusable" href="${root}resources/principles/">Resources</a></nav>\n` : ""}${SEARCH_BUTTON}
<a class="gen-link gen-focusable gen-doc-bar__link" href="https://github.com/Xerilium/genesis">GitHub</a>
${MODE_TOGGLE}
</header>
${shell}
${SEARCH_DIALOG}
<script src="${root}mockups/mockups.js"></script>
<script type="module" src="${root}assets/site.js"></script>${
    o.home
      ? `
<script type="module" src="${root}assets/story.js"></script>`
      : ""
  }
</body>
</html>
`;
}

// @req FR:docs-site/pages.@web
function write(path: string, html: string) {
  const dir = join(DOCS, path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
}

/* ---------- Search index ---------- */
const searchIndex: { t: string; g: string; u: string; h: string; x: string }[] =
  [];
// @req FR:docs-site/browse.search.index
function indexPage(p: PageDef, list: Section[]) {
  for (const sec of list) {
    if (skip.test(sec.title)) continue;
    const text = plain(
      sec.body
        .replace(/^#+ .*$/gm, " ")
        .replace(/[|>#]/g, " ")
        .replace(/(^|\s)[-*]{1,3}(?=\s)/g, " ")
        .replace(/\s+/g, " "),
    ).trim();
    searchIndex.push({
      t: p.title,
      g: p.group,
      u: p.path + "/",
      h: sec.title,
      x: text.slice(0, 420),
    });
  }
  searchIndex.push({
    t: p.title,
    g: p.group,
    u: p.path + "/",
    h: "",
    x: p.blurb,
  });
}

/* ---------- Foundations and components ---------- */
for (const p of pages) {
  if (p.kind === "foundation") {
    const { body, toc, src } = foundationBody(p);
    indexPage(p, src);
    write(
      p.path,
      layout({
        title: p.title,
        desc: p.blurb,
        path: p.path,
        current: p.id,
        body,
        toc,
      }),
    );
  } else if (p.kind === "component") {
    const { body, toc, src } = componentBody(p, pages);
    indexPage(p, src);
    write(
      p.path,
      layout({
        title: p.title,
        desc: p.blurb,
        path: p.path,
        current: p.id,
        body,
        toc,
      }),
    );
  }
}

/* ---------- Resources ---------- */
const philosophy = (
  pick("direction.md", ["Design philosophy"])[0]
    .body.split("\n")
    .map((l) => l.match(/^- \*\*(.+?)\*\* (.+)$/))
    .filter(Boolean) as RegExpMatchArray[]
).map((m) => ({ t: m[1].replace(/\.$/, ""), d: m[2] }));
{
  const p = byId.principles;
  const list = pick("direction.md", [
    "Vision",
    "Design philosophy",
    "Engineering foundation",
    "Customization",
    "Avoid",
    "Acceptance criteria",
  ]);
  indexPage(p, list);
  const cards = philosophy
    .map(
      (m, i) =>
        `<li class="gen-doc-principle"><span class="gen-mono gen-doc-principle__n">${String(i + 1).padStart(2, "0")}</span><h3>${esc(m.t)}</h3><p>${esc(m.d)}</p></li>`,
    )
    .join("");
  const accord = [list[0], list[2], list[3], list[4], list[5]]
    .map(
      (s) =>
        `<details class="gen-doc-acc"><summary class="gen-focusable"><span>${esc(s.title)}</span>${ICON.chev}</summary><div class="gen-doc-acc__body gen-doc-prose">${renderSection(s, "../../", 3).replace(/<h3[^>]*>[^<]*<\/h3>/, "")}</div></details>`,
    )
    .join("");
  const body = `<article class="gen-doc">${pageHead(p)}<section class="gen-doc-block"><ol class="gen-doc-principles" role="list">${cards}</ol></section><section class="gen-doc-block"><h2 class="gen-doc-h2">In depth</h2><div class="gen-doc-accs">${accord}</div></section></article>`;
  write(
    p.path,
    layout({
      title: p.title,
      desc: p.blurb,
      path: p.path,
      current: p.id,
      body,
    }),
  );
}
{
  const p = byId.voice;
  const sec = pick("direction.md", ["Voice"]);
  indexPage(p, sec);
  const bullets = sec[0].body
    .split("\n")
    .filter((l) => /^- /.test(l) && !internalTerm.test(l))
    .map((l) => l.replace(/^- /, ""));
  const pairs = [
    {
      do: R.toast.render({ kind: "danger", action: "one" }),
      dont: '<div class="gen-toast gen-toast--danger" role="status"><div><p class="gen-toast__title">Whoops, that did not go well.</p><p class="gen-toast__text">We are so sorry.</p></div></div>',
      dc: "Errors are actionable and direct.",
      nc: "Do not use humor in errors, and avoid a first-person product voice.",
    },
    {
      do: '<button class="gen-btn gen-btn--ctx gen-focusable"><span class="gen-btn__label">Review changes</span></button>',
      dont: '<button class="gen-btn gen-btn--ctx gen-focusable"><span class="gen-btn__label">Review with AI</span></button>',
      dc: "Prefer functional labels that describe the outcome.",
      nc: "Avoid hype and AI-branded labels.",
    },
  ];
  const dd = pairs
    .map(
      (x) =>
        `<div class="gen-doc-pair"><div class="gen-doc-pair__c gen-doc-pair__c--do"><div class="gen-doc-stage gen-doc-stage--mini">${x.do}</div><p><strong>Do</strong> ${esc(x.dc)}</p></div><div class="gen-doc-pair__c gen-doc-pair__c--dont"><div class="gen-doc-stage gen-doc-stage--mini" aria-hidden="true" inert>${x.dont}</div><p><strong>Don't</strong> ${esc(x.nc)}</p></div></div>`,
    )
    .join("");
  const list = bullets.map((b) => `<li>${esc(plain(b))}</li>`).join("");
  const body = `<article class="gen-doc">${pageHead(p)}<section class="gen-doc-block"><h2 class="gen-doc-h2">Say it plainly</h2>${dd}</section><section class="gen-doc-block"><h2 class="gen-doc-h2">Rules of thumb</h2><ul class="gen-doc-checks">${list}</ul></section></article>`;
  write(
    p.path,
    layout({
      title: p.title,
      desc: p.blurb,
      path: p.path,
      current: p.id,
      body,
    }),
  );
}

/* ---------- Home: the design-language story ---------- */
// @req FR:docs-site/pages.groups.home
function writeHome() {
  searchIndex.push({
    t: "Genesis",
    g: "Home",
    u: "",
    h: "Vision",
    x: "Software designed for 2035. Professional through structure. Premium through materials. Futuristic through behavior.",
  });
  write(
    "",
    layout({
      title: "Genesis",
      desc: "Genesis is the design language for Xerilium's next generation of intelligent products.",
      path: "",
      current: "home",
      body: storyBody(philosophy, nav("home", "./")),
      home: true,
    }),
  );
}
writeHome();
// @req FR:docs-site/pages.output
function writeOutputs() {
  for (const p of pages.filter((x) => x.kind === "mockups"))
    searchIndex.push({
      t: p.title,
      g: p.group,
      u: p.path + "/",
      h: "",
      x: p.blurb,
    });
  writeFileSync(join(DOCS, "assets/search.json"), JSON.stringify(searchIndex));
  writeFileSync(join(DOCS, ".nojekyll"), "");
}
writeOutputs();
console.log(`Built ${pages.length} pages into docs/`);
