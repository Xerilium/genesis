import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import * as api from "./index";

const root = process.cwd();
const read = (p: string) => readFileSync(resolve(root, p), "utf8");
const pkg = JSON.parse(read("package.json")) as {
  name: string;
  publishConfig: { access: string };
  exports: Record<string, string | Record<string, string>>;
  peerDependencies: Record<string, string>;
};

describe("sdk-react package", () => {
  // @req FR:sdk-react/package.@npm
  it("publishes @xerilium/genesis-react with public access", () => {
    expect(pkg.name).toBe("@xerilium/genesis-react");
    expect(pkg.publishConfig.access).toBe("public");
  });

  // @req FR:sdk-react/package.@esm
  it("exports the components as an ES module at the root", () => {
    expect(pkg.exports["."]).toMatchObject({ import: "./dist/index.js" });
    expect(read("package.json")).toMatch(/"type": "module"/);
    for (const name of [
      "Button",
      "SplitButton",
      "Input",
      "TextField",
      "Menu",
      "MenuItem",
      "MenuSeparator",
      "Toast",
      "FilterPill",
      "List",
      "ListRow",
      "Icon",
    ]) {
      expect(api, name).toHaveProperty(name);
    }
  });

  // @req FR:sdk-react/package.peers
  it("accepts React 18.2 and later and React 19 as peers", () => {
    for (const name of ["react", "react-dom"]) {
      expect(pkg.peerDependencies[name]).toBe("^18.2.0 || ^19.0.0");
    }
  });

  // @req FR:sdk-react/package.types
  it("ships type declarations for every component and prop", () => {
    expect(pkg.exports["."]).toMatchObject({ types: "./dist/index.d.ts" });
    expect(read("tsup.config.ts")).toMatch(/dts:\s*true/);
    const index = read("src/index.ts");
    for (const name of [
      "Button",
      "SplitButton",
      "Input",
      "TextField",
      "Menu",
      "MenuItem",
      "Toast",
      "FilterPill",
      "List",
      "ListRow",
      "Icon",
    ]) {
      expect(index, name).toContain(`${name}Props`);
    }
  });

  // @req FR:sdk-react/package.styles
  it("exports the CSS SDK stylesheet as ./css", () => {
    expect(pkg.exports["./css"]).toBe("./dist/genesis.css");
    expect(read("README.md")).toContain('import "@xerilium/genesis-react/css"');
  });

  // @req FR:sdk-react/package.output
  it("outputs typed components and the --gen-* values", () => {
    expect(typeof api.Button).toBe("object");
    expect(read("src/css/foundations.css")).toContain(
      "--gen-color-surface-canvas",
    );
  });
});

describe("sdk-react architecture constraints", () => {
  const sources = [
    "Button",
    "FilterPill",
    "Icon",
    "ListRow",
    "Menu",
    "SplitButton",
    "TextField",
    "Toast",
    "icons",
  ].map((n) => read(`src/components/${n}.tsx`));

  it("defines no style in a component", () => {
    for (const source of sources) {
      expect(source).not.toMatch(/\bstyle=|\.css["']|createElement\(["']style/);
    }
  });

  it("reads no docs site or product at runtime", () => {
    for (const source of sources) {
      expect(source).not.toMatch(/\bfetch\(|XMLHttpRequest|https?:\/\//);
    }
  });
});
