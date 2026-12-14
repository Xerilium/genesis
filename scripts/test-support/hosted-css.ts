/*
  Test support: builds the hosted CSS into a temp folder with the real build script.
*/
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { REPO } from "./docs-dom.ts";

export const REACT = join(REPO, "packages/react");
export const BUILD_CSS = join(REACT, "scripts/build-css.mjs");

export function version(): { major: string; minor: string; full: string } {
  const full = JSON.parse(readFileSync(join(REACT, "package.json"), "utf8"))
    .version as string;
  const [major, minor] = full.split(".");
  return { major, minor, full };
}

export function newSiteDir(): string {
  return mkdtempSync(join(tmpdir(), "genesis-css-"));
}

/** Runs the build script; returns its exit status and output. */
export function buildSite(
  dir: string,
  extra: string[] = [],
): { status: number; output: string } {
  try {
    const out = execFileSync(
      process.execPath,
      [BUILD_CSS, "--site", dir, ...extra],
      { cwd: REACT, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    return { status: 0, output: out };
  } catch (e) {
    const err = e as { status?: number; stdout?: string; stderr?: string };
    return {
      status: err.status ?? 1,
      output: `${err.stdout ?? ""}${err.stderr ?? ""}`,
    };
  }
}
