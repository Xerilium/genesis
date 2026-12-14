import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { beforeAll, describe, expect, it } from "vitest";
import {
  buildCss,
  classesIn,
  packageRoot,
  readPackageFile,
  type BuiltCss,
} from "./fixtures";

const pkg = JSON.parse(readPackageFile("package.json")) as {
  exports: Record<string, unknown>;
  sideEffects: string[];
  files: string[];
};
const readme = readPackageFile("README.md");

let built: BuiltCss;
beforeAll(() => {
  built = buildCss();
}, 60_000);

describe("sdk-css package", () => {
  // @req FR:sdk-css/package.@css
  it("exports ./css as the full stylesheet with the fonts beside it", () => {
    expect(pkg.exports["./css"]).toBe("./dist/genesis.css");
    expect(built.css).toContain("--gen-color-surface-canvas");
    expect(built.css).toContain(".gen-btn");
    expect(built.fonts.length).toBeGreaterThan(0);
  });

  // @req FR:sdk-css/package.@file
  it("builds one standalone stylesheet with the fonts embedded", () => {
    expect(built.standalone).toContain("url(data:font/woff2");
    expect(built.standalone).not.toMatch(/url\(["']?\.?\/?fonts\//);
  });

  // @req FR:sdk-css/package.sideeffects
  it("marks only CSS files as having side effects", () => {
    expect(pkg.sideEffects).toEqual(["**/*.css"]);
  });

  // @req FR:sdk-css/package.notices
  it("ships the license and the third-party notices", () => {
    expect(pkg.files).toEqual(
      expect.arrayContaining(["LICENSE", "THIRD_PARTY_NOTICES.md"]),
    );
    expect(existsSync(resolve(packageRoot, "LICENSE"))).toBe(true);
    const notices = readPackageFile("THIRD_PARTY_NOTICES.md");
    expect(notices).toContain("Fluent System Icons");
    expect(notices).toContain("Geist");
  });

  // @req FR:sdk-css/package.output
  it("outputs gen-* rules and --gen-* values", () => {
    expect(built.css).toMatch(/--gen-color-text-primary:/);
    expect(built.css).toMatch(/\.gen-focusable:focus-visible/);
  });

  // @req FR:sdk-css/css.output
  it("makes no network request for fonts in the standalone file", () => {
    expect(built.standalone).not.toMatch(/https?:\/\//);
    expect(built.standalone).not.toMatch(/url\((?!data:)/);
  });

  // @req FR:sdk-css/css.unframed
  it("depends on no UI framework and no docs site", () => {
    const rules = built.css.replace(/\/\*[\s\S]*?\*\//g, "");
    expect(rules).not.toMatch(/https?:\/\//);
    expect(rules).not.toMatch(/react|docs\//i);
  });
});

describe("sdk-css fonts", () => {
  // @req FR:sdk-css/fonts.family
  it("ships Geist Sans for text and Geist Mono for data", () => {
    expect(built.css).toMatch(/font-family:\s*"?Geist Variable"?/);
    expect(built.css).toMatch(/font-family:\s*"?Geist Mono Variable"?/);
    expect(built.css).toMatch(
      /--gen-font-family-text:\s*"Geist Variable"[^;]*sans-serif/,
    );
    expect(built.css).toMatch(
      /--gen-font-family-data:\s*"Geist Mono Variable"[^;]*monospace/,
    );
  });

  // @req FR:sdk-css/fonts.variable
  it("ships both families as variable fonts", () => {
    const faces = built.css.match(/@font-face\s*\{[^}]*\}/g) ?? [];
    expect(faces.length).toBeGreaterThan(0);
    for (const face of faces) {
      expect(face).toMatch(/font-weight:\s*100 900/);
    }
    expect(built.fonts.every((f) => /variable|wght/i.test(f))).toBe(true);
  });

  // @req FR:sdk-css/fonts.split
  it("loads ./css fonts from a fonts folder by relative URL", () => {
    const urls = [...built.css.matchAll(/url\(["']?([^"')]+)["']?\)/g)].map(
      (m) => m[1]!,
    );
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(url).toMatch(/^\.\/fonts\/[^/]+\.woff2?$/);
  });

  // @req FR:sdk-css/fonts.embed
  it("embeds the font files as data in the standalone file", () => {
    const urls = [
      ...built.standalone.matchAll(/url\(["']?([^"')]+)["']?\)/g),
    ].map((m) => m[1]!);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) expect(url).toMatch(/^data:font\/woff2?;base64,/);
  });

  // @req FR:sdk-css/fonts.network
  it("requests no font from a third-party host", () => {
    for (const css of [built.css, built.standalone]) {
      expect(css).not.toMatch(/https?:\/\//);
      expect(css).not.toMatch(/@import\s+url/);
    }
  });
});

describe("sdk-css stable surfaces", () => {
  // @req FR:sdk-css/stable.surface
  it("lists exactly three stable surfaces in the README", () => {
    expect(readme).toMatch(
      /Three surfaces are stable: `--gen-\*` values, `gen-\*` classes, and component props/,
    );
  });

  // @req FR:sdk-css/stable.values
  it("keeps each value name and role in the README groups", () => {
    const groups = readme.match(/Groups: ([^.]+)\./)?.[1] ?? "";
    expect(groups.length).toBeGreaterThan(0);
    for (const group of groups
      .split(",")
      .map((g) => g.replace(/`/g, "").trim())) {
      expect(built.css, group).toContain(`--gen-${group}-`);
    }
    expect(readme).toMatch(/keeps its role; its literal value can change/);
  });

  // @req FR:sdk-css/stable.classes
  it("styles every class that the README markup uses", () => {
    const defined = classesIn(built.css);
    const classes = [...readme.matchAll(/class="([^"]+)"/g)].flatMap((m) =>
      m[1]!.split(/\s+/),
    );
    expect(classes.length).toBeGreaterThan(0);
    for (const name of classes) expect(defined, name).toContain(name);
    for (const m of readme.matchAll(/`(gen-[a-z-]+)`/g)) {
      expect(defined, m[1]).toContain(m[1]);
    }
  });

  // @req FR:sdk-css/stable.deprecate
  it("states the deprecation window in the README", () => {
    expect(readme).toMatch(
      /deprecated stable surface stays for one major version/,
    );
    expect(readme).toMatch(/CHANGELOG names its replacement/);
  });

  // @req FR:sdk-css/stable.docs
  it("lists the stable surfaces under the public contract", () => {
    expect(readme).toMatch(/## Public contract/);
    expect(readme).toMatch(/### Foundations values/);
    expect(readme).toMatch(/### Components/);
  });

  // @req FR:sdk-css/stable.docs.internal
  it("names the internal surfaces in the README", () => {
    expect(readme).toMatch(
      /internal[^.]*source layout, CSS rule order, build output paths, and any DOM structure that this README does not document/,
    );
  });
});
