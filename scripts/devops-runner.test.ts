import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  FORK_GATE,
  POOL_LABELS,
  checkForkGate,
  checkRunner,
  parseWorkflow,
} from "./workflow-guard.ts";
import { stepsOf, trackedFiles, workflows } from "./repo-lib.ts";

const all = Object.entries(workflows);
const eventsOf = (doc: any): string[] =>
  typeof doc.on === "string" ? [doc.on] : Object.keys(doc.on);

describe("devops-runner", () => {
  // @req FR:devops-runner/pool.labels
  it("sets the pool labels on every job", () => {
    for (const [name, wf] of all) {
      for (const [id, job] of Object.entries<any>(wf.doc.jobs)) {
        assert.deepEqual(job["runs-on"], POOL_LABELS, `${name}:${id}`);
      }
    }
  });

  // @req FR:devops-runner/pool.boundary
  it("defines no runner infrastructure", () => {
    const infra =
      /(^|\/)(actions-runner|runner-(infra|image|setup)|runners?\/)/i;
    const files = trackedFiles().filter((f) => !f.startsWith(".xe/"));
    assert.deepEqual(
      files.filter((f) => infra.test(f)),
      [],
    );
    for (const [name, wf] of all) {
      assert.doesNotMatch(wf.text, /config\.sh|svc\.sh|actions-runner/, name);
    }
  });

  // @req FR:devops-runner/pool.prereqs
  it("installs the toolchain in each job before the first tool command", () => {
    for (const [name, wf] of all) {
      for (const id of Object.keys(wf.doc.jobs)) {
        const steps = stepsOf(wf, id);
        const first = steps.findIndex((s) =>
          /\b(pnpm|npx|node)\b/.test(s.run ?? ""),
        );
        const at = (action: string) =>
          steps.findIndex((s) => String(s.uses ?? "").startsWith(action));
        assert.ok(
          at("pnpm/action-setup@") >= 0 && at("pnpm/action-setup@") < first,
          `${name}:${id} pnpm`,
        );
        assert.ok(
          at("actions/setup-node@") >= 0 && at("actions/setup-node@") < first,
          `${name}:${id} node`,
        );
        assert.equal(steps[at("actions/setup-node@")].with["node-version"], 22);
      }
    }
  });

  // @req FR:devops-runner/pool.hosted
  it("lets a named exception job pin a hosted runner", () => {
    const hosted = parseWorkflow(
      "x.yml",
      "on: pull_request_target\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps: []\n",
    );
    assert.deepEqual(checkRunner(hosted, new Set(["x.yml:a"])), []);
    assert.equal(checkRunner(hosted, new Set()).length > 0, true);
  });

  // @req FR:devops-runner/trust.no-fork-code
  it("gates each pool job on pull_request with the same-repository check", () => {
    for (const [, wf] of all)
      assert.deepEqual(checkForkGate(wf, new Set()), []);
    const ci = workflows["ci"]!;
    assert.ok(eventsOf(ci.doc).includes("pull_request"));
    assert.ok(String(ci.doc.jobs.check.if).includes(FORK_GATE));
    const open = parseWorkflow(
      "x.yml",
      "on: pull_request\njobs:\n  a:\n    runs-on: [self-hosted, linux, x64, xe]\n    steps: []\n",
    );
    assert.equal(checkForkGate(open, new Set()).length, 1);
  });

  // @req FR:devops-runner/trust.no-fork-code.base-context
  it("pins every job on pull_request_target and workflow_run to a hosted runner", () => {
    for (const [name, wf] of all) {
      const untrusted = eventsOf(wf.doc).filter((e) =>
        ["pull_request_target", "workflow_run"].includes(e),
      );
      if (untrusted.length === 0) continue;
      for (const [id, job] of Object.entries<any>(wf.doc.jobs)) {
        assert.ok(
          !Array.isArray(job["runs-on"]),
          `${name}:${id} must pin a hosted runner`,
        );
      }
    }
    const bad = parseWorkflow(
      "x.yml",
      "on: workflow_run\njobs:\n  a:\n    runs-on: [self-hosted, linux, x64, xe]\n    steps: []\n",
    );
    assert.equal(checkRunner(bad, new Set()).length, 1);
  });

  // @req FR:devops-runner/trust.secrets
  it("exposes no repository secret to a job that runs fork code", () => {
    for (const [name, wf] of all) {
      if (!eventsOf(wf.doc).includes("pull_request")) continue;
      assert.doesNotMatch(wf.text, /secrets\.(?!GITHUB_)/, name);
    }
  });

  // @req FR:devops-runner/trust.permissions
  it("declares explicit least permissions in each workflow", () => {
    const levels = new Set(["read", "write", "none"]);
    for (const [name, wf] of all) {
      const perms = wf.doc.permissions;
      assert.equal(typeof perms, "object", `${name} permissions`);
      for (const [scope, level] of Object.entries<string>(perms)) {
        assert.ok(levels.has(level), `${name} ${scope}`);
      }
    }
    assert.deepEqual(workflows["ci"]!.doc.permissions, { contents: "read" });
  });
});
