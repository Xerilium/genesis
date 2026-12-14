import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";
import { evaluateRuleset, formatResults } from "./check-platform.mjs";
import { root, runScript, stubBin, trackedFiles } from "./repo-lib.ts";
import { findSecrets } from "./secret-scan.ts";

const rule = (type: string, parameters?: object) => ({ type, parameters });
const goodRules = [
  rule("pull_request", { dismiss_stale_reviews_on_push: true }),
  rule("required_status_checks", {
    required_status_checks: [{ context: "check" }],
  }),
  rule("non_fast_forward"),
  rule("deletion"),
];
const ruleset = (rules: object[], over: object = {}) => ({
  id: 1,
  target: "branch",
  enforcement: "active",
  conditions: { ref_name: { include: ["~DEFAULT_BRANCH"], exclude: [] } },
  rules,
  ...over,
});
const verdict = (rules: object[], over: object = {}) =>
  Object.fromEntries(
    evaluateRuleset([ruleset(rules, over)]).map((r) => [r.rule, r.pass]),
  );
const without = (type: string) => goodRules.filter((r) => r.type !== type);

// Runs the script with a stub `gh` that serves one ruleset fixture.
async function runCli(opts: {
  rules?: object[];
  fail?: boolean;
  args?: string;
}) {
  const dir = mkdtempSync(join(tmpdir(), "genesis-plat-"));
  const fixture = join(dir, "ruleset.json");
  const log = join(dir, "calls.log");
  writeFileSync(fixture, JSON.stringify(ruleset(opts.rules ?? goodRules)));
  const bin = stubBin({
    gh: `echo "$*" >> "${log}"
[ -n "$FAIL" ] && { echo "HTTP 403" >&2; exit 1; }
case "$*" in
  "repo view"*) echo '{"nameWithOwner":"default/repo"}' ;;
  *"/rulesets/1") cat "${fixture}" ;;
  *"/rulesets") echo '[{"id":1}]' ;;
esac`,
  });
  const result = await runScript(
    `node scripts/check-platform.mjs ${opts.args ?? ""}`,
    {
      env: { PATH: `${bin}:${process.env.PATH}`, FAIL: opts.fail ? "1" : "" },
    },
  );
  return { ...result, calls: readFileSync(log, "utf8") };
}

describe("devops-platform protect", () => {
  // @req FR:devops-platform/protect.ruleset
  it("requires a pull request before merge to main", () => {
    assert.equal(verdict(goodRules)["pull-request"], true);
    assert.equal(verdict(without("pull_request"))["pull-request"], false);
    assert.equal(
      verdict(goodRules, {
        conditions: { ref_name: { include: ["refs/heads/dev"], exclude: [] } },
      })["pull-request"],
      false,
    );
    assert.equal(
      verdict(goodRules, { enforcement: "disabled" })["pull-request"],
      false,
    );
  });

  // @req FR:devops-platform/protect.ruleset.checks
  it("requires the check job to pass before merge", () => {
    assert.equal(verdict(goodRules)["status-check"], true);
    assert.equal(
      verdict(without("required_status_checks"))["status-check"],
      false,
    );
    const other = [
      rule("required_status_checks", {
        required_status_checks: [{ context: "lint" }],
      }),
    ];
    assert.equal(verdict(other)["status-check"], false);
  });

  // @req FR:devops-platform/protect.ruleset.history
  it("blocks force pushes and branch deletion", () => {
    assert.equal(verdict(without("non_fast_forward"))["no-force-push"], false);
    assert.equal(verdict(without("deletion"))["no-deletion"], false);
    assert.equal(verdict(goodRules)["no-force-push"], true);
    assert.equal(verdict(goodRules)["no-deletion"], true);
  });

  // @req FR:devops-platform/protect.ruleset.stale
  it("dismisses stale approvals on new commits", () => {
    assert.equal(verdict(goodRules)["dismiss-stale"], true);
    const keep = [
      rule("pull_request", { dismiss_stale_reviews_on_push: false }),
    ];
    assert.equal(verdict(keep)["dismiss-stale"], false);
  });
});

describe("devops-platform verify", () => {
  // @req FR:devops-platform/verify.@script
  it("exposes the check through pnpm check:platform", async () => {
    const scripts = JSON.parse(
      readFileSync(`${root}package.json`, "utf8"),
    ).scripts;
    assert.equal(scripts["check:platform"], "node scripts/check-platform.mjs");
    const result = await runCli({});
    assert.equal(result.code, 0);
  });

  // @req FR:devops-platform/verify.input
  it("reads the named repository or the current gh repository", async () => {
    const named = await runCli({ args: "acme/widgets" });
    assert.match(named.calls, /repos\/acme\/widgets\/rulesets/);
    assert.doesNotMatch(named.calls, /repo view/);
    const current = await runCli({});
    assert.match(current.calls, /repos\/default\/repo\/rulesets/);
  });

  // @req FR:devops-platform/verify.ruleset
  it("fails when the main ruleset lacks a required rule", async () => {
    const result = await runCli({ rules: without("non_fast_forward") });
    assert.equal(result.code, 1);
    assert.match(result.stdout, /^fail {2}no-force-push/m);
    assert.match(result.stdout, /^pass {2}pull-request/m);
  });

  // @req FR:devops-platform/verify.exit
  it("exits non-zero when it cannot read the ruleset", async () => {
    const result = await runCli({ fail: true });
    assert.notEqual(result.code, 0);
    assert.match(result.stderr, /cannot read the ruleset/);
  });

  // @req FR:devops-platform/verify.output
  it("prints one pass or fail line per rule", async () => {
    const lines = formatResults(evaluateRuleset([ruleset(goodRules)])).split(
      "\n",
    );
    assert.equal(lines.length, 6);
    for (const line of lines) assert.match(line, /^(pass|fail) {2}\S+: /);
    const result = await runCli({});
    assert.equal(result.stdout.trim().split("\n").length, 6);
  });
});

describe("devops-platform non-functional", () => {
  // @req NFR:devops-platform/platform.no-secrets-in-repo
  it("tracks no file that holds a long-lived secret", () => {
    assert.deepEqual(findSecrets(trackedFiles(), undefined, root), []);
  });

  // @req NFR:devops-platform/platform.no-secrets-in-repo
  it("detects a secret in a file", () => {
    const key = "-----BEGIN RSA PRIVATE" + " KEY-----";
    const files = {
      "a.txt": key,
      "b.txt": "plain",
      ".env": "",
      ".env.example": "",
    };
    const read = (f: string) => files[f as keyof typeof files];
    assert.deepEqual(
      findSecrets(Object.keys(files), read).map((h) => h.split(" ")[0]),
      ["a.txt", ".env"],
    );
  });
});
