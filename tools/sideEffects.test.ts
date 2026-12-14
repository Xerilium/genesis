/**
 * Regression guard for every workspace package's `sideEffects` declaration.
 *
 * The field is an ALLOWLIST: every module not named in it is declared
 * side-effect-free, so a bundler is free to drop a bare `import './x'` whose
 * bindings nobody reads. That is exactly what a side-effect module IS, which
 * makes the omission silent — the dev server never tree-shakes, every unit test
 * imports the module directly, and the loss only appears in a production build.
 *
 * So this scans every workspace package that declares the field (an array, or
 * `false` for a package with no side-effect module), discovered from its
 * `package.json`: any bare relative import of a local module must name that
 * module in the array. A package that declares `false` must have no such import.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const workspaceRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
);

// `import './x';` — no bindings, relative specifier.
const BARE_IMPORT = /^import\s+'(\.[^']*)';?\s*$/gm;

// A bare import of one of these is an asset (CSS, image, …), not a module.
const ASSET_SPECIFIER = /\.(css|scss|svg|png|jpe?g|gif|webp|json)$/i;

// Every `packages/*` directory with a `src` folder whose `package.json` declares `sideEffects`.
function packagesWithSideEffectsDeclaration(): string[] {
  const dirs: string[] = [];
  const groupDir = path.join(workspaceRoot, "packages");
  for (const name of fs.readdirSync(groupDir)) {
    const pkgJsonPath = path.join(groupDir, name, "package.json");
    if (
      !fs.existsSync(pkgJsonPath) ||
      !fs.existsSync(path.join(groupDir, name, "src"))
    )
      continue;
    const pkg = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8")) as {
      sideEffects?: unknown;
    };
    if (Array.isArray(pkg.sideEffects) || pkg.sideEffects === false) {
      dirs.push(path.join(groupDir, name));
    }
  }
  return dirs;
}

// Resolve an import specifier to the file on disk, applying TS's `.js` → `.ts` rewrite.
function resolveLocal(fromFile: string, specifier: string): string | undefined {
  const base = path
    .resolve(path.dirname(fromFile), specifier)
    .replace(/\.js$/, "");
  for (const candidate of [
    `${base}.ts`,
    `${base}.tsx`,
    path.join(base, "index.ts"),
    path.join(base, "index.tsx"),
  ]) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return undefined;
}

// Every `.ts`/`.tsx` file under `srcDir`, excluding tests and declaration files.
function collectSourceFiles(srcDir: string): string[] {
  return (fs.readdirSync(srcDir, { recursive: true }) as string[])
    .filter(
      (f) =>
        /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f) && !f.endsWith(".d.ts"),
    )
    .map((f) => path.join(srcDir, f));
}

const packageDirs = packagesWithSideEffectsDeclaration();

describe("workspace packages", () => {
  // @req FR:runtime-conventions/tooling.sideeffects
  it("declare sideEffects, so the guard below covers them", () => {
    expect(packageDirs.map((d) => path.basename(d))).toContain("core");
  });
});

describe.each(packageDirs)("%s package.json sideEffects", (appDir: string) => {
  // @req FR:runtime-conventions/tooling.sideeffects
  it("names every local module imported only for its side effect", () => {
    const declaration = (
      JSON.parse(
        fs.readFileSync(path.join(appDir, "package.json"), "utf8"),
      ) as {
        sideEffects?: string[] | false;
      }
    ).sideEffects;
    const declared = new Set<string>(
      declaration === false ? [] : (declaration ?? []),
    );

    const missing: string[] = [];
    // An unresolvable specifier is a broken import, not a satisfied one — fail
    // loudly rather than silently treating "couldn't resolve it" as "fine".
    const unresolved: string[] = [];
    for (const file of collectSourceFiles(path.join(appDir, "src"))) {
      const source = fs.readFileSync(file, "utf8");
      for (const [, specifier] of source.matchAll(BARE_IMPORT)) {
        if (!specifier || ASSET_SPECIFIER.test(specifier)) continue;
        const target = resolveLocal(file, specifier);
        const relFile = path.relative(appDir, file);
        if (!target) {
          unresolved.push(`${specifier} (imported by ${relFile})`);
          continue;
        }
        const declaredPath = `./${path.relative(appDir, target).split(path.sep).join("/")}`;
        if (!declared.has(declaredPath)) {
          missing.push(`${declaredPath} (imported by ${relFile})`);
        }
      }
    }

    expect(unresolved).toEqual([]);
    expect(missing).toEqual([]);
  });
});
