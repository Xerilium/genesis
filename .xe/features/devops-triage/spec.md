---
id: devops-triage
title: DevOps Triage
description: One label catalog, a sync script, and automatic PR lifecycle labels that make review state visible
dependencies: [devops-init]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Triage

## Purpose

Make the state of every PR and issue visible at a glance through one shared label set. Keep PR lifecycle labels current automatically, so the review queue reflects reality. Humans decide readiness and merge; automation only reports state.

## Scenarios

### FR:sync: Define and sync the label catalog

Product Engineer needs the repo labels to match one catalog so that PRs, issues, and automation use the same names.

- **FR:sync.@cli** (P1): Interface: `scripts/sync-labels.mjs`, run with `node`
- **FR:sync.input** (P2):
  - Dry run (boolean) — Default: false; previews changes without writing
  - Repo (string?) — Default: current `gh` repo; format `owner/name`
- **FR:sync.naming** (P1): Catalog MUST name grouped labels `Key: Value` and leave cross-cutting flags unkeyed
  - **FR:sync.naming.emoji** (P1): Catalog MUST keep emoji out of keys and allow them only in values
- **FR:sync.labels** (P1): Catalog MUST define these labels:
  - Yellow `FBCA04`, action required:
    - `Needs: Review 👀` — Waiting on a reviewer
  - Red `B60205`, urgent or flag:
    - `Needs: Attention 👋` — Author action required: open feedback or a failing check
    - `Breaking change 🚨` — Breaks existing behavior; needs a major version
  - Teal `006B75`, state:
    - `Status: ▶️ Ready` — Approved by a human and ready to merge
    - `Status: ⛔ Blocked` — Blocked on another change or an outside factor
  - Black `000000`, low attention or terminal:
    - `Status: 🤖 Autopilot` — A human authorized AI to fix in-scope findings on this PR unattended; AI never merges
    - `Status: 🤖 Finalized` — Review sweep confirmed nothing is outstanding at the recorded head commit
    - `Status: 🚧 WIP` — Someone is working this PR now; sweeps skip it
    - `Status: ⏸️ Paused` — On hold; automation leaves it alone
    - `Resolution: Duplicate` — Duplicate of another issue or PR
    - `Resolution: Won't fix` — Intentionally not worked
    - `Resolution: Can't repro` — Cannot reproduce; add details to reopen
    - `Resolution: External` — Cause is outside this repo
    - `Resolution: No activity` — Closed for inactivity
  - Purple `5319E7`, community:
    - `Good first issue 🏆` — Approachable for newcomers
- **FR:sync.reconcile** (P1): Script MUST create each missing catalog label and fix the color or description of each diverging label
- **FR:sync.preserve** (P1): Script MUST NOT delete a label absent from the catalog
- **FR:sync.idempotency** (P1): Script MUST report zero changes on a re-run with an unchanged catalog
- **FR:sync.output** (P2): Per-label line for each created, updated, would-create, would-update, or failed label, plus one count summary
  - A failed line carries the error reason

### FR:lifecycle: Label PRs through their lifecycle

Product Engineer needs PR labels to follow lifecycle position automatically so that reviewers find what needs them without scanning every PR.

- **FR:lifecycle.@workflow** (P1): Interface: `.github/workflows/pr-lifecycle.yml`
- **FR:lifecycle.@module** (P1): Interface: `scripts/pr-lifecycle-core.mjs`, the one decision module every host calls
- **FR:lifecycle.@cli** (P2): Interface: `scripts/pr-lifecycle.mjs`, a local runner
- **FR:lifecycle.input** (P2):
  - PR (number?) — Default: current branch's PR
  - All (boolean) — Default: false; reconcile every open PR
  - Dry run (boolean) — Default: false; print the label and assignee diff and write nothing
- **FR:lifecycle.parity** (P1): Workflow and local runner MUST take every decision from the shared module
  - **FR:lifecycle.parity.test** (P1): Repo MUST pin each decision branch with a unit test of the shared module
- **FR:lifecycle.no-merge** (P1): Workflow and local runner MUST NOT merge, approve, or enable auto-merge on any PR
- **FR:lifecycle.human-labels** (P1): Workflow and local runner MUST NOT apply `Status: ▶️ Ready` or `Status: 🤖 Autopilot`
- **FR:lifecycle.paused** (P1): Workflow and local runner MUST NOT change a label or assignee on a PR carrying `Status: ⏸️ Paused`
  - **FR:lifecycle.paused.gates** (P1): Workflow MUST still refresh the merge-gate checks on a paused PR
    > - @req FR:lifecycle.threads-resolved
  - **FR:lifecycle.paused.predicate** (P2): Hosts MUST detect the paused label through one shared predicate
- **FR:lifecycle.draft** (P2): Workflow MUST remove `Needs: Review 👀`, `Needs: Attention 👋`, and `Status: ▶️ Ready` when a PR becomes a draft
- **FR:lifecycle.attention** (P1): Workflow MUST apply `Needs: Attention 👋` to a non-draft PR when any attention condition holds
  > - @req FR:lifecycle.thread-set
  > - @req FR:lifecycle.thread-state
  - **FR:lifecycle.attention.thread** (P1): Condition: An unresolved review thread whose last comment is not from the PR author
  - **FR:lifecycle.attention.self-only** (P1): Condition: An unresolved thread where every comment is from the PR author
    > - @req FR:lifecycle.thread-self-only
  - **FR:lifecycle.attention.escalated** (P1): Condition: An unresolved thread whose last comment holds `🧭`, whoever wrote it
  - **FR:lifecycle.attention.check** (P1): Condition: A check on the latest commit ends in failure
    - **FR:lifecycle.attention.check.own** (P2): Workflow MUST ignore its own jobs when it counts failing checks
    - **FR:lifecycle.attention.check.superseded** (P2): Workflow MUST judge each check by its latest run
  - **FR:lifecycle.attention.no-conflict** (P1): Workflow MUST NOT apply `Needs: Attention 👋` for a merge conflict alone
  - **FR:lifecycle.attention.no-changes-requested** (P1): Workflow MUST NOT apply `Needs: Attention 👋` for a changes-requested review alone
- **FR:lifecycle.needs-review** (P1): Workflow MUST apply `Needs: Review 👀` to a non-draft PR that has neither `Needs: Attention 👋` nor `Status: ▶️ Ready`
- **FR:lifecycle.ready-clear** (P1): Workflow MUST remove `Status: ▶️ Ready` from a PR when `Needs: Attention 👋` applies
  - **FR:lifecycle.ready-clear.changes** (P1): Workflow MUST remove `Status: ▶️ Ready` when any reviewer's latest opinionated review is changes-requested
    > - @req FR:lifecycle.review-state
- **FR:lifecycle.review-state** (P1): Workflow and local runner MUST derive review state from one entry per reviewer
  - **FR:lifecycle.review-state.paged** (P1): Hosts MUST NOT derive review state from one page of raw review history
  - **FR:lifecycle.review-state.opinionated** (P1): Hosts MUST use each reviewer's latest approved or changes-requested review when the per-reviewer source omits it
- **FR:lifecycle.thread-set** (P1): Hosts MUST read every review thread, paging to the end
- **FR:lifecycle.thread-state** (P1): Hosts MUST read each thread's last comment directly
- **FR:lifecycle.thread-self-only** (P1): Hosts MUST treat a thread as self-only only when the window they read proves every comment is the author's
  - **FR:lifecycle.thread-self-only.safe** (P1): Hosts MUST treat a thread as not self-only when its comment count exceeds the window
- **FR:lifecycle.codeowner-approval** (P1): Workflow MUST publish a `Codeowner approved` check that fails until a code owner approves
  > - @req FR:lifecycle.review-state
- **FR:lifecycle.threads-resolved** (P1): Workflow MUST publish a `Threads resolved` check that fails while any review thread is unresolved
  > - @req FR:lifecycle.thread-set
  - **FR:lifecycle.threads-resolved.refresh** (P1): Workflow MUST refresh the check on each push, review, comment, and label change
  - **FR:lifecycle.threads-resolved.stale-module** (P2): Workflow MUST publish a neutral check with a warning when the default-branch module lacks the check function
- **FR:lifecycle.finalized-stale** (P1): Hosts MUST remove `Status: 🤖 Finalized` when a PR becomes a draft or gains `Needs: Attention 👋`
  - **FR:lifecycle.finalized-stale.head** (P1): Hosts MUST remove `Status: 🤖 Finalized` when the head commit differs from the commit its certification comment records
  - **FR:lifecycle.finalized-stale.no-add** (P1): Hosts MUST NOT apply `Status: 🤖 Finalized`
- **FR:lifecycle.closed** (P2): Workflow MUST remove every `Needs:` label, `Status: ▶️ Ready`, `Status: 🤖 Finalized`, and `Status: 🚧 WIP` from a PR on merge or close
- **FR:lifecycle.assignment** (P1): Workflow MUST set assignees to who acts next
  - **FR:lifecycle.assignment.author** (P1): A draft PR or a PR with `Needs: Attention 👋` MUST go to the author only
  - **FR:lifecycle.assignment.owners** (P1): A PR waiting on review MUST go to the code owners who have not approved
  - **FR:lifecycle.assignment.ready** (P1): A PR with `Status: ▶️ Ready` MUST go to the author plus unapproved code owners
  - **FR:lifecycle.assignment.blocked** (P2): A PR with `Status: ⛔ Blocked` MUST keep its assignees
- **FR:lifecycle.idempotency** (P2): Workflow MUST converge to one label set on a re-run of the same event
- **FR:lifecycle.diagnostics** (P2): Workflow MUST log one Diagnostics group per run, with the decision inputs, the chosen branch, and each change made
  - **FR:lifecycle.diagnostics.on-throw** (P2): Workflow MUST log the group even when a write call fails
- **FR:lifecycle.fanout** (P2): Local runner MUST reconcile every open PR when All is set
  - **FR:lifecycle.fanout.resilience** (P2): Local runner MUST log a failed PR and continue
- **FR:lifecycle.no-check-runs** (P3): Local runner MUST NOT write check runs

## Data Model

None

## Architecture Constraints

None

## External Dependencies

- **GitHub CLI** (`gh`) — Sync script and local runner read and write labels and PRs
- **`actions/github-script`** — Workflow calls the GitHub API and loads the shared module
