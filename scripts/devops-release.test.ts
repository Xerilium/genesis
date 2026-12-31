import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { checkPins } from "./workflow-guard.ts";
import {
  findStep,
  hashTree,
  readJson,
  reactDir,
  root,
  runScript,
  stepsOf,
  stubBin,
  workflows,
} from "./repo-lib.ts";

const release = workflows["release"]!;
const job = release.doc.jobs.release;
const steps = stepsOf(release, "release");
const at = (match: RegExp) =>
  steps.indexOf(findStep(release, "release", match));
const publish = at(/Publish to npm/);
const react = readJson("packages/react/package.json");
const [major, minor] = react.version.split(".");
const tmp = (prefix: string) => mkdtempSync(join(tmpdir(), prefix));
const siteBuild = (dir: string, ...flags: string[]) =>
  execFileSync("node", ["scripts/build-css.mjs", "--site", dir, ...flags], {
    cwd: reactDir,
    encoding: "utf8",
    stdio: "pipe",
  });

// Runs the combined blocker, changelog, tag, and npm check against stub commands.
async function runChecks(opts: {
  blockers?: string;
  changelog?: string;
  tagExists?: boolean;
  npmExists?: boolean;
}) {
  const cwd = tmp("genesis-rel-");
  mkdirSync(join(cwd, "packages/react"), { recursive: true });
  writeFileSync(
    join(cwd, "packages/react/CHANGELOG.md"),
    opts.changelog ?? "## [0.1.0]\n",
  );
  const bin = stubBin({
    gh: 'echo "${BLOCKERS:-0}"',
    git: `exit ${opts.tagExists ? 0 : 1}`,
    npm: `exit ${opts.npmExists ? 0 : 1}`,
  });
  const step = findStep(
    release,
    "release",
    /Check blockers, changelog, tag, and npm/,
  );
  return runScript(String(step.run), {
    cwd,
    env: {
      PATH: `${bin}:${process.env.PATH}`,
      BLOCKERS: opts.blockers ?? "0",
      VERSION: "0.1.0",
      PACKAGE: "@xerilium/genesis-react",
    },
  });
}

describe("devops-release release", () => {
  // @req FR:devops-release/release.@gh-action
  it("defines the release workflow file", () => {
    assert.ok(existsSync(`${root}.github/workflows/release.yml`));
  });

  // @req FR:devops-release/release.css.@script
  it("writes the version folders and fonts with build:css:site", () => {
    assert.equal(
      react.scripts["build:css:site"],
      "node scripts/build-css.mjs --site",
    );
    const dir = tmp("genesis-site-");
    siteBuild(dir);
    for (const folder of [`${major}.${minor}`, major!, "latest", "fonts"]) {
      assert.ok(existsSync(join(dir, folder)), folder);
    }
  });

  // @req FR:devops-release/release.trigger
  it("runs only on manual dispatch", () => {
    assert.deepEqual(Object.keys(release.doc.on), ["workflow_dispatch"]);
  });

  // @req FR:devops-release/release.runner
  it("runs on the pool", () => {
    assert.deepEqual(job["runs-on"], ["self-hosted", "linux", "x64", "xe"]);
  });

  // @req FR:devops-release/release.branch
  it("fails unless it runs on main", async () => {
    const step = findStep(release, "release", /Require main/);
    assert.equal(
      (await runScript(step.run, { env: { GITHUB_REF: "refs/heads/main" } }))
        .code,
      0,
    );
    assert.equal(
      (await runScript(step.run, { env: { GITHUB_REF: "refs/heads/xe/x" } }))
        .code,
      1,
    );
    assert.equal(steps.indexOf(step), 0);
  });

  // @req FR:devops-release/release.gates
  it("passes format, lint, typecheck, build, test, and spec checks", () => {
    const runs = steps.map((s) => s.run);
    for (const gate of [
      "pnpm format:check",
      "pnpm lint",
      "pnpm typecheck",
      "pnpm build",
      "pnpm test",
      "npx catalyst check",
    ]) {
      assert.ok(runs.includes(gate), gate);
      assert.equal(steps[runs.indexOf(gate)]["continue-on-error"], undefined);
    }
  });

  // @req FR:devops-release/release.audit
  it("audits production dependencies before it publishes", () => {
    const audit = at(/pnpm audit --prod/);
    assert.ok(audit >= 0 && audit < publish);
  });

  // @req FR:devops-release/release.audit.gate
  it("fails when the audit finds a high or critical advisory", () => {
    const step = steps[at(/pnpm audit --prod/)];
    assert.match(step.run, /--audit-level high/);
    assert.equal(step["continue-on-error"], undefined);
  });

  // @req FR:devops-release/release.audit.unreadable
  it("fails when the audit cannot read the advisories", () => {
    const step = steps[at(/pnpm audit --prod/)];
    assert.equal(step["continue-on-error"], undefined);
    assert.equal(step.if, undefined);
    assert.doesNotMatch(step.run, /\|\||;\s*true/);
  });

  // @req FR:devops-release/release.audit.dev
  it("reports development advisories as warnings outside the gate", () => {
    const step = steps[at(/pnpm audit --dev/)];
    assert.equal(step["continue-on-error"], true);
    assert.ok(steps.indexOf(step) < publish);
  });

  // @req FR:devops-release/release.blockers
  it("fails when an open issue or pull request carries Release: Blocker", async () => {
    const step = findStep(release, "release", /Check blockers/);
    assert.match(step.run, /--label "Release: Blocker"/);
    assert.equal((await runChecks({})).code, 0);
    assert.equal((await runChecks({ blockers: "2" })).code, 1);
  });

  // @req FR:devops-release/release.changelog
  it("fails when the changelog has no entry for the version", async () => {
    assert.equal((await runChecks({ changelog: "## [0.0.9]\n" })).code, 1);
    assert.equal((await runChecks({ changelog: "## 0.1.0\n" })).code, 0);
  });

  // @req FR:devops-release/release.version
  it("reads the version from the package package.json", async () => {
    const step = findStep(release, "release", /Read version/);
    const out = join(tmp("genesis-out-"), "out");
    writeFileSync(out, "");
    const result = await runScript(step.run, { env: { GITHUB_OUTPUT: out } });
    assert.equal(result.code, 0);
    assert.equal(readFileSync(out, "utf8").trim(), `version=${react.version}`);
  });

  // @req FR:devops-release/release.version.published
  it("fails before publish when the version is already on npm", async () => {
    const result = await runChecks({ npmExists: true });
    assert.equal(result.code, 1);
    assert.match(result.stderr + result.stdout, /is on npm/);
    assert.ok(at(/Check blockers/) < publish);
  });

  // @req FR:devops-release/release.version.tag
  it("fails before publish when the release tag already exists", async () => {
    const result = await runChecks({ tagExists: true });
    assert.equal(result.code, 1);
    assert.match(result.stderr + result.stdout, /Tag v0\.1\.0 exists/);
  });

  // @req FR:devops-release/release.order
  it("runs every gate before the npm publish step", () => {
    const before = [
      "pnpm format:check",
      "pnpm lint",
      "pnpm typecheck",
      "pnpm build",
      "pnpm test",
      "npx catalyst check",
    ];
    for (const gate of before)
      assert.ok(steps.findIndex((s) => s.run === gate) < publish, gate);
    for (const re of [
      /Require main/,
      /pnpm audit --prod/,
      /Check blockers/,
      /Build site CSS/,
    ]) {
      assert.ok(at(re) < publish, String(re));
    }
  });

  // @req FR:devops-release/release.npm
  it("publishes the package to npm with provenance", () => {
    const step = steps[publish];
    assert.match(step.run, /^pnpm publish .*--provenance/);
    assert.equal(step["working-directory"], "packages/react");
    assert.equal(release.doc.permissions["id-token"], "write");
  });

  // @req FR:devops-release/release.npm.access
  it("publishes xerilium packages with public access", () => {
    assert.match(steps[publish].run, /--access public/);
    assert.equal(react.publishConfig.access, "public");
  });

  // @req FR:devops-release/release.npm.credential
  it("reads the npm credential from the repository secret", () => {
    assert.equal(
      steps[publish].env.NODE_AUTH_TOKEN,
      "${{ secrets.NPM_TOKEN }}",
    );
  });

  // @req FR:devops-release/release.npm.credential.scope
  it("exposes the npm credential only to the publish step", () => {
    assert.equal(release.text.match(/NPM_TOKEN/g)!.length, 1);
    assert.equal(job.env.NODE_AUTH_TOKEN, undefined);
    assert.equal(release.doc.env, undefined);
  });

  // @req FR:devops-release/release.github
  it("creates a GitHub release named for the tag with generated notes", () => {
    const step = findStep(release, "release", /Create GitHub release/);
    assert.match(step.run, /gh release create "v\$VERSION"/);
    assert.match(step.run, /--title "v\$VERSION"/);
    assert.match(step.run, /--generate-notes/);
    assert.ok(steps.indexOf(step) > publish);
  });

  // @req FR:devops-release/release.github.asset
  it("attaches the standalone CSS file as a release asset", () => {
    const step = findStep(release, "release", /Create GitHub release/);
    assert.match(
      step.run,
      /cp packages\/react\/dist\/genesis\.standalone\.css genesis\.css/,
    );
    assert.match(step.run, /gh release create "v\$VERSION" genesis\.css/);
  });

  // @req FR:devops-release/release.css
  it("builds the site CSS before it publishes", () => {
    const step = findStep(release, "release", /Build site CSS/);
    assert.match(step.run, /build:css:site "\$GITHUB_WORKSPACE\/docs\/css"/);
    assert.ok(steps.indexOf(step) < publish);
    const dir = tmp("genesis-site-");
    siteBuild(dir);
    assert.ok(existsSync(join(dir, `${major}.${minor}`, "genesis.css")));
    assert.ok(existsSync(join(dir, major!, "genesis.css")));
    assert.ok(existsSync(join(dir, "latest", "genesis.css")));
  });

  // @req FR:devops-release/release.css.commit
  it("commits the site CSS to main", () => {
    const step = findStep(release, "release", /Commit site CSS/);
    assert.match(step.run, /git add -f docs\/css/);
    assert.match(step.run, /git push origin HEAD:main/);
  });

  // @req FR:devops-release/release.css.deploy
  it("starts the Pages workflow after it commits the site CSS", () => {
    const step = findStep(release, "release", /Start Pages deploy/);
    assert.match(step.run, /gh workflow run pages\.yml --ref main/);
    assert.ok(steps.indexOf(step) > at(/Commit site CSS/));
    assert.equal(release.doc.permissions.actions, "write");
  });

  // @req FR:devops-release/release.css.immutable
  it("fails the site build when the minor folder exists", () => {
    const dir = tmp("genesis-site-");
    siteBuild(dir);
    const before = hashTree(dir);
    assert.throws(() => siteBuild(dir), /immutable/);
    assert.deepEqual(hashTree(dir), before);
  });

  // @req FR:devops-release/release.css.skip
  it("leaves every folder unchanged with --skip-existing", () => {
    const dir = tmp("genesis-site-");
    siteBuild(dir);
    writeFileSync(join(dir, "latest", "marker.txt"), "kept");
    const before = hashTree(dir);
    siteBuild(dir, "--skip-existing");
    assert.deepEqual(hashTree(dir), before);
  });

  // @req FR:devops-release/release.css.refresh
  it("replaces the major and latest folders whole", () => {
    const dir = tmp("genesis-site-");
    for (const folder of [major!, "latest"]) {
      mkdirSync(join(dir, folder));
      writeFileSync(join(dir, folder, "stale.txt"), "old");
    }
    siteBuild(dir);
    for (const folder of [major!, "latest"]) {
      assert.equal(existsSync(join(dir, folder, "stale.txt")), false, folder);
      assert.ok(existsSync(join(dir, folder, "genesis.css")), folder);
    }
  });

  // @req FR:devops-release/release.permissions
  it("requests only contents, Actions, and OIDC write access", () => {
    assert.deepEqual(release.doc.permissions, {
      contents: "write",
      actions: "write",
      "id-token": "write",
    });
  });

  // @req FR:devops-release/release.timeout
  it("bounds the job to 20 minutes", () => {
    assert.equal(job["timeout-minutes"], 20);
  });

  // @req FR:devops-release/release.pin
  it("pins every third-party action to a full commit SHA", () => {
    assert.deepEqual(checkPins(release), []);
  });

  // @req FR:devops-release/release.partial
  it("names the completed and missing steps when a run fails after publish", () => {
    const step = findStep(
      release,
      "release",
      /Report completed and missing steps/,
    );
    assert.equal(step.if, "failure()");
    for (const id of ["css", "npm", "release", "commit"]) {
      assert.ok(
        steps.some((s) => s.id === id),
        id,
      );
      assert.match(step.run, new RegExp(`steps\\.${id}\\.outcome`));
    }
  });

  // @req FR:devops-release/release.output
  it("writes the version, npm URL, and release URL to the run summary", () => {
    const step = findStep(release, "release", /^Summary$/m);
    assert.match(step.run, /Version: \$VERSION/);
    assert.match(step.run, /npm: https:\/\/www\.npmjs\.com\/package\//);
    assert.match(step.run, /Release: .*\/releases\/tag\/v\$VERSION/);
    assert.match(step.run, /GITHUB_STEP_SUMMARY/);
  });
});
