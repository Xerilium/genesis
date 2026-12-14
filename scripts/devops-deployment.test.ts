import assert from "node:assert/strict";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { createServer, type Server } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { execFileSync } from "node:child_process";
import { checkPins } from "./workflow-guard.ts";
import {
  findStep,
  hashTree,
  reactDir,
  readJson,
  root,
  runScript,
  stepsOf,
  stubBin,
  workflows,
} from "./repo-lib.ts";

const pages = workflows["pages"]!;
const steps = stepsOf(pages, "deploy");
const indexOf = (match: (s: any) => boolean) => steps.findIndex(match);
const usesIndex = (action: string) =>
  indexOf((s) => String(s.uses ?? "").startsWith(action));
const verify = findStep(pages, "deploy", /Verify the deployed/);

type Route = { status: number; type: string };
// Serves fixed routes; a route may fail a number of times before it answers.
async function serve(routes: Record<string, Route>, failFirst = 0) {
  const hits: Record<string, number> = {};
  const server: Server = createServer((req, res) => {
    const path = req.url ?? "/";
    hits[path] = (hits[path] ?? 0) + 1;
    const route = routes[path] ?? { status: 404, type: "text/plain" };
    const failing = hits[path]! <= failFirst;
    res.writeHead(failing ? 503 : route.status, { "content-type": route.type });
    res.end("x");
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const { port } = server.address() as { port: number };
  return {
    site: `http://127.0.0.1:${port}/`,
    hits,
    close: () => server.close(),
  };
}

// Runs the verify step against a local server with a short retry delay.
async function runVerify(routes: Record<string, Route>, failFirst = 0) {
  const srv = await serve(routes, failFirst);
  const summary = join(
    mkdtempSync(join(tmpdir(), "genesis-sum-")),
    "summary.md",
  );
  writeFileSync(summary, "");
  const script = String(verify.run).replace("sleep 5", "sleep 0");
  const result = await runScript(script, {
    env: { SITE: srv.site, GITHUB_STEP_SUMMARY: summary },
  });
  srv.close();
  return {
    ...result,
    summary: readFileSync(summary, "utf8"),
    site: srv.site,
    hits: srv.hits,
  };
}
const ok: Route = { status: 200, type: "text/html" };
const css: Route = { status: 200, type: "text/css; charset=utf-8" };

describe("devops-deployment pages", () => {
  // @req FR:devops-deployment/pages.@gh-action
  it("defines the pages workflow file", () => {
    assert.ok(existsSync(`${root}.github/workflows/pages.yml`));
  });

  // @req FR:devops-deployment/pages.input
  it("reads the site URL from the deploy step output and the hosted CSS path", () => {
    assert.equal(verify.env.SITE, "${{ steps.deployment.outputs.page_url }}");
    assert.match(verify.run, /\$\{SITE%\/\}\/css\/latest\/genesis\.css/);
  });

  // @req FR:devops-deployment/pages.triggers
  it("runs on each push to main that changes docs or the workflow", () => {
    assert.deepEqual(pages.doc.on.push.branches, ["main"]);
    assert.deepEqual(pages.doc.on.push.paths, [
      "docs/**",
      ".github/workflows/pages.yml",
    ]);
  });

  // @req FR:devops-deployment/pages.triggers.manual
  it("runs on manual dispatch", () => {
    assert.ok("workflow_dispatch" in pages.doc.on);
  });

  // @req FR:devops-deployment/pages.triggers.previews
  it("does not deploy previews for pull requests", () => {
    for (const event of ["pull_request", "pull_request_target"]) {
      assert.equal(event in pages.doc.on, false, event);
    }
  });

  // @req FR:devops-deployment/pages.runner
  it("runs on the pool", () => {
    assert.deepEqual(pages.doc.jobs.deploy["runs-on"], [
      "self-hosted",
      "linux",
      "x64",
      "xe",
    ]);
  });

  // @req FR:devops-deployment/pages.gate
  it("deploys only a commit whose CI check passed", async () => {
    const gate = findStep(pages, "deploy", /Require a passing CI check/);
    assert.ok(steps.indexOf(gate) < usesIndex("actions/deploy-pages@"));
    const run = (state: string) =>
      runScript(String(gate.run).replace(/sleep 15/, "sleep 0"), {
        env: {
          PATH: `${stubBinFor(state)}:${process.env.PATH}`,
          GITHUB_REPOSITORY: "o/r",
          GITHUB_SHA: "abc",
        },
      });
    assert.equal((await run("completed:success")).code, 0);
    assert.equal((await run("completed:failure")).code, 1);
  });

  // @req FR:devops-deployment/pages.build
  it("runs pnpm docs:build before it uploads the site", () => {
    const build = indexOf((s) => s.run === "pnpm docs:build");
    assert.ok(build >= 0);
    assert.ok(build < usesIndex("actions/upload-pages-artifact@"));
  });

  // @req FR:devops-deployment/pages.build.css
  it("builds the hosted CSS only when its version folder is missing", () => {
    const scripts = readJson("package.json").scripts;
    assert.match(scripts["docs:build"], /^pnpm docs:css && /);
    assert.match(
      scripts["docs:css"],
      /build:css:site docs\/css --skip-existing$/,
    );
    const dir = mkdtempSync(join(tmpdir(), "genesis-css-"));
    const [major, minor] = readJson(
      "packages/react/package.json",
    ).version.split(".");
    mkdirSync(join(dir, `${major}.${minor}`));
    writeFileSync(join(dir, `${major}.${minor}`, "marker.txt"), "kept");
    const before = hashTree(dir);
    execFileSync(
      "node",
      ["scripts/build-css.mjs", "--site", dir, "--skip-existing"],
      {
        cwd: reactDir,
      },
    );
    assert.deepEqual(hashTree(dir), before);
  });

  // @req FR:devops-deployment/pages.build.fail
  it("stops and deploys nothing when the build fails", () => {
    for (const step of steps) {
      assert.notEqual(step["continue-on-error"], true);
      assert.ok(step.if === undefined || !/always\(\)/.test(step.if));
    }
    assert.ok(
      indexOf((s) => s.run === "pnpm docs:build") <
        usesIndex("actions/deploy-pages@"),
    );
  });

  // @req FR:devops-deployment/pages.artifact
  it("uploads the docs folder as the site artifact", () => {
    assert.equal(
      steps[usesIndex("actions/upload-pages-artifact@")].with.path,
      "docs",
    );
  });

  // @req FR:devops-deployment/pages.deploy
  it("deploys the artifact with deploy-pages to the github-pages environment", () => {
    assert.ok(
      usesIndex("actions/deploy-pages@") >
        usesIndex("actions/upload-pages-artifact@"),
    );
    assert.equal(pages.doc.jobs.deploy.environment.name, "github-pages");
  });

  // @req FR:devops-deployment/pages.permissions
  it("requests only the contents, Pages, and OIDC permissions", () => {
    assert.deepEqual(pages.doc.permissions, {
      contents: "read",
      pages: "write",
      "id-token": "write",
    });
  });

  // @req FR:devops-deployment/pages.pin
  it("pins every third-party action to a full commit SHA", () => {
    assert.deepEqual(checkPins(pages), []);
  });

  // @req FR:devops-deployment/pages.concurrency
  it("joins one concurrency group named pages", () => {
    assert.equal(pages.doc.concurrency.group, "pages");
  });

  // @req FR:devops-deployment/pages.concurrency.latest
  it("cancels a queued or running deploy when a newer commit starts one", () => {
    assert.equal(pages.doc.concurrency["cancel-in-progress"], true);
  });

  // @req FR:devops-deployment/pages.verify
  it("verifies the deployed site after the deploy step", () => {
    assert.ok(steps.indexOf(verify) > usesIndex("actions/deploy-pages@"));
    assert.equal(verify["continue-on-error"], undefined);
  });

  // @req FR:devops-deployment/pages.verify.site
  it("fails the run unless the site URL answers HTTP 200", async () => {
    const good = await runVerify({ "/": ok, "/css/latest/genesis.css": css });
    assert.equal(good.code, 0);
    const bad = await runVerify({ "/css/latest/genesis.css": css });
    assert.equal(bad.code, 1);
    assert.match(bad.summary, new RegExp(`Failed: ${bad.site}$`, "m"));
  });

  // @req FR:devops-deployment/pages.verify.css
  it("fails the run unless the hosted CSS answers HTTP 200 with a CSS content type", async () => {
    const wrongType = await runVerify({
      "/": ok,
      "/css/latest/genesis.css": ok,
    });
    assert.equal(wrongType.code, 1);
    const missing = await runVerify({ "/": ok });
    assert.equal(missing.code, 1);
    assert.match(missing.summary, /Failed: .*\/css\/latest\/genesis\.css/);
  });

  // @req FR:devops-deployment/pages.verify.retry
  it("retries each check for up to 2 minutes before it fails", async () => {
    const attempts = Number(/seq 1 (\d+)/.exec(verify.run)![1]);
    const delay = Number(/sleep (\d+)/.exec(verify.run)![1]);
    assert.ok(attempts * delay >= 120);
    const slow = await runVerify(
      { "/": ok, "/css/latest/genesis.css": css },
      3,
    );
    assert.equal(slow.code, 0);
    assert.equal(slow.hits["/"], 4);
  });

  // @req FR:devops-deployment/pages.output
  it("writes the deployed URL and each failed URL to the run summary", async () => {
    const pass = await runVerify({ "/": ok, "/css/latest/genesis.css": css });
    assert.match(pass.summary, new RegExp(`Deployed: ${pass.site}`));
    const fail = await runVerify({ "/": ok });
    assert.doesNotMatch(fail.summary, /Deployed:/);
    assert.match(fail.summary, /Failed: /);
  });
});

describe("devops-deployment constraints", () => {
  it("deploys through GitHub Pages only", () => {
    const text = pages.text;
    assert.doesNotMatch(
      text,
      /\b(scp|rsync|ssh|aws s3|az storage|wrangler|netlify|vercel)\b/,
    );
    assert.equal(pages.doc.jobs.deploy.environment.name, "github-pages");
  });
});

// Stubs `gh` to print the given check state.
function stubBinFor(state: string): string {
  return stubBin({ gh: `echo '${state}'` });
}
