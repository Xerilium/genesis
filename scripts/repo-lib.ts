// Shared helpers for the repository guard tests.
import { execFile, execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { parse } from "yaml";
import { loadWorkflows, type Workflow } from "./workflow-guard.ts";

export const root = new URL("..", import.meta.url).pathname;
export const reactDir = `${root}packages/react`;

export const readText = (path: string): string =>
  readFileSync(join(root, path), "utf8");
export const readJson = (path: string): any => JSON.parse(readText(path));

export const workflows: Record<string, Workflow> = Object.fromEntries(
  loadWorkflows(`${root}.github/workflows`).map((w) => [
    w.file.replace(/\.yml$/, ""),
    w,
  ]),
);

export const trackedFiles = (): string[] =>
  execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" })
    .split("\0")
    .filter(Boolean);

export const workspacePackages = (): { path: string; json: any }[] => {
  const globs: string[] = parse(readText("pnpm-workspace.yaml")).packages;
  return globs.flatMap((glob) => {
    const base = glob.replace(/\/\*$/, "");
    return readdirSync(join(root, base)).flatMap((dir) => {
      const path = `${base}/${dir}/package.json`;
      try {
        return [{ path, json: readJson(path) }];
      } catch {
        return [];
      }
    });
  });
};

export const stepsOf = (wf: Workflow, job: string): any[] =>
  wf.doc.jobs[job].steps;

export const runsOf = (wf: Workflow, job: string): string[] =>
  stepsOf(wf, job).flatMap((s) => (s.run ? [String(s.run).trim()] : []));

/** Finds the step whose name or run command matches. */
export const findStep = (wf: Workflow, job: string, match: RegExp): any => {
  const step = stepsOf(wf, job).find((s) =>
    match.test(`${s.name ?? ""}\n${s.run ?? ""}\n${s.uses ?? ""}`),
  );
  if (!step) throw new Error(`no step matches ${match}`);
  return step;
};

/** Hashes every file under a directory, keyed by relative path. */
export function hashTree(
  dir: string,
  skip: (rel: string) => boolean = () => false,
): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (d: string) => {
    for (const name of readdirSync(d).sort()) {
      const full = join(d, name);
      if (statSync(full).isDirectory()) walk(full);
      else if (!skip(relative(dir, full))) {
        out[relative(dir, full)] = createHash("sha256")
          .update(readFileSync(full))
          .digest("hex");
      }
    }
  };
  walk(dir);
  return out;
}

export const SEMVER =
  /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-((?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*)(?:\.(?:0|[1-9]\d*|\d*[a-zA-Z-][0-9a-zA-Z-]*))*))?(?:\+([0-9a-zA-Z-]+(?:\.[0-9a-zA-Z-]+)*))?$/;

export type StepResult = { code: number; stdout: string; stderr: string };

/** Runs a workflow `run` script with bash, as the runner does, and reports the exit code. */
export const runScript = (
  script: string,
  options: { env?: Record<string, string>; cwd?: string } = {},
): Promise<StepResult> =>
  new Promise((resolve) => {
    execFile(
      "bash",
      ["-e", "-c", script],
      {
        cwd: options.cwd ?? root,
        env: { ...process.env, ...options.env },
        encoding: "utf8",
      },
      (error, stdout, stderr) =>
        resolve({
          code: error ? ((error as any).code as number) : 0,
          stdout,
          stderr,
        }),
    );
  });

/** Writes executable stub commands into a new directory and returns it for use on PATH. */
export const stubBin = (stubs: Record<string, string>): string => {
  const dir = mkdtempSync(join(tmpdir(), "genesis-bin-"));
  for (const [name, body] of Object.entries(stubs)) {
    writeFileSync(join(dir, name), `#!/bin/bash\n${body}\n`, { mode: 0o755 });
  }
  return dir;
};
