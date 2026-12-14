import { describe, expect, it } from "vitest";
import { CHAPTERS, storyBody } from "../../scripts/docs/story.ts";
import { embeds, playgrounds } from "../../docs/assets/playgrounds.mjs";
import { home, read, snippet, words } from "./helpers.ts";

const doc = home();
const chapters = doc.querySelectorAll("[data-ch]");
const byId = (id: string) => doc.querySelector(`#${id}`)!;

describe("home story structure", () => {
  // @req FR:docs-site/story.@web
  it("serves one article of chapters at the site root", () => {
    expect(doc.querySelectorAll("article.st")).toHaveLength(1);
    expect(chapters).toHaveLength(9);
  });

  // @req FR:docs-site/story.hero
  it("opens with a hero that holds one headline", () => {
    const hero = doc.querySelector("#main .st-hero")!;
    expect(hero).toBeTruthy();
    expect(hero.querySelectorAll("h1")).toHaveLength(1);
    expect(words(hero.querySelector("h1")!.text).length).toBeGreaterThan(0);
    expect(
      doc.querySelector("#main")!.querySelector("article")!.firstElementChild!
        .tagName,
    ).toBe("NAV");
    expect(hero.previousElementSibling!.classList.contains("st-rail")).toBe(
      true,
    );
  });

  // @req FR:docs-site/story.hero.links
  it("links the hero to the first chapter and to a reference page", () => {
    const hrefs = doc
      .querySelectorAll(".st-hero__cta a")
      .map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("#vision");
    expect(hrefs).toContain("foundations/color/");
  });

  // @req FR:docs-site/story.chapters
  it("presents the nine chapters in order", () => {
    expect(chapters.map((c) => c.id)).toEqual([
      "vision",
      "color",
      "type",
      "geometry",
      "layering",
      "motion",
      "intelligence",
      "components",
      "adopt",
    ]);
    expect(CHAPTERS.map(([id]) => id)).toEqual(chapters.map((c) => c.id));
  });

  // @req FR:docs-site/story.chapters.vision
  it("states the promises and the design principles in the vision chapter", () => {
    const v = byId("vision");
    expect(v.querySelectorAll(".st-promise li")).toHaveLength(3);
    expect(v.querySelectorAll(".st-principle").length).toBeGreaterThanOrEqual(
      1,
    );
    const built = storyBody([
      { t: "One voice", d: "Every interface speaks alike." },
    ]);
    expect(built).toContain("One voice");
    expect(built).toContain("Every interface speaks alike.");
  });

  // @req FR:docs-site/story.chapters.foundations
  it("shows each foundation as a live visual", () => {
    expect(byId("color").querySelectorAll(".st-pillar")).toHaveLength(4);
    expect(
      byId("color").querySelectorAll(".gen-flag, .gen-btn").length,
    ).toBeGreaterThan(0);
    expect(byId("type").querySelector("[data-type-range]")).toBeTruthy();
    expect(byId("geometry").querySelector(".gen-btn")).toBeTruthy();
    expect(byId("layering").querySelector(".gen-toast")).toBeTruthy();
  });

  // @req FR:docs-site/story.chapters.flux
  it("offers the Ambient and Living levels in the motion chapter", () => {
    const values = byId("motion")
      .querySelectorAll('input[name="st-flux"]')
      .map((i) => i.getAttribute("value"));
    expect(values.sort()).toEqual(["ambient", "living"]);
    expect(byId("motion").querySelector("canvas[data-flux]")).toBeTruthy();
  });

  // @req FR:docs-site/story.chapters.intelligence
  it("shows the three treatments on live components", () => {
    const i = byId("intelligence");
    for (const level of ["none", "contextual", "hero"]) {
      const lvl = i.querySelector(`.st-lvl--${level}`)!;
      expect(lvl).toBeTruthy();
      expect(lvl.querySelector(".gen-btn")).toBeTruthy();
    }
    expect(i.querySelectorAll('input[name="st-state"]').length).toBeGreaterThan(
      1,
    );
  });

  // @req FR:docs-site/story.chapters.components
  it("shows live components together in one workflow", () => {
    const c = byId("components");
    expect(c.querySelectorAll(".gen-row").length).toBeGreaterThan(1);
    for (const sel of [
      ".gen-btn",
      ".gen-pill",
      ".gen-list",
      ".gen-input",
      ".gen-flag",
    ]) {
      expect(c.querySelector(sel), sel).toBeTruthy();
    }
  });

  // @req FR:docs-site/story.chapters.adopt
  it("shows the stylesheet link, the React import, and the mode switch", () => {
    const a = byId("adopt");
    expect(snippet("cd-css")).toMatch(/<link rel="stylesheet"/);
    expect(snippet("cd-react")).toContain(
      'import "@xerilium/genesis-react/css"',
    );
    expect(
      a
        .querySelectorAll('input[name="st-theme"]')
        .map((i) => i.getAttribute("value")),
    ).toEqual(["light", "dark", "contrast", "auto"]);
  });

  // @req FR:docs-site/story.chapters.adopt.copy
  it("puts a copy button on each snippet", () => {
    const snippets = byId("adopt").querySelectorAll(".st-code");
    expect(snippets).toHaveLength(2);
    for (const s of snippets) {
      const id = s.querySelector("button")!.getAttribute("data-copy")!;
      expect(id.length).toBeGreaterThan(0);
      expect(snippet(id).length).toBeGreaterThan(0);
    }
  });

  // @req FR:docs-site/story.setpiece
  it("holds one set piece in each chapter", () => {
    for (const c of chapters)
      expect(c.querySelectorAll(".st-ch__set"), c.id).toHaveLength(1);
  });

  // @req FR:docs-site/story.setpiece.words
  it("holds at most 60 words in each heading and lede", () => {
    for (const c of chapters) {
      const head = c.querySelector(".st-ch__head")!;
      expect(words(head.text).length, c.id).toBeLessThanOrEqual(60);
    }
  });

  // @req FR:docs-site/story.depth
  it("ends each chapter with a link to its detail page", () => {
    for (const c of chapters) {
      const a = c.querySelector(".st-ch__go a[href]");
      expect(a, c.id).toBeTruthy();
      expect(c.lastElementChild!.classList.contains("st-ch__go"), c.id).toBe(
        true,
      );
    }
  });

  // @req FR:docs-site/story.rail
  it("shows a rail with one link to each chapter", () => {
    const links = doc.querySelectorAll(".st-rail a");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(
      chapters.map((c) => `#${c.id}`),
    );
  });

  // @req FR:docs-site/story.rail.keyboard
  it("builds the rail from native links and a native button", () => {
    for (const a of doc.querySelectorAll(".st-rail a")) {
      expect(a.getAttribute("href")).toMatch(/^#/);
      expect(a.classList.contains("gen-focusable")).toBe(true);
      expect(a.hasAttribute("tabindex")).toBe(false);
    }
    expect(
      doc
        .querySelector(".st-rail button[data-pause]")!
        .hasAttribute("tabindex"),
    ).toBe(false);
  });

  // @req FR:docs-site/story.live
  it("renders live components from gen-* markup and the hosted stylesheet", () => {
    expect(read("docs/index.html")).toContain(
      'href="./css/latest/genesis.min.css"',
    );
    for (const el of doc.querySelectorAll("#main [class*='gen-btn']")) {
      expect(el.classList.value.some((c) => c.startsWith("gen-btn"))).toBe(
        true,
      );
    }
    expect(doc.querySelectorAll("#main .gen-btn").length).toBeGreaterThan(3);
  });

  // @req FR:docs-site/story.output
  it("builds one page with nine chapters, a rail, and a pause button", () => {
    expect(doc.querySelectorAll("[data-ch]")).toHaveLength(9);
    expect(doc.querySelectorAll(".st-rail")).toHaveLength(1);
    expect(doc.querySelectorAll("[data-pause]")).toHaveLength(1);
    expect(
      doc.querySelector("[data-pause]")!.getAttribute("aria-pressed"),
    ).toBe("false");
  });
});

describe("live embeds", () => {
  const sample = playgrounds.button.render({
    importance: "primary",
    intent: "default",
    intelligence: "none",
    size: "medium",
    presentation: "default",
    state: "resting",
  });

  // @req FR:docs-playground/embed.@attr
  it("marks each embed with data-embed", () => {
    const names = doc
      .querySelectorAll("[data-embed]")
      .map((e) => e.getAttribute("data-embed"));
    expect(names.sort()).toEqual([
      "flux",
      "intelligence",
      "layering",
      "themes",
      "workflow",
    ]);
  });

  // @req FR:docs-playground/embed.render
  it("renders the playground markup of the same component", () => {
    expect(embeds.intelligence.render({ state: "resting" })).toContain(sample);
    expect(embeds.workflow.render({ intel: "none" })).toContain(
      'class="gen-btn',
    );
  });

  // @req FR:docs-playground/embed.first
  it("builds the first state of each rendered embed into the page", () => {
    for (const name of ["intelligence", "workflow"]) {
      const stage = doc.querySelector(
        `[data-embed="${name}"] [data-embed-stage]`,
      )!;
      expect(stage.innerHTML.trim().length, name).toBeGreaterThan(0);
    }
    expect(
      doc.querySelectorAll(
        '[data-embed="intelligence"] [data-embed-stage] .st-lvl',
      ),
    ).toHaveLength(3);
  });

  // @req FR:docs-playground/embed.control.names
  it("names each embed control with a legend", () => {
    const groups = doc.querySelectorAll("[data-embed-control]");
    expect(groups.length).toBeGreaterThan(0);
    for (const g of groups) {
      expect(g.tagName).toBe("FIELDSET");
      expect(g.querySelector("legend")!.text.trim().length).toBeGreaterThan(0);
    }
  });

  // @req FR:docs-playground/embed.control.keyboard
  it("builds each embed control from native radio inputs", () => {
    for (const g of doc.querySelectorAll("[data-embed-control]")) {
      const inputs = g.querySelectorAll("input");
      expect(inputs.length).toBeGreaterThan(1);
      for (const i of inputs) {
        expect(i.getAttribute("type")).toBe("radio");
        expect(i.hasAttribute("tabindex")).toBe(false);
      }
      expect(g.querySelectorAll("input[checked]")).toHaveLength(1);
    }
  });

  // @req FR:docs-playground/embed.intelligence
  it("renders the None, Contextual, and Hero treatments", () => {
    const out = embeds.intelligence.render({ state: "resting" });
    for (const level of ["none", "contextual", "hero"])
      expect(out).toContain(`st-lvl--${level}`);
    expect(embeds.intelligence.render({ state: "working" })).toContain(
      'aria-busy="true"',
    );
  });

  // @req FR:docs-playground/embed.mode
  it("sets no mode on an embed except the mode its own control picks", () => {
    for (const name of ["intelligence", "layering", "workflow", "flux"]) {
      const e = doc.querySelector(`[data-embed="${name}"]`)!;
      expect(e.hasAttribute("data-gen-mode"), name).toBe(false);
      expect(e.querySelector("[data-gen-mode]"), name).toBeNull();
    }
    const box = doc.querySelector('[data-embed="themes"] [data-theme-box]')!;
    expect(box.getAttribute("data-gen-mode")).toBe(
      doc
        .querySelector('input[name="st-theme"][checked]')!
        .getAttribute("value"),
    );
  });

  // @req FR:docs-playground/embed.motion
  it("stops embed animation under reduced motion", () => {
    const css = read("docs/assets/story.css");
    const reduced = css.slice(
      css.indexOf("@media (prefers-reduced-motion: reduce)"),
    );
    expect(reduced).toMatch(/\.st-ease__d\s*\{\s*animation:\s*none/);
  });

  // @req FR:docs-playground/embed.output
  it("returns a stage of live components for each embed", () => {
    expect(
      embeds.intelligence.render({ state: "resting" }).match(/class="st-lvl /g),
    ).toHaveLength(3);
    expect(embeds.workflow.render({ intel: "contextual" })).toContain(
      "data-req-list",
    );
  });
});

describe("home story motion rules", () => {
  // @req FR:docs-site/story.reveal.motion
  it("shows hidden chapters in place under reduced motion", () => {
    const css = read("docs/assets/story.css");
    const reduced = css.slice(
      css.indexOf("@media (prefers-reduced-motion: reduce)"),
    );
    expect(reduced).toMatch(
      /\.js \.st-ch:not\(\.is-in\) \.st-ch__set\s*\{\s*transform:\s*none/,
    );
  });

  // @req FR:docs-site/story.pause
  it("pauses animation through one class on the page", () => {
    const css = read("docs/assets/story.css");
    expect(css).toMatch(
      /\.st-home\.is-paused \*\s*\{\s*animation-play-state:\s*paused/,
    );
    expect(read("docs/index.html")).toContain('<body class="st-home">');
  });
});
