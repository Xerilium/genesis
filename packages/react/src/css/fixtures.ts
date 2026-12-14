import { execFileSync } from "node:child_process";
import {
  copyFileSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

export const packageRoot = process.cwd();

export function readPackageFile(path: string): string {
  return readFileSync(resolve(packageRoot, path), "utf8");
}

export function sourceFiles(): string[] {
  return readdirSync(resolve(packageRoot, "src/css"))
    .filter((f) => f.endsWith(".css"))
    .sort();
}

export function readCss(name: string): string {
  return readPackageFile(`src/css/${name}`);
}

/** All source CSS, in import order, with comments removed. */
export function allCss(): string {
  return sourceFiles()
    .map((f) => readCss(f).replace(/\/\*[\s\S]*?\*\//g, ""))
    .join("\n");
}

export interface BuiltCss {
  css: string;
  standalone: string;
  fonts: string[];
}

/** Runs the package CSS build in a scratch folder that links to the sources. */
export function buildCss(): BuiltCss {
  const dir = mkdtempSync(join(tmpdir(), "gen-css-"));
  for (const name of ["src", "node_modules", "scripts"]) {
    symlinkSync(resolve(packageRoot, name), join(dir, name));
  }
  copyFileSync(resolve(packageRoot, "package.json"), join(dir, "package.json"));
  for (const flag of [[], ["--standalone"]]) {
    execFileSync("node", ["scripts/build-css.mjs", ...flag], {
      cwd: dir,
      stdio: "pipe",
    });
  }
  return {
    css: readFileSync(join(dir, "dist/genesis.css"), "utf8"),
    standalone: readFileSync(join(dir, "dist/genesis.standalone.css"), "utf8"),
    fonts: readdirSync(join(dir, "dist/fonts")),
  };
}

/** Class names (without the dot) that appear in selectors. */
export function classesIn(css: string): Set<string> {
  const stripped = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const names = new Set<string>();
  for (const [, prelude] of stripped.matchAll(/([^{};]+)\{/g)) {
    if (prelude!.trim().startsWith("@")) continue;
    const selector = prelude!.replace(/\[[^\]]*\]/g, "");
    for (const m of selector.matchAll(/\.(-?[a-z][\w-]*)/g)) names.add(m[1]!);
  }
  return names;
}

/** Bodies of every at-rule block whose header matches, such as `@media (forced-colors: active)`. */
export function atRuleBodies(css: string, header: string): string[] {
  const bodies: string[] = [];
  let from = 0;
  for (;;) {
    const start = css.indexOf(header, from);
    if (start < 0) return bodies;
    const open = css.indexOf("{", start);
    let depth = 1;
    let i = open + 1;
    while (depth > 0 && i < css.length) {
      if (css[i] === "{") depth++;
      if (css[i] === "}") depth--;
      i++;
    }
    bodies.push(css.slice(open + 1, i - 1));
    from = i;
  }
}
