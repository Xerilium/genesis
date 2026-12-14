import { describe, expect, it } from "vitest";
import { home, read } from "./helpers.ts";

describe("home page", () => {
  // @req FR:docs-story/story.@doc
  it("opens on the story home that links to every group", () => {
    const hrefs = home()
      .querySelectorAll("#site-nav a")
      .map((a) => a.getAttribute("href")!.replace(/^\.\//, ""));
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
});

describe("home story styles", () => {
  const css = read("docs/assets/story.css");

  // @req FR:docs-story/story.mode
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

  // @req FR:docs-story/story.responsive
  it("clips sideways overflow and adapts set pieces below 720px", () => {
    expect(css).toMatch(/\.st-home\s*\{[^}]*overflow-x:\s*clip/);
    expect(css).toMatch(/@media \(max-width: 720px\)/);
    expect(css).toMatch(/@media \(max-width: 560px\)/);
  });
});
