import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(
  resolve(process.cwd(), "src/css/foundations.css"),
  "utf8",
);

/** Declarations of the first rule that follows the selector, as name -> value. */
function declarations(selector: string, within = css): Map<string, string> {
  const start = within.indexOf(selector);
  expect(start, `missing ${selector}`).toBeGreaterThan(-1);
  const body = within.slice(within.indexOf("{", start) + 1);
  let depth = 1;
  let i = 0;
  while (depth > 0 && i < body.length) {
    if (body[i] === "{") depth++;
    if (body[i] === "}") depth--;
    i++;
  }
  const text = body.slice(0, i - 1).replace(/\/\*[\s\S]*?\*\//g, "");
  const map = new Map<string, string>();
  for (const m of text.matchAll(/(--gen-[\w-]+|color-scheme):\s*([^;]+);/g)) {
    map.set(
      m[1]!,
      m[2]!
        .replace(/\s+/g, " ")
        .replace(/\( /g, "(")
        .replace(/ \)/g, ")")
        .trim(),
    );
  }
  return map;
}

function mediaBlock(query: string): string {
  const start = css.indexOf(`@media (${query})`);
  expect(start, `missing @media ${query}`).toBeGreaterThan(-1);
  return css.slice(start);
}

describe("modes", () => {
  const light = declarations('[data-gen-mode="light"]');
  const dark = declarations('[data-gen-mode="dark"]');
  const contrast = declarations('[data-gen-mode="contrast"]');

  // @req FR:sdk-css/modes.switch
  it("defines the same role names in light, dark, and contrast", () => {
    const names = (m: Map<string, string>) =>
      [...m.keys()].filter((k) => k !== "color-scheme").sort();
    expect(names(dark)).toEqual(names(light));
    for (const name of names(light)) {
      expect(contrast.has(name), `contrast lacks ${name}`).toBe(true);
    }
  });

  // @req FR:sdk-css/modes.contrast
  it("uses the contrast values the themes feature sets", () => {
    expect(contrast.get("--gen-color-surface-canvas")).toBe("#000000");
    expect(contrast.get("--gen-color-text-primary")).toBe("#ffffff");
    expect(contrast.get("--gen-color-border-focus")).toBe("#ffd400");
    expect(contrast.get("--gen-shape-elevation-2")).toBe("none");
    expect(contrast.get("--gen-shape-stroke-hairline")).toBe("2px");
  });

  // @req FR:sdk-css/modes.auto
  it("resolves auto to dark under prefers-color-scheme: dark", () => {
    const auto = declarations(
      '[data-gen-mode="auto"]',
      mediaBlock("prefers-color-scheme: dark"),
    );
    expect(auto).toEqual(dark);
  });

  // @req FR:sdk-css/modes.auto
  it("resolves auto to contrast under prefers-contrast: more, after dark", () => {
    const auto = declarations(
      '[data-gen-mode="auto"]',
      mediaBlock("prefers-contrast: more"),
    );
    expect(auto).toEqual(contrast);
    expect(css.indexOf("@media (prefers-contrast: more)")).toBeGreaterThan(
      css.indexOf("@media (prefers-color-scheme: dark)"),
    );
  });

  it("resolves auto to light by default", () => {
    expect(css).toMatch(/\[data-gen-mode="auto"\] \{\s*color-scheme: light/);
  });
});
