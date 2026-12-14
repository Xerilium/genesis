// Guard rules for the workflow files in .github/workflows. The guard test runs them.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";

export const POOL_LABELS = ["self-hosted", "linux", "x64", "xe"];
export const FORK_GATE =
  "github.event.pull_request.head.repo.full_name == github.repository";
export const UNTRUSTED_EVENTS = ["pull_request_target", "workflow_run"];

// Jobs that may pin a GitHub-hosted runner, as `{file}:{job}`.
// @req FR:devops-workflows/runner.exceptions
export const HOSTED_EXCEPTIONS: ReadonlySet<string> = new Set<string>();

export type Workflow = { file: string; text: string; doc: any };
type Step = Record<string, any>;

export const parseWorkflow = (file: string, text: string): Workflow => ({
  file,
  text,
  doc: parse(text),
});

export function loadWorkflows(dir: string): Workflow[] {
  return readdirSync(dir)
    .filter((f) => f.endsWith(".yml"))
    .sort()
    .map((f) => parseWorkflow(f, readFileSync(join(dir, f), "utf8")));
}

const jobsOf = (wf: Workflow): [string, any][] =>
  Object.entries(wf.doc.jobs ?? {});

const stepsOf = (job: any): Step[] => job.steps ?? [];

const eventsOf = (wf: Workflow): string[] => {
  const on = wf.doc.on;
  if (typeof on === "string") return [on];
  if (Array.isArray(on)) return on;
  return Object.keys(on ?? {});
};

const isPool = (runsOn: unknown): boolean =>
  Array.isArray(runsOn) &&
  runsOn.length === POOL_LABELS.length &&
  POOL_LABELS.every((l, i) => runsOn[i] === l);

/**
 * Checks the runner label of every job against the exception set.
 * @req FR:devops-workflows/runner.labels
 * @req FR:devops-workflows/runner.exceptions.fail
 * @req FR:devops-workflows/runner.exceptions.untrusted
 * @req FR:devops-runner/trust.no-fork-code.base-context
 * @req FR:devops-runner/pool.hosted
 */
export function checkRunner(
  wf: Workflow,
  exceptions: ReadonlySet<string> = HOSTED_EXCEPTIONS,
): string[] {
  const untrusted = eventsOf(wf).some((e) => UNTRUSTED_EVENTS.includes(e));
  const found: string[] = [];
  for (const [id, job] of jobsOf(wf)) {
    const key = `${wf.file}:${id}`;
    const allowed = exceptions.has(key);
    if (untrusted && !allowed) {
      found.push(
        `${key} is reachable on an untrusted event and is not in the exception set`,
      );
    } else if (!isPool(job["runs-on"]) && !allowed) {
      found.push(`${key} has runs-on ${JSON.stringify(job["runs-on"])}`);
    }
  }
  return found;
}

/**
 * Checks that each pool job a pull_request event starts has the same-repository gate.
 * @req FR:devops-workflows/runner.fork-gate
 * @req FR:devops-runner/trust.no-fork-code
 */
export function checkForkGate(
  wf: Workflow,
  exceptions: ReadonlySet<string> = HOSTED_EXCEPTIONS,
): string[] {
  if (!eventsOf(wf).includes("pull_request")) return [];
  return jobsOf(wf)
    .filter(
      ([id, job]) =>
        isPool(job["runs-on"]) && !exceptions.has(`${wf.file}:${id}`),
    )
    .filter(([, job]) => !String(job.if ?? "").includes(FORK_GATE))
    .map(
      ([id]) =>
        `${wf.file}:${id} runs on the pool for pull_request without the fork gate`,
    );
}

const usesOf = (wf: Workflow): string[] =>
  jobsOf(wf).flatMap(([, job]) => [
    ...(job.uses ? [job.uses as string] : []),
    ...stepsOf(job).flatMap((s) => (s.uses ? [s.uses as string] : [])),
  ]);

/**
 * Checks that every `uses` reference is a full commit SHA or a local action.
 * @req FR:devops-workflows/pin.sha
 * @req FR:devops-workflows/pin.sha.local
 */
export function checkPins(wf: Workflow): string[] {
  return usesOf(wf)
    .filter((u) => !u.startsWith("./"))
    .filter((u) => !/^[^@\s]+@[0-9a-f]{40}$/.test(u))
    .map((u) => `${wf.file} uses ${u}`);
}

/**
 * Checks that every pinned reference has a trailing version comment.
 * @req FR:devops-workflows/pin.comment
 */
export function checkPinComments(wf: Workflow): string[] {
  return wf.text
    .split("\n")
    .filter((l) => /^\s*(- )?uses:\s*[^.\s]\S*@[0-9a-f]{40}/.test(l))
    .filter((l) => !/@[0-9a-f]{40}\s+#\s*\S+/.test(l))
    .map((l) => `${wf.file} has no version comment: ${l.trim()}`);
}

/**
 * Checks that every upload-artifact step runs only on failure and keeps one day.
 * The upload-pages-artifact step is a different action and is exempt.
 * @req FR:devops-workflows/artifacts.failure-only
 * @req FR:devops-workflows/artifacts.retention
 * @req FR:devops-workflows/artifacts.pages
 */
export function checkArtifacts(wf: Workflow): string[] {
  const found: string[] = [];
  for (const [id, job] of jobsOf(wf)) {
    for (const step of stepsOf(job)) {
      if (!String(step.uses ?? "").startsWith("actions/upload-artifact@"))
        continue;
      const where = `${wf.file}:${id} upload-artifact`;
      if (!String(step.if ?? "").includes("failure()")) {
        found.push(`${where} lacks if: failure()`);
      }
      if (step.with?.["retention-days"] !== 1) {
        found.push(`${where} lacks retention-days: 1`);
      }
    }
  }
  return found;
}

/**
 * Runs every guard rule over the workflows.
 * @req FR:devops-workflows/runner.@test
 * @req FR:devops-workflows/pin.@test
 * @req FR:devops-workflows/artifacts.@test
 */
export function checkWorkflows(
  workflows: Workflow[],
  exceptions: ReadonlySet<string> = HOSTED_EXCEPTIONS,
): string[] {
  return workflows.flatMap((wf) => [
    ...checkRunner(wf, exceptions),
    ...checkForkGate(wf, exceptions),
    ...checkPins(wf),
    ...checkPinComments(wf),
    ...checkArtifacts(wf),
  ]);
}
