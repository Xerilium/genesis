import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, readdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { before, describe, it } from "node:test";
import { evaluateRuleset } from "./check-platform.mjs";
import { checkPins } from "./workflow-guard.ts";
import {
  SEMVER,
  hashTree,
  readJson,
  readText,
  reactDir,
  root,
  runsOf,
  stepsOf,
  trackedFiles,
  workflows,
  workspacePackages,
} from "./repo-lib.ts";

const ci = workflows["ci"]!;
const rootScripts: Record<string, string> = readJson("package.json").scripts;
const react = readJson("packages/react/package.json");
const banner = `/*! ${react.name} v${react.version} */`;
const run = (cmd: string, args: string[], cwd = root) =>
  execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: "pipe" });
const siteBuild = (dir: string, ...flags: string[]) =>
  run("node", ["scripts/build-css.mjs", "--site", dir, ...flags], reactDir);
const cssFiles = (dir: string) =>
  Object.fromEntries(
    Object.entries(hashTree(dir)).filter(([f]) => !f.endsWith(".map")),
  );
const tmp = () => mkdtempSync(join(tmpdir(), "genesis-build-"));

describe("devops-build ci", () => {
  // @req FR:devops-build/ci.@gh-action
  it("defines the CI workflow file", () => {
    assert.ok(existsSync(`${root}.github/workflows/ci.yml`));
    assert.equal(ci.doc.name, "CI");
  });

  // @req FR:devops-build/ci.triggers
  it("runs on each pull request and each push to main", () => {
    assert.ok("pull_request" in ci.doc.on);
    assert.deepEqual(ci.doc.on.push.branches, ["main"]);
  });

  // @req FR:devops-build/ci.runner
  it("runs every job on the pool", () => {
    for (const job of Object.values<any>(ci.doc.jobs)) {
      assert.deepEqual(job["runs-on"], ["self-hosted", "linux", "x64", "xe"]);
    }
  });

  // @req FR:devops-build/ci.install
  it("installs from the lockfile before any gate", () => {
    const runs = runsOf(ci, "check");
    assert.equal(runs[0], "pnpm install --frozen-lockfile");
    assert.ok(existsSync(`${root}pnpm-lock.yaml`));
  });

  // @req FR:devops-build/ci.gates
  it("runs every gate as its own step", () => {
    assert.deepEqual(runsOf(ci, "check").slice(1), [
      "pnpm lint",
      "pnpm format:check",
      "pnpm typecheck",
      "pnpm build",
      "pnpm test",
      "npx catalyst check",
    ]);
  });

  // @req FR:devops-build/ci.gates.lint
  it("lints all Markdown", () => {
    assert.match(rootScripts["lint"]!, /pnpm lint:md/);
    assert.match(rootScripts["lint:md"]!, /markdownlint-cli2 "\*\*\/\*\.md"/);
  });

  // @req FR:devops-build/ci.gates.format
  it("checks formatting without writing", () => {
    assert.equal(rootScripts["format:check"], "prettier --check .");
  });

  // @req FR:devops-build/ci.gates.typecheck
  it("type-checks every package that has a typecheck script", () => {
    assert.equal(rootScripts["typecheck"], "pnpm -r --if-present typecheck");
  });

  // @req FR:devops-build/ci.gates.build
  it("builds every package that has a build script", () => {
    assert.equal(rootScripts["build"], "pnpm -r --if-present build");
  });

  // @req FR:devops-build/ci.gates.test
  it("tests every package that has a test script", () => {
    assert.match(rootScripts["test"]!, /^pnpm -r --if-present test( && |$)/);
  });

  // @req FR:devops-build/ci.gates.spec
  it("runs the spec check and fails on a finding", () => {
    const step = stepsOf(ci, "check").find(
      (s) => s.run === "npx catalyst check",
    );
    assert.ok(step);
    assert.equal(step["continue-on-error"], undefined);
  });

  // @req FR:devops-build/ci.gates.skip
  it("skips a package gate when the package has no script", () => {
    for (const gate of ["typecheck", "build", "test"]) {
      assert.match(rootScripts[gate]!, /pnpm -r --if-present /, gate);
    }
  });

  // @req FR:devops-build/ci.timeout
  it("bounds every job to 15 minutes or less", () => {
    for (const job of Object.values<any>(ci.doc.jobs)) {
      assert.ok(job["timeout-minutes"] <= 15);
    }
  });

  // @req FR:devops-build/ci.permissions
  it("requests read-only repository permission", () => {
    assert.deepEqual(ci.doc.permissions, { contents: "read" });
    for (const job of Object.values<any>(ci.doc.jobs)) {
      assert.equal(job.permissions, undefined);
    }
  });

  // @req FR:devops-build/ci.pin
  it("pins every third-party action to a full commit SHA", () => {
    assert.deepEqual(checkPins(ci), []);
    assert.equal(
      checkPins({
        ...ci,
        doc: { jobs: { a: { steps: [{ uses: "a/b@v1" }] } } },
      }).length,
      1,
    );
  });

  // @req FR:devops-build/ci.check
  it("reports one aggregate check named check", () => {
    assert.deepEqual(Object.keys(ci.doc.jobs), ["check"]);
  });

  // @req FR:devops-build/ci.check.fail
  it("fails the aggregate check when a gate fails", () => {
    for (const step of stepsOf(ci, "check")) {
      assert.notEqual(step["continue-on-error"], true);
      assert.equal(step.if, undefined);
    }
  });

  // @req FR:devops-platform/protect.ruleset.checks
  it("keeps the check job as the only required status check", () => {
    const ruleset = (checks: string[]) => ({
      target: "branch",
      enforcement: "active",
      conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
      rules: [
        {
          type: "required_status_checks",
          parameters: {
            required_status_checks: checks.map((context) => ({ context })),
          },
        },
      ],
    });
    const only = (checks: string[]) =>
      evaluateRuleset([ruleset(checks)]).find((r) => r.rule === "only-check")!
        .pass;
    assert.equal(only(["check"]), true);
    assert.equal(only(["check", "lint"]), false);
    assert.equal(only([]), false);
  });

  // @req FR:devops-build/ci.output
  it("names each gate step so the first failure is identifiable", () => {
    const names = stepsOf(ci, "check").map((s) => s.name ?? s.run ?? s.uses);
    assert.equal(new Set(names).size, names.length);
  });
});

describe("devops-build build", () => {
  // @req FR:devops-build/build.@script
  it("builds recursively from the repository root", () => {
    assert.match(rootScripts["build"]!, /^pnpm -r( --if-present)? build$/);
  });

  // @req FR:devops-build/build.input
  it("reads package sources and the lockfile", () => {
    assert.ok(existsSync(`${reactDir}/src/css/index.css`));
    assert.ok(trackedFiles().includes("pnpm-lock.yaml"));
  });

  // @req FR:devops-build/build.order
  it("builds dependencies first by keeping the topological order", () => {
    assert.doesNotMatch(
      rootScripts["build"]!,
      /--no-sort|--parallel|--workspace-concurrency|--stream/,
    );
  });

  // @req FR:devops-build/build.deterministic
  it("builds the same CSS and JS output twice", () => {
    const [a, b] = [tmp(), tmp()];
    siteBuild(a);
    siteBuild(b);
    assert.deepEqual(cssFiles(a), cssFiles(b));
    const js = [tmp(), tmp()];
    for (const out of js) {
      run(
        `${reactDir}/node_modules/.bin/tsup`,
        ["--out-dir", out, "--no-dts"],
        reactDir,
      );
    }
    const [x, y] = js.map((d) => hashTree(d, (f) => f.endsWith(".map")));
    assert.ok(Object.keys(x!).length > 0);
    assert.deepEqual(x, y);
  });

  // @req FR:devops-build/build.fail
  it("exits non-zero when a package build fails", () => {
    assert.doesNotMatch(
      rootScripts["build"]!,
      /--no-bail|--no-sort|continue-on-error/,
    );
    const step = stepsOf(ci, "check").find((s) => s.run === "pnpm build");
    assert.equal(step["continue-on-error"], undefined);
  });

  // @req FR:devops-build/build.ignore
  it("excludes dist folders from git", () => {
    run("git", ["check-ignore", "-q", "packages/react/dist/index.js"]);
    assert.match(readText(".gitignore"), /^dist\/$/m);
  });

  // @req FR:devops-build/build.output
  it("writes package output to the dist folder", () => {
    assert.match(react.exports["."].import, /^\.\/dist\//);
    assert.equal(react.exports["./css"], "./dist/genesis.css");
    assert.ok(react.files.includes("dist"));
    const script = readText("packages/react/scripts/build-css.mjs");
    assert.match(script, /outfile: "dist\/genesis\.css"/);
    assert.match(script, /outfile: "dist\/genesis\.standalone\.css"/);
  });
});

describe("devops-build docs", () => {
  const docs = `${root}docs`;
  let first: Record<string, string>;
  let second: Record<string, string>;
  before(() => {
    run("pnpm", ["docs:build"]);
    first = hashTree(docs);
    run("pnpm", ["docs:build"]);
    second = hashTree(docs);
  });

  // @req FR:devops-build/docs.@script
  it("builds through pnpm docs:build", () => {
    assert.match(rootScripts["docs:build"]!, /build-docs\.ts$/);
  });

  // @req FR:devops-build/docs.input
  it("reads page definitions and design-language sections", () => {
    assert.ok(existsSync(`${root}scripts/docs/lib.ts`));
    const sections = readdirSync(`${root}.xe/features/design-system`).filter(
      (f) => /^direction.*\.md$/.test(f),
    );
    assert.ok(sections.length > 0);
  });

  // @req FR:devops-build/docs.generate
  it("generates every page and the search index", () => {
    const index = JSON.parse(
      readFileSync(`${docs}/assets/search.json`, "utf8"),
    );
    assert.ok(index.length > 0);
    assert.ok(existsSync(`${docs}/index.html`));
    for (const entry of index) {
      assert.ok(existsSync(join(docs, entry.u, "index.html")), entry.u);
    }
  });

  // @req FR:devops-build/docs.nojekyll
  it("writes a .nojekyll file", () => {
    assert.ok(existsSync(`${docs}/.nojekyll`));
  });

  // @req FR:devops-build/docs.sync
  it("produces the same output from the same sources", () => {
    assert.deepEqual(second, first);
  });

  // @req FR:devops-build/docs.output
  it("writes pages, assets, search index, and hosted CSS to the site folder", () => {
    assert.ok(existsSync(`${docs}/index.html`));
    assert.ok(existsSync(`${docs}/assets/search.json`));
    assert.ok(existsSync(`${docs}/css/latest/genesis.css`));
  });
});

describe("devops-build version", () => {
  const packages = workspacePackages();

  // @req FR:devops-build/version.source
  it("holds the version in each package manifest", () => {
    assert.ok(packages.length > 0);
    for (const p of packages)
      assert.equal(typeof p.json.version, "string", p.path);
  });

  // @req FR:devops-build/version.check
  it("holds a valid semantic version in each package manifest", () => {
    for (const p of packages) assert.match(p.json.version, SEMVER, p.path);
  });

  // @req FR:devops-build/version.check
  it("fails CI on an invalid version", () => {
    for (const bad of ["1.0", "v1.0.0", "01.0.0", "1.0.0.0", ""]) {
      assert.doesNotMatch(bad, SEMVER, bad);
    }
    assert.match(rootScripts["test"]!, /pnpm test:repo/);
    assert.ok(runsOf(ci, "check").includes("pnpm test"));
  });

  // @req FR:devops-build/version.stamp
  it("writes the version into the build output", () => {
    const css = tmp();
    siteBuild(css);
    const js = tmp();
    run(
      `${reactDir}/node_modules/.bin/tsup`,
      ["--out-dir", js, "--no-dts"],
      reactDir,
    );
    const [major, minor] = react.version.split(".");
    for (const file of [
      `${css}/${major}.${minor}/genesis.css`,
      `${css}/${major}.${minor}/genesis.min.css`,
      `${js}/index.js`,
    ]) {
      assert.ok(readFileSync(file, "utf8").includes(banner), file);
    }
    // The default and standalone modes write to dist; check that each passes the banner.
    const script = readText("packages/react/scripts/build-css.mjs");
    assert.equal(script.match(/build\(\{/g)!.length, 3);
    assert.equal(script.match(/^\s+banner,$/gm)!.length, 3);
  });

  // @req FR:devops-build/version.tag
  it("tags each release v followed by the package version", () => {
    const release = workflows["release"]!;
    const step = stepsOf(release, "release").find((s) =>
      /gh release create/.test(s.run ?? ""),
    );
    assert.match(step.run, /gh release create "v\$VERSION"/);
    assert.match(
      stepsOf(release, "release").find((s) => s.id === "version").run,
      /packages\/react\/package\.json'\)\.version/,
    );
  });
});
