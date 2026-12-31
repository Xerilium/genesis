import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { RegistryBuilder } from "./build.js";

const CORE_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "..",
);

const ENTRY = `---
code: WidgetBroke
message: The widget broke.
severity: minor
category: Widgets
source: feature:widgets
---

# WidgetBroke

The widget snapped in half.

## Mitigation

1. Replace the widget.

## Internal notes

Never surfaced.
`;

describe("RegistryBuilder.build", () => {
  let root: string;
  let codesDir: string;
  let distDir: string;
  let localesDir: string;

  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), "build-registry-"));
    codesDir = path.join(root, "codes");
    distDir = path.join(root, "dist");
    localesDir = path.join(root, "locales", "en");
    fs.mkdirSync(codesDir);
    fs.writeFileSync(path.join(codesDir, "WidgetBroke.md"), ENTRY);
    fs.writeFileSync(path.join(codesDir, "notes.txt"), "not a registry entry");
  });

  afterEach(() => {
    fs.rmSync(root, { recursive: true, force: true });
  });

  /**
   * @req FR:error-registry/build.@api
   * @req FR:error-registry/build.input
   * @req FR:error-registry/build.output
   * @req FR:error-registry/registry.@md
   */
  it("writes codes.ts, codes.json, and errors.json from the codes/*.md entries", () => {
    const result = RegistryBuilder.build({
      packageName: "Widget",
      augmentModule: "@scope/runtime",
      codesDir,
      distDir,
      localesDir,
    });

    expect(result).toEqual({ count: 1 });
    expect(fs.readFileSync(path.join(distDir, "codes.ts"), "utf-8")).toContain(
      "WidgetErrorCodes",
    );
    const catalog = JSON.parse(
      fs.readFileSync(path.join(distDir, "codes.json"), "utf-8"),
    );
    expect(catalog.package).toBe("Widget");
    expect(catalog.entries.map((e: { code: string }) => e.code)).toEqual([
      "WidgetBroke",
    ]);
    const locales = JSON.parse(
      fs.readFileSync(path.join(localesDir, "errors.json"), "utf-8"),
    );
    expect(locales["WidgetBroke"]).toBe("The widget broke.");
  });

  // @req FR:error-registry/codes.target
  it("points the module augmentation at the module the caller names", () => {
    RegistryBuilder.build({
      packageName: "Widget",
      augmentModule: "@scope/runtime",
      codesDir,
      distDir,
      localesDir,
    });

    expect(fs.readFileSync(path.join(distDir, "codes.ts"), "utf-8")).toContain(
      "declare module '@scope/runtime'",
    );
  });

  // @req FR:error-registry/build.missing
  it("builds an empty registry when the codes folder is missing", () => {
    const result = RegistryBuilder.build({
      packageName: "Widget",
      augmentModule: "@scope/runtime",
      codesDir: path.join(root, "absent"),
      distDir,
      localesDir,
    });

    expect(result).toEqual({ count: 0 });
  });

  // @req FR:error-registry/catalog.input
  it("carries each entry frontmatter and content sections into the catalog", () => {
    RegistryBuilder.build({
      packageName: "Widget",
      augmentModule: "@scope/runtime",
      codesDir,
      distDir,
      localesDir,
    });

    const [entry] = JSON.parse(
      fs.readFileSync(path.join(distDir, "codes.json"), "utf-8"),
    ).entries;
    expect(entry).toMatchObject({
      code: "WidgetBroke",
      message: "The widget broke.",
      severity: "minor",
      category: "Widgets",
      source: "feature:widgets",
      description: "The widget snapped in half.",
      mitigation: "1. Replace the widget.",
    });
  });

  /**
   * @req FR:error-registry/build.@script
   * @req FR:error-registry/build.invocation
   */
  it.each([["Core", CORE_ROOT]])(
    "%s runs RegistryBuilder from its build:codes script",
    (_name, pkgRoot) => {
      const pkg = JSON.parse(
        fs.readFileSync(path.join(pkgRoot, "package.json"), "utf-8"),
      );
      expect(pkg.scripts["build:codes"]).toContain("scripts/build-codes.ts");
      for (const script of ["prebuild", "pretypecheck", "pretest"]) {
        expect(pkg.scripts[script]).toBe("pnpm run build:codes");
      }
      expect(
        fs.readFileSync(
          path.join(pkgRoot, "scripts", "build-codes.ts"),
          "utf-8",
        ),
      ).toMatch(/\bRegistryBuilder\.build\(/);
    },
  );
});
