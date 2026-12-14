import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  checkArtifacts,
  checkForkGate,
  checkPinComments,
  checkPins,
  checkRunner,
  checkWorkflows,
  loadWorkflows,
  parseWorkflow,
} from "./workflow-guard.ts";

const root = new URL("..", import.meta.url).pathname;
const real = loadWorkflows(`${root}.github/workflows`);
const SHA = "a".repeat(40);
const POOL = "[self-hosted, linux, x64, xe]";
const wf = (yaml: string) => parseWorkflow("fixture.yml", yaml);
const none: ReadonlySet<string> = new Set();

describe("devops-workflows guard", () => {
  // @req FR:devops-workflows/runner.@test, FR:devops-workflows/pin.@test, FR:devops-workflows/artifacts.@test
  it("passes on every workflow in the repository", () => {
    assert.ok(real.length >= 3);
    assert.deepEqual(checkWorkflows(real), []);
  });

  // @req FR:devops-workflows/runner.labels
  it("fails when a job has other runs-on labels", () => {
    const bad = wf(
      `on: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps: []\n`,
    );
    assert.equal(checkRunner(bad, none).length, 1);
    const wrong = wf(
      `on: push\njobs:\n  a:\n    runs-on: [self-hosted, linux]\n    steps: []\n`,
    );
    assert.equal(checkRunner(wrong, none).length, 1);
    const good = wf(
      `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps: []\n`,
    );
    assert.deepEqual(checkRunner(good, none), []);
  });

  // @req FR:devops-workflows/runner.exceptions
  it("permits a named job to pin a hosted runner", () => {
    const hosted = wf(
      `on: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps: []\n`,
    );
    assert.deepEqual(checkRunner(hosted, new Set(["fixture.yml:a"])), []);
  });

  // @req FR:devops-workflows/runner.exceptions.fail
  it("fails when a job outside the set pins a hosted runner", () => {
    const hosted = wf(
      `on: push\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps: []\n  b:\n    runs-on: ubuntu-latest\n    steps: []\n`,
    );
    const found = checkRunner(hosted, new Set(["fixture.yml:a"]));
    assert.equal(found.length, 1);
    assert.match(found[0]!, /fixture\.yml:b/);
  });

  // @req FR:devops-workflows/runner.exceptions.untrusted
  it("requires jobs on pull_request_target and workflow_run to be exceptions", () => {
    for (const event of ["pull_request_target", "workflow_run"]) {
      const bad = wf(
        `on:\n  ${event}:\n    types: [completed]\njobs:\n  a:\n    runs-on: ${POOL}\n    steps: []\n`,
      );
      assert.equal(checkRunner(bad, none).length, 1, event);
      const hosted = wf(
        `on:\n  ${event}:\n    types: [completed]\njobs:\n  a:\n    runs-on: ubuntu-latest\n    steps: []\n`,
      );
      assert.deepEqual(
        checkRunner(hosted, new Set(["fixture.yml:a"])),
        [],
        event,
      );
    }
  });

  // @req FR:devops-workflows/runner.fork-gate
  it("fails when a pool job on pull_request lacks the same-repository gate", () => {
    const open = wf(
      `on: pull_request\njobs:\n  a:\n    runs-on: ${POOL}\n    steps: []\n`,
    );
    assert.equal(checkForkGate(open, none).length, 1);
    const gated = wf(
      `on: pull_request\njobs:\n  a:\n    if: github.event.pull_request.head.repo.full_name == github.repository\n    runs-on: ${POOL}\n    steps: []\n`,
    );
    assert.deepEqual(checkForkGate(gated, none), []);
    const push = wf(
      `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps: []\n`,
    );
    assert.deepEqual(checkForkGate(push, none), []);
  });

  // @req FR:devops-workflows/pin.sha
  it("fails when a uses reference is not a full commit SHA", () => {
    for (const ref of [
      "actions/checkout@v4",
      "actions/checkout@main",
      `actions/checkout@${"a".repeat(39)}`,
      "actions/checkout",
    ]) {
      const bad = wf(
        `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps:\n      - uses: ${ref}\n`,
      );
      assert.equal(checkPins(bad).length, 1, ref);
    }
    const good = wf(
      `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps:\n      - uses: actions/checkout@${SHA} # v4\n`,
    );
    assert.deepEqual(checkPins(good), []);
  });

  // @req FR:devops-workflows/pin.sha.local
  it("allows a local action reference", () => {
    const local = wf(
      `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps:\n      - uses: ./.github/actions/setup\n`,
    );
    assert.deepEqual(checkPins(local), []);
  });

  // @req FR:devops-workflows/pin.comment
  it("fails when a pinned reference lacks a version comment", () => {
    const bare = wf(
      `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps:\n      - uses: actions/checkout@${SHA}\n`,
    );
    assert.equal(checkPinComments(bare).length, 1);
    const commented = wf(
      `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps:\n      - uses: actions/checkout@${SHA} # v4\n`,
    );
    assert.deepEqual(checkPinComments(commented), []);
  });

  // @req FR:devops-workflows/artifacts.failure-only
  it("fails when an upload-artifact step lacks if: failure()", () => {
    const step = (cond: string) =>
      wf(
        `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps:\n      - ${cond}uses: actions/upload-artifact@${SHA} # v4\n        with:\n          retention-days: 1\n`,
      );
    assert.equal(checkArtifacts(step("")).length, 1);
    assert.deepEqual(checkArtifacts(step("if: failure()\n        ")), []);
  });

  // @req FR:devops-workflows/artifacts.retention
  it("fails when an upload-artifact step does not set retention-days: 1", () => {
    const step = (days: string) =>
      wf(
        `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps:\n      - if: failure()\n        uses: actions/upload-artifact@${SHA} # v4\n        with:\n${days}`,
      );
    assert.equal(checkArtifacts(step("          name: x\n")).length, 1);
    assert.equal(
      checkArtifacts(step("          retention-days: 7\n")).length,
      1,
    );
    assert.deepEqual(checkArtifacts(step("          retention-days: 1\n")), []);
  });

  // @req FR:devops-workflows/artifacts.pages
  it("exempts the upload-pages-artifact step", () => {
    const pages = wf(
      `on: push\njobs:\n  a:\n    runs-on: ${POOL}\n    steps:\n      - uses: actions/upload-pages-artifact@${SHA} # v3\n        with:\n          path: docs\n`,
    );
    assert.deepEqual(checkArtifacts(pages), []);
  });
});
