/*
  Tests for the docs-site feature. They read the committed docs/ output and run
  docs/assets/site.js in happy-dom. The hosted CSS builds into a temp folder.
  Layout that needs a real browser (320px reflow, motion rendering) is checked by
  pnpm docs:a11y; these tests check that the rules exist.
*/
import { before, describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { parse } from "node-html-parser";
import {
  DOCS,
  REPO,
  key,
  loadPage,
  parseDoc,
  readDoc,
  readRepo,
  runMockupsScript,
  runModeScript,
} from "./test-support/docs-dom.ts";
import {
  REACT,
  buildSite,
  newSiteDir,
  version,
} from "./test-support/hosted-css.ts";

/* ---------- Page model, read from the built site ---------- */
const home = parseDoc("index.html");
const navLinks = home
  .querySelectorAll("#site-nav a.gen-doc-nav__link")
  .map((a) => ({
    path: a.getAttribute("href")!.replace(/^\.\//, "").replace(/\/$/, ""),
    title: a.text.trim(),
    group: a.closest("details")!.querySelector("summary span")!.text.trim(),
  }));
const SEQUENCE = navLinks.filter((p) => p.path !== "mockups");
const PAGES = navLinks.filter((p) => p.path !== "mockups");
const hasToc = (path: string) =>
  /^(foundations|components)\//.test(path) as boolean;

const pageFile = (path: string) => `${path}/index.html`;
function walk(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (n === "css" && dir === DOCS) continue;
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

describe("docs-site pages", () => {
  // @req FR:docs-site/pages.@web
  it("serves each page path as one index.html", () => {
    assert.equal(navLinks.length, 22);
    for (const p of navLinks) {
      assert.ok(existsSync(join(DOCS, pageFile(p.path))), `${p.path} index`);
    }
    assert.ok(existsSync(join(DOCS, "index.html")));
    for (const p of PAGES) {
      const files = readdirSync(join(DOCS, p.path));
      assert.deepEqual(files, ["index.html"], `${p.path} holds one file`);
    }
  });

  // @req FR:docs-site/pages.groups
  it("groups pages as Foundations, Components, and Resources", () => {
    const groups = home
      .querySelectorAll("#site-nav > details > summary > span:first-child")
      .map((s) => s.text.trim());
    assert.deepEqual(groups, ["Foundations", "Components", "Resources"]);
    const byGroup = (g: string) =>
      navLinks.filter((p) => p.group === g).map((p) => p.path.split("/")[0]);
    assert.ok(byGroup("Foundations").every((x) => x === "foundations"));
    assert.ok(byGroup("Components").every((x) => x === "components"));
    assert.deepEqual(
      new Set(byGroup("Resources")),
      new Set(["resources", "mockups"]),
    );
  });

  // @req FR:docs-site/pages.groups.mockups
  it("hosts the static mockups under mockups/ and lists them in Resources", () => {
    const entry = navLinks.find((p) => p.path === "mockups")!;
    assert.equal(entry.group, "Resources");
    const gallery = parseDoc("mockups/index.html");
    const cards = gallery.querySelectorAll(".mk-card h2 a");
    assert.equal(cards.length, 9);
    for (const a of cards)
      assert.ok(
        existsSync(join(DOCS, "mockups", a.getAttribute("href")!)),
        a.getAttribute("href")!,
      );
  });

  // @req FR:docs-site/pages.groups.home
  it("opens on a landing page that links to every group", () => {
    assert.equal(home.querySelector("h1")!.text.trim().length > 0, true);
    const hrefs = home
      .querySelectorAll("a")
      .map((a) => a.getAttribute("href") ?? "");
    for (const prefix of ["foundations/", "components/", "resources/"])
      assert.ok(
        hrefs.some((h) => h.startsWith(`./${prefix}`)),
        `home links into ${prefix}`,
      );
  });

  // @req FR:docs-site/pages.contribute
  // @req FR:component-button/page.@doc
  // @req FR:component-split-button/page.@doc
  // @req FR:component-icon/page.@doc
  // @req FR:component-menu/page.@doc
  // @req FR:component-pill/page.@doc
  // @req FR:component-field/page.@doc
  // @req FR:component-toast/page.@doc
  // @req FR:component-list/page.@doc
  // @req FR:component-flag/page.@doc
  // @req FR:component-head/page.@doc
  it("shows each feature that links to the requirement on a page in its group", () => {
    const where: Record<string, [string, string, string?]> = {
      "component-button": ["components/actions", ".gen-btn", "button"],
      "component-split-button": ["components/actions", ".gen-split"],
      "component-menu": ["components/navigation", ".gen-menu"],
      "component-icon": ["components/actions", ".gen-icon"],
      "component-pill": ["components/data", ".gen-pill"],
      "component-field": ["components/inputs", ".gen-field", "input"],
      "component-toast": ["components/feedback", ".gen-toast", "toast"],
      "component-list": ["components/data", ".gen-row", "list-row"],
      "component-flag": ["components/flag", ".gen-flag", "flag"],
      "component-head": ["components/head", ".gen-head", "head"],
    };
    const features = readdirSync(join(REPO, ".xe/features")).filter((d) =>
      d.startsWith("component-"),
    );
    let linked = 0;
    for (const id of features) {
      const spec = readRepo(`.xe/features/${id}/spec.md`);
      if (!spec.includes("@req FR:docs-site/pages.contribute")) continue;
      linked++;
      const group = spec.match(
        /FR:page\.@doc\*\*[^\n]* page under (\w+) of the docs site/,
      )![1];
      const target = where[id];
      assert.ok(target, `${id} has a page`);
      const page = navLinks.find((p) => p.path === target[0])!;
      assert.equal(page.group, group, `${id} group`);
      const doc = parseDoc(pageFile(target[0]));
      assert.ok(doc.querySelector(target[1]), `${id} shows ${target[1]}`);
      const play = spec.match(
        /FR:playground\.@playground\*\*[^\n]*`([\w-]+)` playground/,
      );
      if (play)
        assert.ok(
          doc.querySelector(`[data-playground="${target[2]}"]`),
          `${id} playground`,
        );
    }
    assert.equal(linked, Object.keys(where).length);
  });

  // @req FR:docs-site/pages.blurb
  it("opens each page with a summary under its title", () => {
    for (const path of ["", ...navLinks.map((p) => p.path)]) {
      const rel = path === "mockups" ? "mockups/index.html" : pageFile(path);
      const doc = parseDoc(path === "" ? "index.html" : rel);
      const h1 = doc.querySelector("h1")!;
      const lede = h1.parentNode.querySelector(
        "p.gen-doc-lede, p:not([class])",
      );
      const next = h1.nextElementSibling ?? h1.parentNode.querySelector("p");
      assert.ok(lede || next, `${path} has a summary`);
      assert.ok(
        (lede ?? next)!.text.trim().length > 20,
        `${path} summary text`,
      );
    }
  });

  // @req FR:docs-site/pages.sequence
  it("links each page to the previous and next page in navigation order", () => {
    SEQUENCE.forEach((p, i) => {
      const doc = parseDoc(pageFile(p.path));
      const links = doc
        .querySelectorAll(".gen-doc-pn a")
        .map((a) => a.getAttribute("href")!);
      const root = "../".repeat(p.path.split("/").length);
      const want: string[] = [];
      if (SEQUENCE[i - 1]) want.push(`${root}${SEQUENCE[i - 1].path}/`);
      if (SEQUENCE[i + 1]) want.push(`${root}${SEQUENCE[i + 1].path}/`);
      assert.deepEqual(links, want, p.path);
    });
  });

  // @req FR:docs-site/pages.toc
  it("lists the sections of each foundation and component page", () => {
    for (const p of PAGES.filter((x) => hasToc(x.path))) {
      const doc = parseDoc(pageFile(p.path));
      const aside = doc.querySelector("aside.gen-doc-toc");
      assert.ok(aside, `${p.path} has a list`);
      assert.equal(aside.getAttribute("aria-label"), "On this page");
      const links = aside.querySelectorAll("a");
      assert.ok(links.length >= 2, `${p.path} lists sections`);
      for (const a of links) {
        const id = a.getAttribute("href")!.slice(1);
        assert.ok(doc.querySelector(`[id="${id}"]`), `${p.path} #${id}`);
      }
    }
  });

  // @req FR:docs-site/pages.output
  it("writes pages, assets, and a search index into the site folder", () => {
    assert.ok(existsSync(join(DOCS, ".nojekyll")));
    const index = JSON.parse(readDoc("assets/search.json"));
    assert.ok(Array.isArray(index) && index.length > 20);
    for (const f of ["site.js", "site.css", "playgrounds.mjs", "preview.css"])
      assert.ok(existsSync(join(DOCS, "assets", f)), f);
    for (const p of navLinks.filter((x) => x.path !== "mockups")) {
      const doc = parseDoc(pageFile(p.path));
      const refs = [...doc.querySelectorAll("link[href], script[src]")].map(
        (e) => e.getAttribute("href") ?? e.getAttribute("src")!,
      );
      for (const ref of refs.filter((r) => /assets\/|mockups\//.test(r))) {
        const file = join(DOCS, p.path, ref);
        assert.ok(existsSync(file), `${p.path} -> ${ref}`);
      }
    }
  });
});

describe("docs-site browse", () => {
  // @req FR:docs-site/browse.nav
  it("shows one grouped navigation list with the current page marked", () => {
    for (const p of PAGES) {
      const doc = parseDoc(pageFile(p.path));
      const navs = doc.querySelectorAll("nav#site-nav");
      assert.equal(navs.length, 1, p.path);
      assert.equal(navs[0].querySelectorAll("a").length, navLinks.length);
      assert.equal(navs[0].querySelectorAll("details").length, 3);
      const current = navs[0].querySelectorAll("[aria-current=page]");
      assert.equal(current.length, 1, `${p.path} marks one page`);
      assert.equal(current[0].text.trim(), p.title);
      assert.ok(current[0].closest("details")!.hasAttribute("open"));
    }
    assert.equal(home.querySelectorAll("#site-nav [aria-current]").length, 0);
  });

  // @req FR:docs-site/browse.nav.small
  it("collapses the navigation behind a menu button on small screens", async () => {
    const css = readDoc("assets/site.css");
    assert.match(
      css,
      /@media \(max-width: 899px\) \{[^}]*\.gen-doc-nav \{[^}]*position: fixed/s,
    );
    assert.match(css, /\.js \.gen-doc-nav:not\(\.is-open\) \{\s*display: none/);
    assert.match(
      css,
      /@media \(max-width: 899px\) \{\s*\.js \.gen-doc-menu \{\s*display: inline-flex/,
    );
    const page = await loadPage("components/actions/");
    const menu = page.document.querySelector(".gen-doc-menu") as HTMLElement;
    const nav = page.document.querySelector("#site-nav")!;
    assert.equal(menu.getAttribute("aria-expanded"), "false");
    menu.click();
    assert.equal(menu.getAttribute("aria-expanded"), "true");
    assert.ok(nav.classList.contains("is-open"));
    key(page, page.document, "Escape");
    assert.equal(menu.getAttribute("aria-expanded"), "false");
    assert.ok(!nav.classList.contains("is-open"));
    await page.close();
  });

  // @req FR:docs-site/browse.search
  it("opens the search dialog from the button and from Ctrl K", async () => {
    const page = await loadPage("foundations/color/");
    const dlg = page.document.querySelector("#search-dlg") as HTMLDialogElement;
    assert.equal(dlg.open, false);
    (page.document.querySelector("[data-search-open]") as HTMLElement).click();
    assert.equal(dlg.open, true);
    dlg.close();
    key(page, page.document, "k", { ctrlKey: true });
    assert.equal(dlg.open, true);
    await page.close();
  });

  // @req FR:docs-site/browse.search.index
  it("lists each page section with title, group, address, and text", () => {
    const index = JSON.parse(readDoc("assets/search.json")) as {
      t: string;
      g: string;
      u: string;
      h: string;
      x: string;
    }[];
    for (const e of index) {
      assert.deepEqual(Object.keys(e).sort(), ["g", "h", "t", "u", "x"]);
      assert.ok(e.t && e.g && e.x, JSON.stringify(e).slice(0, 80));
      assert.ok(
        existsSync(join(DOCS, e.u, e.u ? "index.html" : "index.html")),
        e.u,
      );
    }
    for (const p of PAGES) {
      const entries = index.filter((e) => e.u === `${p.path}/`);
      assert.ok(entries.length >= 1, `${p.path} is indexed`);
      assert.ok(entries.every((e) => e.t === p.title && e.g === p.group));
    }
    const sections = index.filter((e) => e.u === "foundations/color/");
    assert.ok(sections.length >= 2, "one entry for each section");
  });

  // @req FR:docs-site/browse.search.results
  it("lists matches from the search index as a listbox", async () => {
    const page = await loadPage("foundations/color/");
    const d = page.document;
    const list = d.querySelector("#search-results")!;
    assert.equal(list.getAttribute("role"), "listbox");
    (d.querySelector("[data-search-open]") as HTMLElement).click();
    const q = d.querySelector("#search-q") as HTMLInputElement;
    q.value = "toast";
    q.dispatchEvent(new page.window.Event("input", { bubbles: true }));
    await page.settle();
    const options = [...list.querySelectorAll("[role=option]")];
    assert.ok(options.length > 0);
    assert.ok(options.every((o) => o.getAttribute("data-href")));
    assert.equal(options[0].getAttribute("aria-selected"), "true");
    assert.equal(q.getAttribute("aria-expanded"), "true");
    await page.close();
  });

  // @req FR:docs-site/browse.search.keys
  it("moves with the arrow keys, opens with Enter, and closes with Escape", async () => {
    const page = await loadPage("foundations/color/");
    const d = page.document;
    const dlg = d.querySelector("#search-dlg") as HTMLDialogElement;
    (d.querySelector("[data-search-open]") as HTMLElement).click();
    const q = d.querySelector("#search-q") as HTMLInputElement;
    q.value = "button";
    q.dispatchEvent(new page.window.Event("input", { bubbles: true }));
    await page.settle();
    const options = [...d.querySelectorAll("#search-results [role=option]")];
    assert.ok(options.length > 2);
    const selected = () =>
      options.findIndex((o) => o.getAttribute("aria-selected") === "true");
    assert.equal(selected(), 0);
    key(page, q, "ArrowDown");
    assert.equal(selected(), 1);
    assert.equal(q.getAttribute("aria-activedescendant"), options[1].id);
    key(page, q, "ArrowUp");
    assert.equal(selected(), 0);
    key(page, q, "ArrowUp");
    assert.equal(selected(), options.length - 1);
    key(page, q, "ArrowDown");
    key(page, q, "ArrowDown");
    key(page, q, "Enter");
    assert.equal(page.visited.length, 1);
    assert.equal(page.visited[0], options[1].getAttribute("data-href"));
    key(page, q, "Escape");
    assert.equal(dlg.open, false);
    await page.close();
  });

  // @req FR:docs-site/browse.search.status
  it("announces the result state to screen readers", async () => {
    const page = await loadPage("foundations/color/");
    const d = page.document;
    const status = d.querySelector("#search-status")!;
    assert.equal(status.getAttribute("role"), "status");
    (d.querySelector("[data-search-open]") as HTMLElement).click();
    const q = d.querySelector("#search-q") as HTMLInputElement;
    const type = async (v: string) => {
      q.value = v;
      q.dispatchEvent(new page.window.Event("input", { bubbles: true }));
      await page.settle();
    };
    await type("toast");
    assert.match(status.textContent!, /^\d+ results$/);
    await type("zzzzqqqq");
    assert.equal(status.textContent, "No results.");
    await type("");
    assert.match(status.textContent!, /^Type to search/);
    await page.close();
  });

  // @req FR:docs-site/browse.mode
  it("lets a person switch between light and dark mode", async () => {
    const page = await loadPage("foundations/color/", {
      runSite: false,
      media: { dark: true },
    });
    runMockupsScript(page, { dark: true });
    const root = page.document.documentElement;
    const toggle = page.document.querySelector("#mode-toggle") as HTMLElement;
    assert.equal(root.getAttribute("data-gen-mode"), "dark");
    assert.equal(toggle.getAttribute("aria-pressed"), "true");
    toggle.click();
    assert.equal(root.getAttribute("data-gen-mode"), "light");
    assert.equal(toggle.getAttribute("aria-pressed"), "false");
    toggle.click();
    assert.equal(root.getAttribute("data-gen-mode"), "dark");
    await page.close();
  });

  // @req FR:docs-site/browse.mode.remember
  it("remembers the chosen mode", async () => {
    const page = await loadPage("foundations/color/", {
      runSite: false,
      media: { dark: true },
    });
    runMockupsScript(page, { dark: true });
    assert.equal(
      page.window.localStorage.getItem("gen-mockup-mode"),
      null,
      "no choice, nothing stored",
    );
    (page.document.querySelector("#mode-toggle") as HTMLElement).click();
    assert.equal(page.window.localStorage.getItem("gen-mockup-mode"), "light");
    await page.close();
    for (const stored of ["light", "dark"])
      assert.equal(
        runModeScript("foundations/color/", {
          storage: { "gen-mockup-mode": stored },
          media: { dark: stored === "light", light: stored === "dark" },
        }),
        stored,
        "stored choice beats the system",
      );
  });

  // @req FR:docs-site/browse.mode.default
  it("starts in the mode the system prefers when no choice exists", () => {
    assert.equal(
      runModeScript("components/actions/", { media: { light: true } }),
      "light",
    );
    assert.equal(
      runModeScript("components/actions/", { media: { dark: true } }),
      "dark",
    );
  });

  // @req FR:docs-site/browse.mode.flash
  it("sets the mode before first paint", () => {
    for (const p of ["", ...PAGES.map((x) => `${x.path}/`)]) {
      const doc = parseDoc(`${p}index.html`);
      const head = doc.querySelector("head")!;
      const inline = head
        .querySelectorAll("script")
        .find((s) => !s.getAttribute("src"))!;
      assert.ok(inline, `${p} inline script`);
      assert.ok(!inline.hasAttribute("async") && !inline.hasAttribute("defer"));
      assert.ok(!inline.hasAttribute("type"), "classic, blocking script");
      assert.match(inline.text, /setAttribute\("data-gen-mode"/);
      const nodes = head.childNodes;
      const at = (n: unknown) => nodes.indexOf(n as never);
      const firstSheet = head.querySelector("link[rel=stylesheet]")!;
      assert.ok(at(inline) < at(firstSheet), `${p} script before styles`);
    }
  });
});

describe("docs-site access", () => {
  // @req FR:docs-site/browse.access
  it("passes the WCAG 2.2 AA rules that run without layout", async () => {
    const axeSrc = readFileSync(
      createRequire(import.meta.url).resolve("axe-core/axe.min.js"),
      "utf8",
    );
    const run = async (path: string, html?: string) => {
      const page = await loadPage(path, { runSite: false });
      if (html) page.document.body.innerHTML = html;
      const w = page.window as unknown as Record<string, unknown>;
      const axe = new Function(
        "window",
        "document",
        `${axeSrc}; return window.axe;`,
      )(w, page.document);
      const result = await axe.run(page.document, {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
        },
        rules: { "color-contrast": { enabled: false } },
      });
      await page.close();
      return result;
    };
    // The checker reports a real violation, so a clean run means something.
    const control = await run(
      "components/actions/",
      '<main><img src="x.png"><button></button></main>',
    );
    assert.ok(control.violations.length > 0);
    for (const p of ["", ...PAGES.map((x) => `${x.path}/`)]) {
      const result = await run(p);
      assert.ok(result.passes.length > 10, `${p} ran rules`);
      assert.deepEqual(
        result.violations.map((v: { id: string }) => v.id),
        [],
        p,
      );
    }
  });

  // @req FR:docs-site/browse.access.skip
  it("starts each page with a skip link to the main content", () => {
    for (const p of ["", ...PAGES.map((x) => `${x.path}/`)]) {
      const doc = parseDoc(`${p}index.html`);
      const first = doc.querySelectorAll("a, button")[0];
      assert.equal(first.getAttribute("href"), "#main", p);
      assert.match(first.text, /Skip to content/);
      assert.match(
        readDoc(`${p}index.html`),
        /<main id="main"[^>]*tabindex="-1"/,
        p,
      );
    }
  });

  // @req FR:docs-site/browse.access.keyboard
  it("works from the keyboard alone", async () => {
    const page = await loadPage("components/actions/");
    const d = page.document;
    // Every control is a native button, link, input, or summary.
    const clickable = [
      ...d.querySelectorAll(
        "[data-search-open], [data-flip], [data-code-toggle], [data-code-copy], .gen-doc-menu, #mode-toggle",
      ),
    ];
    assert.ok(clickable.length > 5);
    assert.ok(clickable.every((e) => e.tagName === "BUTTON"));
    assert.equal(
      d.querySelectorAll("[tabindex]:not([tabindex='0']):not([tabindex='-1'])")
        .length,
      0,
    );
    // Tabs move with the arrow keys.
    const tabs = [...d.querySelectorAll("[role=tab]")] as HTMLElement[];
    tabs[0].focus();
    key(page, tabs[0], "ArrowRight");
    assert.equal(tabs[1].getAttribute("aria-selected"), "true");
    assert.equal(tabs[1].tabIndex, 0);
    key(page, tabs[1], "End");
    assert.equal(tabs.at(-1)!.getAttribute("aria-selected"), "true");
    // The search dialog runs from the keyboard, with a visible focus class on its trigger.
    assert.ok(
      d
        .querySelector("[data-search-open]")!
        .classList.contains("gen-focusable"),
    );
    await page.close();
  });

  // @req FR:docs-site/browse.access.motion
  it("stops animated visuals under reduced motion", () => {
    const css = readDoc("assets/site.css");
    const block = css.match(
      /@media \(prefers-reduced-motion: reduce\) \{[\s\S]*?\n\}\n/,
    )![0];
    assert.match(block, /scroll-behavior: auto/);
    assert.match(block, /\.gen-doc-hero__flux/);
    assert.match(block, /animation: none !important/);
    assert.match(
      readDoc("assets/flux.js"),
      /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/,
    );
    assert.match(
      readDoc("assets/site.js"),
      /matchMedia\("\(prefers-reduced-motion: reduce\)"\)/,
    );
  });
});

describe("docs-site fonts and reflow", () => {
  const hosted = { dir: newSiteDir() };
  before(() => {
    const r = buildSite(hosted.dir);
    assert.equal(r.status, 0, r.output);
  });

  // @req FR:docs-site/browse.fonts
  it("loads fonts from its own folder and no third-party host", () => {
    const allowed = [
      "https://github.com/Xerilium/genesis",
      "https://xerilium.github.io/genesis/",
      "http://www.w3.org/2000/svg",
      "http://www.w3.org/1999/xhtml",
    ];
    const hostOf = (u: string) => new URL(u).host;
    const ok = new Set(allowed.map(hostOf));
    const files = walk(DOCS).filter((f) => /\.(html|css|js|mjs|json)$/.test(f));
    assert.ok(files.length > 30);
    for (const f of files) {
      const text = readFileSync(f, "utf8");
      for (const m of text.matchAll(
        /(?:src|href|url\()\s*=?\s*["']?(https?:\/\/[^"')\s>]+)/g,
      ))
        assert.ok(
          ok.has(hostOf(m[1])),
          `${relative(DOCS, f)} loads from ${m[1]}`,
        );
    }
    // Pages load only relative scripts and styles.
    for (const p of ["", ...PAGES.map((x) => `${x.path}/`)]) {
      const doc = parseDoc(`${p}index.html`);
      for (const e of doc.querySelectorAll("script[src], link[rel=stylesheet]"))
        assert.doesNotMatch(
          e.getAttribute("src") ?? e.getAttribute("href")!,
          /^(https?:)?\/\//,
          p,
        );
    }
    // The hosted stylesheet names its fonts by a relative path to css/fonts.
    const css = readFileSync(
      join(hosted.dir, "latest/genesis.min.css"),
      "utf8",
    );
    const urls = [...css.matchAll(/url\(["']?([^"')]+)/g)].map((m) => m[1]);
    assert.ok(urls.some((u) => u.includes("fonts/")));
    for (const u of urls.filter((x) => /\.woff2?$/.test(x)))
      assert.match(u, /^\.\.\/fonts\//);
  });

  // @req FR:docs-site/browse.responsive
  it("has the rules that keep every page inside 320px", () => {
    for (const p of ["", ...PAGES.map((x) => `${x.path}/`)]) {
      const doc = parseDoc(`${p}index.html`);
      assert.equal(
        doc.querySelector("meta[name=viewport]")!.getAttribute("content"),
        "width=device-width, initial-scale=1",
        p,
      );
      for (const t of doc.querySelectorAll("main table"))
        assert.ok(
          t.closest(".gen-doc-scroll, .mk-scroll"),
          `${p} table scrolls itself`,
        );
    }
    const css = readDoc("assets/site.css");
    assert.match(
      css,
      /@media \(max-width: 899px\) \{\s*\.gen-doc-shell \{\s*grid-template-columns: minmax\(0, 1fr\)/,
    );
    assert.match(
      css,
      /\.gen-doc-scroll \{\s*overflow-x: auto;\s*max-inline-size: 100%/,
    );
    assert.match(css, /@media \(max-width: 599px\)/);
  });
});

describe("docs-site hosted CSS", () => {
  const dir = newSiteDir();
  const v = version();
  const minor = `${v.major}.${v.minor}`;
  before(() => {
    const r = buildSite(dir);
    assert.equal(r.status, 0, r.output);
  });

  // @req FR:docs-site/css.@css
  it("hosts stylesheets under the site root", () => {
    for (const f of ["genesis.css", "genesis.min.css"])
      assert.ok(existsSync(join(dir, "latest", f)), f);
    assert.ok(statSync(join(dir, "fonts")).isDirectory());
  });

  // @req FR:docs-site/css.@css.version
  it("serves css/{version} as genesis.css and genesis.min.css", () => {
    assert.match(minor, /^\d+\.\d+$/);
    assert.deepEqual(
      readdirSync(join(dir, minor))
        .filter((n) => !n.endsWith(".map"))
        .sort(),
      ["genesis.css", "genesis.min.css"],
    );
  });

  // @req FR:docs-site/css.@css.major
  it("serves css/{major} as genesis.css and genesis.min.css", () => {
    for (const f of ["genesis.css", "genesis.min.css"])
      assert.ok(existsSync(join(dir, v.major, f)), f);
  });

  // @req FR:docs-site/css.@css.latest
  it("serves css/latest as genesis.css and genesis.min.css", () => {
    for (const f of ["genesis.css", "genesis.min.css"])
      assert.ok(existsSync(join(dir, "latest", f)), f);
  });

  // @req FR:docs-site/css.@font
  it("serves one shared folder of font files at css/fonts", () => {
    const fonts = readdirSync(join(dir, "fonts"));
    assert.ok(fonts.length > 0);
    assert.ok(
      fonts.every((f) => /\.woff2?$/.test(f)),
      fonts.join(),
    );
    assert.equal(
      readdirSync(join(dir, minor)).filter((n) => /\.woff2?$/.test(n)).length,
      0,
    );
  });

  // @req FR:docs-site/css.versions
  it("holds one folder for each released minor version", () => {
    const dirs = readdirSync(dir).filter((n) => /^\d+\.\d+$/.test(n));
    assert.deepEqual(dirs, [minor]);
  });

  // @req FR:docs-site/css.versions.files
  it("holds genesis.css, genesis.min.css, and a source map for each", () => {
    assert.deepEqual(readdirSync(join(dir, minor)).sort(), [
      "genesis.css",
      "genesis.css.map",
      "genesis.min.css",
      "genesis.min.css.map",
    ]);
    for (const f of ["genesis.css", "genesis.min.css"]) {
      const map = JSON.parse(
        readFileSync(join(dir, minor, `${f}.map`), "utf8"),
      );
      assert.equal(map.version, 3);
    }
  });

  // @req FR:docs-site/css.versions.immutable
  it("does not change a version folder after release", () => {
    const own = newSiteDir();
    assert.equal(buildSite(own).status, 0);
    const marker = join(own, minor, "genesis.css");
    const before = readFileSync(marker, "utf8");
    writeFileSync(marker, `${before}\n/* released */`);
    const again = buildSite(own);
    assert.notEqual(again.status, 0);
    assert.match(again.output, /immutable/);
    assert.match(readFileSync(marker, "utf8"), /released \*\/$/);
    const skip = buildSite(own, ["--skip-existing"]);
    assert.equal(skip.status, 0);
    assert.match(readFileSync(marker, "utf8"), /released \*\/$/);
  });

  // @req FR:docs-site/css.major
  it("holds css/{major} as a copy of the newest release", () => {
    for (const f of readdirSync(join(dir, minor)))
      assert.equal(
        readFileSync(join(dir, v.major, f), "utf8"),
        readFileSync(join(dir, minor, f), "utf8"),
        f,
      );
  });

  // @req FR:docs-site/css.latest
  it("holds css/latest as a copy of the newest release", () => {
    for (const f of readdirSync(join(dir, minor)))
      assert.equal(
        readFileSync(join(dir, "latest", f), "utf8"),
        readFileSync(join(dir, minor, f), "utf8"),
        f,
      );
  });

  // @req FR:docs-site/css.fonts
  it("holds every font file in css/fonts", () => {
    const wanted = new Set<string>();
    for (const f of ["genesis.css", "genesis.min.css"])
      for (const m of readFileSync(join(dir, minor, f), "utf8").matchAll(
        /url\(["']?\.\.\/fonts\/([^"')]+)/g,
      ))
        wanted.add(m[1]);
    assert.ok(wanted.size > 0);
    for (const font of wanted)
      assert.ok(existsSync(join(dir, "fonts", font)), font);
  });

  // @req FR:docs-site/css.fonts.url
  it("points to fonts by a relative URL that resolves to css/fonts", () => {
    for (const folder of [minor, v.major, "latest"])
      for (const f of ["genesis.css", "genesis.min.css"]) {
        const css = readFileSync(join(dir, folder, f), "utf8");
        const urls = [...css.matchAll(/url\(["']?([^"')]+)/g)].map((m) => m[1]);
        assert.ok(urls.length > 0);
        for (const u of urls) {
          assert.match(u, /^\.\.\/fonts\/[^/]+$/, u);
          assert.ok(existsSync(join(dir, folder, u)), `${folder}/${u}`);
        }
      }
  });

  // @req FR:docs-site/css.fonts.names
  it("carries a content hash in each font file name", () => {
    for (const f of readdirSync(join(dir, "fonts")))
      assert.match(f, /-[A-Z0-9]{8}\.woff2?$/, f);
  });

  // @req FR:docs-site/css.contents
  it("matches the ./css stylesheet of the same package version", async () => {
    const requireFromReact = createRequire(join(REACT, "package.json"));
    const { build } = requireFromReact("esbuild");
    const out = await build({
      entryPoints: [join(REACT, "src/css/index.css")],
      bundle: true,
      write: false,
      outdir: join(REACT, "dist"),
      loader: { ".woff2": "file", ".woff": "file" },
      assetNames: "fonts/[name]-[hash]",
    });
    const plain = (css: string) =>
      css
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .replace(/url\([^)]*\)/g, "url()")
        .trim();
    const own = out.outputFiles.find((f: { path: string }) =>
      f.path.endsWith(".css"),
    )!.text;
    const hostedCss = readFileSync(join(dir, minor, "genesis.css"), "utf8");
    assert.equal(plain(hostedCss), plain(own));
    const fontUrls = (css: string) =>
      [...css.matchAll(/url\(["']?[^"')]*?([^/"')]+\.woff2?)/g)].map(
        (m) => m[1],
      );
    assert.deepEqual(fontUrls(hostedCss), fontUrls(own));
    assert.equal(
      JSON.parse(readFileSync(join(REACT, "package.json"), "utf8")).version,
      v.full,
    );
  });
});
