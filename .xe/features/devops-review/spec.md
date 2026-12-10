---
id: devops-review
title: DevOps Review
description: Automated PR sweep and review at careful-human quality, plus title, link, and spec-shape gates
dependencies: [devops-triage]
---

<!-- markdownlint-disable single-title -->

# Feature: DevOps Review

## Purpose

Give every change the scrutiny of a careful human reviewer, so human attention goes only where judgment is needed. Scripts decide what a machine can decide. Review ends at findings and fixes; approval, readiness, and merge stay human.

## Scenarios

### FR:sweep: Sweep every PR involving me, routed by role

Product Engineer needs one command to work every open PR that involves them so that authored PRs move toward merge and review requests get answered.

- **FR:sweep.@ai-command** (P1): Interface: `/catalyst:pr-sweep`
- **FR:sweep.@cli** (P2): Interface: `scripts/get-pr-triage.mjs`, run with `node`
- **FR:sweep.input** (P3):
  - PR filter (number[]?) — Default: every open PR involving the engineer
  - Role scope (string?) — Allowed: author, reviews; Default: both
  - Comment-only (boolean?) — Passed to the review pass
    > - @req FR:review.input
- **FR:sweep.survey** (P1): Triage script MUST emit one verdict per open PR involving the engineer, with role, action, and survey signals
  - **FR:sweep.survey.role** (P1): Triage script MUST set role to author, reviewer, or skip from the PR's author and assignees
  - **FR:sweep.survey.action** (P1): Triage script MUST set one action per PR: review, reviewed, draft-report-only, address-threads, rebase, wait-ci, wip, paused, or clean
  - **FR:sweep.survey.fail** (P1): Triage script MUST exit non-zero when a `gh` call fails
  - **FR:sweep.survey.complete** (P1): Triage script MUST page through every open PR
  - **FR:sweep.survey.read-only** (P1): Triage script MUST NOT write to any PR
- **FR:sweep.route** (P1): Sweep MUST send each PR to the author pass or the review pass by its verdict role
  - **FR:sweep.route.one-pass** (P1): Sweep MUST NOT run both passes on one PR
  - **FR:sweep.route.no-rederive** (P2): Sweep MUST act on the verdict action without re-deriving it
- **FR:sweep.paused** (P1): Sweep MUST skip a PR carrying `Status: ⏸️ Paused`
  > - @req FR:devops-triage/lifecycle.paused
- **FR:sweep.wip** (P1): Sweep MUST skip a PR carrying `Status: 🚧 WIP` that it did not label
  - **FR:sweep.wip.own** (P1): Sweep MUST apply `Status: 🚧 WIP` before it changes a PR and remove it when done
  - **FR:sweep.wip.stale** (P2): Sweep MUST clear another worker's WIP label only after two hours without activity
- **FR:sweep.classify** (P1): Sweep MUST put each unresolved thread in one class
  - Classes: confirmation, author closing to reviewer, author request, open ask, stale-reference claim, escalated
  - **FR:sweep.classify.default** (P2): Sweep MUST classify a thread of unclear class as an open ask
- **FR:sweep.act** (P1): Sweep MUST act on each thread by its class
  - **FR:sweep.act.resolve** (P1): Sweep MUST resolve a confirmation thread
  - **FR:sweep.act.address** (P1): Sweep MUST address an open ask, an author's own request, or a stale-reference claim
  - **FR:sweep.act.leave** (P1): Sweep MUST leave a closing or escalated thread open
- **FR:sweep.verify** (P1): Sweep MUST verify a reviewer claim against the code before it acts
  - **FR:sweep.verify.refute** (P2): Sweep MUST refute a wrong claim in the thread with evidence
- **FR:sweep.push-first** (P1): Sweep MUST push the fix before it resolves the thread
- **FR:sweep.one-commit** (P2): Sweep MUST add one plain commit per feedback round and never amend or force-push it
- **FR:sweep.defer** (P1): Sweep MUST leave a design fork, policy call, or scope change to the engineer
  - **FR:sweep.defer.autopilot** (P1): Sweep MUST apply the same bar on a PR carrying `Status: 🤖 Autopilot`
  - **FR:sweep.defer.report** (P1): Sweep MUST report a deferred question in its report, never as a PR comment
  - **FR:sweep.defer.marker** (P1): Sweep MUST put `🧭` in a thread reply that waits for the engineer
    > - @req FR:devops-triage/lifecycle.attention.escalated
- **FR:sweep.rebase** (P1): Sweep MUST rebase a conflicting branch itself and keep both sides' changes
- **FR:sweep.finalized** (P1): Sweep MUST apply `Status: 🤖 Finalized` only when checks pass, no thread is unresolved, and no worktree holds unpushed work
  > - @req FR:devops-triage/lifecycle.finalized-stale
  - **FR:sweep.finalized.record** (P1): Sweep MUST record the head commit in a certification comment
  - **FR:sweep.finalized.other-work** (P1): Sweep MUST NOT guess another worker's unfinished intent
- **FR:sweep.standing-rules** (P1): Sweep MUST NOT merge a PR or apply `Status: ▶️ Ready` or `Status: 🤖 Autopilot`
  > - @req FR:devops-triage/lifecycle.no-merge
  > - @req FR:devops-triage/lifecycle.human-labels
- **FR:sweep.prefix** (P1): Sweep MUST start every PR comment it posts with `🤖 [AI]`
- **FR:sweep.title** (P1): Sweep MUST bring each authored PR's title to the changelog bar before it reports
  > - @req FR:title.bar
- **FR:sweep.no-stop** (P1): Sweep MUST NOT stop while a dispatchable PR or thread remains
- **FR:sweep.output** (P3): One report row per PR with status, action taken, and each decision left to the engineer

### FR:review: Review every PR waiting on me and post the verdict

Product Engineer needs the sweep to review each PR waiting on them so that the review queue drains without opening every PR by hand.

- **FR:review.@ai-command** (P1): Interface: `/catalyst:pr-review`
- **FR:review.input** (P2):
  - Review queue (number[]) — Open non-draft PRs assigned to the engineer, authored by someone else, not reviewed at the current head
  - Comment-only (boolean?) — Keeps every posted review a plain comment
- **FR:review.queue** (P1): Review MUST read only PRs assigned to the engineer
  - **FR:review.queue.no-fallback** (P1): Review MUST NOT widen the queue to unassigned PRs
  - **FR:review.queue.draft** (P2): Review MUST skip a draft PR unless the engineer names it
- **FR:review.analyze** (P1): Review MUST analyze each PR in an isolated worktree at the PR head
- **FR:review.verify** (P1): Review MUST drop each finding it cannot reproduce at the PR head
- **FR:review.spec-consistency** (P1): Review MUST check a changed or added FR against every FR that governs the same behavior
  - **FR:review.spec-consistency.not-clean** (P1): Review MUST NOT report a PR clean when two FRs contradict
- **FR:review.layers** (P1): Review MUST check every layer that enforces the same rule when a fix closes a gap in one
- **FR:review.effort** (P2): Review MUST scale depth to the diff, with a light pass for docs-only or generated changes
- **FR:review.threshold** (P1): Review MUST post a findings review when one verified finding is an actionable suggestion or higher
  - **FR:review.threshold.nits** (P1): Review MUST NOT post a review whose findings are all cosmetic
  - **FR:review.threshold.ride-along** (P1): Review MUST add cosmetic nits as inline comments once a finding clears the bar
- **FR:review.inline** (P1): Review MUST post each finding with a file and line as an inline comment on that line
- **FR:review.prefix** (P1): Review MUST start every review and comment body with `🤖 [AI]`
- **FR:review.clean-marker** (P1): Review MUST post one comment-only marker, `✅ Clean at <head-sha>, awaiting approval`, for a PR below the threshold
  - **FR:review.clean-marker.skip** (P1): Triage script MUST skip a PR whose latest review by the engineer is at the current head
- **FR:review.escalate** (P1): Review MUST request changes only for a blocker that survives a reproduction attempt
- **FR:review.no-approve** (P1): Review MUST NOT approve a PR
- **FR:review.resolve-before-merge** (P1): Review MUST report a PR as not ready while a finding thread is unresolved
  > - @req FR:devops-triage/lifecycle.threads-resolved
- **FR:review.output** (P3): One posted review per queued PR, either findings or the clean marker, plus a report row

### FR:title: Make every commit subject read as the changelog line it becomes

Product Engineer needs every commit subject, PR title, and squash-merge subject to read as its changelog entry so that readers outside the repo understand the change.

- **FR:title.@ai-skill** (P1): Interface: `.claude/skills/commit-title/SKILL.md`
- **FR:title.input** (P2):
  - PR filter (number[]?) — Default: every open PR involving the engineer
  - Mode (string?) — Allowed: propose, act; Default: act
- **FR:title.lint** (P1): Triage script MUST flag each title rule a machine can settle
  - **FR:title.lint.shape** (P1): Triage script MUST flag a title that breaks the Conventional Commits shape
    - **FR:title.lint.shape.type** (P1): Triage script MUST flag an unlisted type
    - **FR:title.lint.shape.period** (P2): Triage script MUST flag a trailing period
  - **FR:title.lint.scope** (P1): Triage script MUST flag a scope that names no feature or more than one feature
  - **FR:title.lint.features** (P2): Triage script MUST read the legal scopes from the features on disk
- **FR:title.bar** (P1): Skill MUST judge a title by the capability its description gives a reader, with the type and scope removed
  - **FR:title.bar.standalone** (P1): Skill MUST require the description to carry its own context
  - **FR:title.bar.plain** (P2): Skill MUST require ordinary words over team vocabulary
- **FR:title.reject** (P1): Skill MUST reject a title that names a mechanism, an internal reference, or more than the diff delivers
- **FR:title.rewrite** (P1): Skill MUST propose a replacement for a title below the bar
  - **FR:title.rewrite.no-churn** (P1): Skill MUST leave a title at the bar untouched
- **FR:title.authority** (P1): Skill MUST edit only a PR title the engineer authored
  - **FR:title.authority.report** (P1): Skill MUST give a rewrite for another author's PR as review feedback in the review body
- **FR:title.propose** (P2): Skill MUST write nothing to any PR in propose mode
- **FR:title.defer** (P1): Skill MUST leave a title that needs a product decision to the engineer
- **FR:title.output** (P3): One title verdict per evaluated PR

### FR:links: Every @req resolves to a requirement that exists

Product Engineer needs a mistyped or renamed `@req` target caught at lint time so that traceability links never point at nothing.

- **FR:links.@script** (P1): Interface: `scripts/check-req-links.mjs`, run by `pnpm lint`
- **FR:links.input** (P2):
  - Declarations — Requirements declared in `.xe/features/**/spec.md`
  - References — Every `@req` in `.xe/**/*.md` and annotated source
- **FR:links.grammar** (P1): Script MUST parse IDs by the grammar Catalyst applies
- **FR:links.scope** (P1): Script MUST resolve a short reference against the feature that owns the referencing file
- **FR:links.fences** (P2): Script MUST ignore references inside fenced code blocks
- **FR:links.fail** (P1): Script MUST exit non-zero when a reference names an ID no spec declares
- **FR:links.output** (P2): One line per unresolved reference with file, line, reference, and resolved ID

### FR:spec-shape: Every spec follows the Catalyst template

Product Engineer needs spec shape mistakes caught at lint time so that review time goes to what a spec says.

- **FR:spec-shape.@script** (P2): Interface: `npx catalyst check`, run by `pnpm lint` and CI
- **FR:spec-shape.fail** (P1): CI MUST fail when a spec has any `catalyst check` finding
- **FR:spec-shape.output** (P2): One line per finding with file, line, rule, and text

## Data Model

- **FR:$pr-triage** (P2): **PR Triage Verdict** — One PR's survey result
  - number (number)
  - role (string) — Allowed: author, reviewer, skip
  - action (string) — Allowed: review, reviewed, draft-report-only, address-threads, rebase, wait-ci, wip, paused, clean
  - ci (string) — Allowed: pass, fail, pending, none
  - reviewedAtHead (boolean)
  - titleFindings (string[]) — Machine-settled title violations

## Architecture Constraints

None

## External Dependencies

- **Catalyst plugin** — Provides `/catalyst:pr-sweep`, `/catalyst:pr-review`, `/catalyst:pr-update`, and `/catalyst:pr-loop`
- **GitHub CLI** (`gh`) — Triage script reads PRs, reviews, and threads
