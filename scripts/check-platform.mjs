// Checks the `main` branch ruleset of a repository against the platform rules.
//   pnpm check:platform [owner/name]   (default: the current `gh` repository)
// Exits non-zero when a rule is missing or the ruleset cannot be read.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const gh = (args) => JSON.parse(execFileSync("gh", args, { encoding: "utf8" }));

// Tells whether a ruleset is active and covers the `main` branch.
const coversMain = (ruleset) => {
  if (ruleset.target !== "branch" || ruleset.enforcement !== "active") {
    return false;
  }
  const { include = [], exclude = [] } = ruleset.conditions?.ref_name ?? {};
  const hit = (list) =>
    list.some((r) =>
      ["~DEFAULT_BRANCH", "~ALL", "refs/heads/main"].includes(r),
    );
  return hit(include) && !hit(exclude);
};

/**
 * Pure evaluation: checks the rulesets (full detail objects) against the rules.
 * Returns one `{ rule, pass, detail }` per rule.
 * @req FR:devops-platform/verify.ruleset
 * @req FR:devops-platform/protect.ruleset
 * @req FR:devops-platform/protect.ruleset.checks
 * @req FR:devops-platform/protect.ruleset.history
 * @req FR:devops-platform/protect.ruleset.stale
 * @req FR:devops-build/ci.check.required
 */
export function evaluateRuleset(rulesets) {
  const rules = rulesets.filter(coversMain).flatMap((r) => r.rules ?? []);
  const ofType = (type) => rules.filter((r) => r.type === type);
  const contexts = ofType("required_status_checks").flatMap((r) =>
    (r.parameters?.required_status_checks ?? []).map((c) => c.context),
  );
  const result = (rule, pass, detail) => ({ rule, pass, detail });
  return [
    result(
      "pull-request",
      ofType("pull_request").length > 0,
      "require a pull request",
    ),
    result(
      "status-check",
      contexts.includes("check"),
      "require the `check` status check",
    ),
    result(
      "only-check",
      contexts.length > 0 && contexts.every((c) => c === "check"),
      "require only the `check` status check",
    ),
    result(
      "no-force-push",
      ofType("non_fast_forward").length > 0,
      "block force pushes",
    ),
    result(
      "no-deletion",
      ofType("deletion").length > 0,
      "block branch deletion",
    ),
    result(
      "dismiss-stale",
      ofType("pull_request").some(
        (r) => r.parameters?.dismiss_stale_reviews_on_push,
      ),
      "dismiss stale approvals on new commits",
    ),
  ];
}

/**
 * Prints one pass or fail line per rule.
 * @req FR:devops-platform/verify.output
 */
export function formatResults(results) {
  return results
    .map((r) => `${r.pass ? "pass" : "fail"}  ${r.rule}: ${r.detail}`)
    .join("\n");
}

// @req FR:devops-platform/verify.@cli
async function main() {
  try {
    // @req FR:devops-platform/verify.input
    const repo =
      process.argv[2] ??
      gh(["repo", "view", "--json", "nameWithOwner"]).nameWithOwner;
    const list = gh(["api", `repos/${repo}/rulesets`]);
    const details = list.map((r) =>
      gh(["api", `repos/${repo}/rulesets/${r.id}`]),
    );
    const results = evaluateRuleset(details);
    console.log(formatResults(results));
    process.exit(results.every((r) => r.pass) ? 0 : 1);
  } catch (error) {
    // @req FR:devops-platform/verify.exit
    console.error(`fail  cannot read the ruleset: ${error.message}`);
    process.exit(1);
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await main();
}
