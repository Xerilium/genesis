import { readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { DOCS, home, page, read, words } from "./helpers.ts";

/** Every built `index.html` under `docs/`, as a path relative to `docs/`. */
const pages = (dir = DOCS): string[] =>
  readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    if (name === "css" || name === "assets" || name === "node_modules")
      return [];
    if (statSync(p).isDirectory()) return pages(p);
    return name === "index.html" ? [relative(DOCS, p)] : [];
  });

const reference = pages().filter((p) =>
  /^(foundations|components|resources)\//.test(p),
);

describe("site pages", () => {
  // @req FR:docs-site/pages.groups.home
  it("opens on the story home that links to every group", () => {
    const hrefs = home()
      .querySelectorAll(".st-idx a")
      .map((a) => a.getAttribute("href")!);
    for (const group of [
      "foundations/",
      "components/",
      "resources/",
      "mockups",
    ])
      expect(
        hrefs.some((h) => h.startsWith(group)),
        group,
      ).toBe(true);
    expect(home().querySelectorAll("[data-ch]")).toHaveLength(9);
  });

  // @req FR:docs-site/browse.nav
  it("marks the current page in the navigation of every reference page", () => {
    expect(reference.length).toBeGreaterThanOrEqual(14);
    for (const p of reference) {
      const nav = page(p).querySelector("nav[aria-label]:has(a[aria-current])");
      const current = page(p).querySelectorAll('a[aria-current="page"]');
      expect(current.length, p).toBeGreaterThanOrEqual(1);
      expect(nav, p).toBeTruthy();
    }
  });

  // @req FR:docs-site/browse.mode
  it("offers the mode switch on every page", () => {
    for (const p of pages()) {
      const toggle = page(p).querySelector("#mode-toggle");
      expect(toggle, p).toBeTruthy();
      expect(toggle!.getAttribute("aria-pressed"), p).toMatch(/true|false/);
    }
  });
});

describe("page shell", () => {
  // @req FR:docs-site/pages.blurb
  it("opens each reference page with a summary of at most 25 words", () => {
    for (const p of reference) {
      const m = /class="gen-doc-lede">([^<]*)</.exec(read(`docs/${p}`));
      expect(m, p).toBeTruthy();
      expect(words(m![1]).length, p).toBeLessThanOrEqual(25);
    }
  });

  // @req FR:docs-site/pages.sequence
  it("links each reference page to its previous or next page", () => {
    for (const p of reference) {
      const links = page(p).querySelectorAll("nav.gen-doc-pn a");
      expect(links.length, p).toBeGreaterThanOrEqual(1);
    }
  });

  // @req FR:docs-site/pages.toc
  it("lists the sections of each foundations and component page", () => {
    for (const p of reference.filter((x) => !x.startsWith("resources/"))) {
      const doc = page(p);
      const links = doc.querySelectorAll('aside[aria-label="On this page"] a');
      expect(links.length, p).toBeGreaterThanOrEqual(1);
      for (const a of links)
        expect(doc.querySelector(a.getAttribute("href")!), p).toBeTruthy();
    }
  });

  // @req FR:docs-site/browse.mode.flash
  it("sets the mode in the head before the first stylesheet", () => {
    for (const p of pages().filter((x) => !x.startsWith("mockups/"))) {
      const html = read(`docs/${p}`);
      const script = html.indexOf('setAttribute("data-gen-mode"');
      expect(script, p).toBeGreaterThan(0);
      expect(script, p).toBeLessThan(html.indexOf('rel="stylesheet"'));
    }
  });

  // @req FR:docs-site/browse.mode.default
  it("starts in the mode the system prefers when no choice exists", () => {
    expect(read("docs/index.html")).toContain("prefers-color-scheme: light");
  });

  // @req FR:docs-site/browse.mode.remember
  it("reads and writes the chosen mode in local storage", () => {
    expect(read("docs/index.html")).toContain("localStorage.getItem(");
    expect(read("docs/mockups/mockups.js")).toContain("localStorage.setItem(");
  });
});

describe("home story styles", () => {
  const css = read("docs/assets/story.css");

  // @req FR:docs-site/story.mode
  it("takes its colors from foundations values so both modes apply", () => {
    const literals = css
      .split("\n")
      .filter((l) => /#[0-9a-fA-F]{3,8}\b|rgba?\(/.test(l))
      .map((l) => l.trim());
    expect(literals).toEqual([
      "-webkit-mask-image: linear-gradient(#000 70%, transparent);",
      "mask-image: linear-gradient(#000 70%, transparent);",
      "color: #0b0f17;",
      "color: #fff;",
      "0 0 120px -30px rgb(var(--gen-halo-mid) / var(--gen-halo-alpha));",
    ]);
  });

  // @req FR:docs-site/browse.responsive.story
  it("clips sideways overflow and adapts set pieces below 720px", () => {
    expect(css).toMatch(/\.st-home\s*\{[^}]*overflow-x:\s*clip/);
    expect(css).toMatch(/@media \(max-width: 720px\)/);
    expect(css).toMatch(/@media \(max-width: 560px\)/);
  });
});
